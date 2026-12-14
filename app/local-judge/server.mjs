import http from 'node:http';
import { execFile, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { loadJudgeSuiteRegistry, resolveSubmissionTestSuite } from './judgeRegistry.mjs';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT) || 4321;
const HARD_MAX_TIMEOUT_MS = 2000;
const COMPILE_TIMEOUT_MS = 10_000;
const MAX_BODY_BYTES = 256 * 1024;
const MAX_OUTPUT_BYTES = 1024 * 1024;
const MAX_TEST_CASES = 25;
const MAX_CONCURRENT_JOBS = 2;
const JUDGE_AUTH_TOKEN = (process.env.JUDGE_AUTH_TOKEN || '').trim();
const TMP_ROOT = path.join(__dirname, 'tmp');
let activeJobsCount = 0;

const extraOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

function isOriginAllowed(origin) {
  if (!origin) return true;
  if (extraOrigins.includes(origin)) return true;
  try {
    const parsed = new URL(origin);
    if (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    if (
      origin === 'https://aistudio.google.com' ||
      origin === 'https://scholaros-hung2007.ai.studio'
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function setCorsHeaders(req, res) {
  const origin = req.headers.origin;
  if (origin && isOriginAllowed(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Scholar-Token');
}

function sendJson(req, res, statusCode, payload) {
  setCorsHeaders(req, res);
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

async function resolveCompiler() {
  const candidates = [
    process.env.GPP_PATH,
    'g++',
    ...(process.platform === 'win32'
      ? ['C:\\msys64\\ucrt64\\bin\\g++.exe', 'C:\\msys64\\mingw64\\bin\\g++.exe']
      : []),
  ].filter(Boolean);

  for (const candidate of candidates) {
    try {
      const env = buildChildEnv(candidate);
      const { stdout } = await execFileAsync(candidate, ['--version'], {
        timeout: 3000,
        env,
      });
      const firstLine = stdout.split(/\r?\n/)[0]?.trim() || 'g++';
      return { compiler: candidate, version: firstLine };
    } catch {
      // try next candidate
    }
  }
  throw new Error('Could not locate g++ compiler (checked GPP_PATH, PATH, and C:\\msys64\\ucrt64\\bin\\g++.exe)');
}

function buildChildEnv(compilerPath) {
  const compilerDir = path.isAbsolute(compilerPath) ? path.dirname(compilerPath) : '';
  const basePath = process.env.PATH || process.env.Path || '';
  const mergedPath = compilerDir
    ? `${compilerDir}${path.delimiter}${basePath}`
    : basePath;
  const safeEnv = {
    PATH: mergedPath,
    Path: mergedPath,
  };
  for (const key of ['SystemRoot', 'COMSPEC', 'TEMP', 'TMP', 'HOME', 'LANG', 'LC_ALL']) {
    if (process.env[key]) {
      safeEnv[key] = process.env[key];
    }
  }
  return safeEnv;
}

function normalizeOutput(text) {
  return String(text ?? '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .trimEnd();
}

async function killProcessTree(child) {
  try {
    child.kill('SIGKILL');
  } catch {
    // ignore direct kill errors
  }
  const pid = child.pid;
  if (!pid) return;
  if (process.platform === 'win32') {
    await new Promise((resolve) => {
      execFile('taskkill', ['/PID', String(pid), '/T', '/F'], { timeout: 1000, windowsHide: true }, () =>
        resolve()
      );
    });
    return;
  }
  try {
    process.kill(-pid, 'SIGKILL');
  } catch {
    try {
      process.kill(pid, 'SIGKILL');
    } catch {
      // already exited
    }
  }
}

async function cleanupDirWithRetry(dirPath) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      await fs.rm(dirPath, { recursive: true, force: true });
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 80 * (attempt + 1)));
    }
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        const parsed = raw ? JSON.parse(raw) : {};
        if (parsed && parsed.encoded === true && typeof parsed.payload === 'string') {
          const decoded = Buffer.from(parsed.payload, 'base64').toString('utf8');
          resolve(JSON.parse(decoded));
          return;
        }
        resolve(parsed);
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

async function runSingleExecution(exePath, input, timeLimitMs, childEnv) {
  const startedAt = Date.now();
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let outputOverflow = false;
    let settled = false;

    const child = spawn(exePath, [], {
      cwd: path.dirname(exePath),
      env: childEnv,
      windowsHide: true,
      detached: process.platform !== 'win32',
    });

    let forceSettleTimer = null;

    const finalize = (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (forceSettleTimer) clearTimeout(forceSettleTimer);
      try {
        child.stdin.destroy();
        child.stdout.destroy();
        child.stderr.destroy();
      } catch {
        // ignore stream teardown errors
      }
      resolve({
        runtimeMs: Date.now() - startedAt,
        stdout,
        stderr,
        exitCode: typeof code === 'number' ? code : -1,
        timedOut,
        outputOverflow,
      });
    };

    const timer = setTimeout(async () => {
      timedOut = true;
      forceSettleTimer = setTimeout(() => finalize(-1), 250);
      await killProcessTree(child);
    }, timeLimitMs);

    child.stdout.on('data', (chunk) => {
      if (stdout.length + chunk.length > MAX_OUTPUT_BYTES) {
        outputOverflow = true;
        killProcessTree(child);
        return;
      }
      stdout += chunk.toString('utf8');
    });

    child.stderr.on('data', (chunk) => {
      if (stderr.length + chunk.length <= MAX_OUTPUT_BYTES) {
        stderr += chunk.toString('utf8');
      }
    });

    child.on('error', (err) => {
      stderr = `${stderr}\n${err.message}`.trim();
      finalize(-1);
    });

    child.on('close', (code) => {
      finalize(code);
    });

    if (typeof input === 'string' && input.length > 0) {
      child.stdin.write(input);
    }
    child.stdin.end();
  });
}

async function handleCppRun(body, compilerInfo, suiteRegistry) {
  const language = typeof body.language === 'string' ? body.language.toLowerCase() : 'cpp';
  if (language !== 'cpp') {
    return {
      statusCode: 400,
      payload: {
        error: `Local Judge hiện chỉ biên dịch C++17 (g++ -O2), chưa bật ngôn ngữ "${language}".`,
      },
    };
  }

  const code = typeof body.code === 'string' ? body.code : '';
  if (!code.trim()) {
    return { statusCode: 400, payload: { error: 'Thiếu mã nguồn C++.' } };
  }

  const resolvedSuite = resolveSubmissionTestSuite(body, suiteRegistry);
  const requestedLimit = Number(resolvedSuite.timeLimitMs ?? body.timeLimitMs);
  const timeLimitMs =
    Number.isFinite(requestedLimit) && requestedLimit > 0
      ? Math.min(requestedLimit, HARD_MAX_TIMEOUT_MS)
      : HARD_MAX_TIMEOUT_MS;

  const rawCases = (resolvedSuite.testCases || []).slice(0, MAX_TEST_CASES);

  const workDir = path.join(TMP_ROOT, randomUUID());
  const sourcePath = path.join(workDir, 'main.cpp');
  const exePath = path.join(workDir, process.platform === 'win32' ? 'main.exe' : 'main.out');
  const childEnv = buildChildEnv(compilerInfo.compiler);

  await fs.mkdir(workDir, { recursive: true });

  try {
    await fs.writeFile(sourcePath, code, 'utf8');

    try {
      await execFileAsync(
        compilerInfo.compiler,
        ['-O2', '-std=c++17', sourcePath, '-o', exePath],
        { timeout: COMPILE_TIMEOUT_MS, maxBuffer: MAX_OUTPUT_BYTES, env: childEnv }
      );
    } catch (compileErr) {
      const msg =
        (compileErr && typeof compileErr === 'object' && 'stderr' in compileErr
          ? String(compileErr.stderr || compileErr.message)
          : String(compileErr));
      return {
        statusCode: 200,
        payload: {
          language: 'cpp',
          compiled: false,
          compileError: msg.trim(),
          status: 'CE',
          timeMs: 0,
          passed: 0,
          total: rawCases.length,
          verified: resolvedSuite.verified,
          verifiedSuiteHash: resolvedSuite.suiteHash,
          engine: 'local-g++',
          compiler: compilerInfo.compiler,
          compilerError: msg.trim(),
          testResults: [],
          results: [],
        },
      };
    }

    const results = [];
    const testResults = [];
    let passed = 0;
    let totalTimeMs = 0;
    let overallStatus = 'AC';

    for (let idx = 0; idx < rawCases.length; idx += 1) {
      const tc = rawCases[idx] || {};
      const input = typeof tc.input === 'string' ? tc.input : '';
      const hasExpected = typeof tc.expectedOutput === 'string';
      const label = typeof tc.label === 'string' && tc.label ? tc.label : `Test ${idx + 1}`;
      const execResult = await runSingleExecution(exePath, input, timeLimitMs, childEnv);
      totalTimeMs += execResult.runtimeMs;

      let tcStatus = 'AC';
      if (execResult.timedOut) {
        tcStatus = 'TLE';
      } else if (execResult.outputOverflow || execResult.exitCode !== 0) {
        tcStatus = 'RE';
      } else if (hasExpected) {
        const actualNorm = normalizeOutput(execResult.stdout);
        const expectedNorm = normalizeOutput(tc.expectedOutput);
        tcStatus = actualNorm === expectedNorm ? 'AC' : 'WA';
      }

      if (tcStatus === 'AC') {
        passed += 1;
      } else if (overallStatus === 'AC') {
        overallStatus = tcStatus;
      }

      results.push({
        index: idx + 1,
        status: tcStatus,
        runtimeMs: execResult.runtimeMs,
        stdout: execResult.stdout,
        stderr: execResult.stderr,
        ...(hasExpected ? { expectedOutput: tc.expectedOutput } : {}),
      });

      testResults.push({
        index: idx + 1,
        label,
        input,
        expectedOutput: hasExpected ? tc.expectedOutput : '',
        actualOutput: execResult.stdout,
        stderr: execResult.stderr,
        status: tcStatus,
        timeMs: execResult.runtimeMs,
      });
    }

    return {
      statusCode: 200,
      payload: {
        language: 'cpp',
        compiled: true,
        stdout: testResults[0]?.actualOutput ?? '',
        stderr: testResults[0]?.stderr ?? '',
        status: overallStatus,
        timeMs: totalTimeMs,
        passed,
        total: rawCases.length,
        timeLimitMs,
        verified: resolvedSuite.verified,
        verifiedSuiteHash: resolvedSuite.suiteHash,
        engine: 'local-g++',
        compiler: compilerInfo.compiler,
        testResults,
        results,
      },
    };
  } finally {
    await cleanupDirWithRetry(workDir);
  }
}

async function start() {
  await fs.mkdir(TMP_ROOT, { recursive: true });
  const compilerInfo = await resolveCompiler();
  const suiteRegistry = loadJudgeSuiteRegistry();

  const server = http.createServer(async (req, res) => {
    if (req.headers.origin && !isOriginAllowed(req.headers.origin)) {
      sendJson(req, res, 403, { error: 'Origin not allowed' });
      return;
    }

    if (req.method === 'OPTIONS') {
      setCorsHeaders(req, res);
      res.writeHead(204);
      res.end();
      return;
    }

    const urlPath = (req.url || '/').split('?')[0];

    if (req.method === 'GET' && urlPath === '/health') {
      sendJson(req, res, 200, {
        ok: true,
        host: HOST,
        port: PORT,
        platform: os.platform(),
        compiler: compilerInfo.compiler,
        version: compilerInfo.version,
        timeLimitMaxMs: HARD_MAX_TIMEOUT_MS,
      });
      return;
    }

    if (req.method === 'GET' && urlPath === '/api/code/capabilities') {
      sendJson(req, res, 200, {
        cpp: true,
        python: false,
        javascript: false,
        verifiedSuitesCount: suiteRegistry.totalSuites || 0,
        verifiedTestsCount: suiteRegistry.totalTests || 0,
        versions: {
          cpp: compilerInfo.version,
        },
      });
      return;
    }

    if (
      req.method === 'POST' &&
      (urlPath === '/api/code/run' || urlPath === '/api/cpp/run' || urlPath === '/run')
    ) {
      if (JUDGE_AUTH_TOKEN) {
        const provided = String(req.headers['x-scholar-token'] || '').trim();
        if (provided !== JUDGE_AUTH_TOKEN) {
          sendJson(req, res, 401, { error: 'Unauthorized judge request' });
          return;
        }
      }
      if (activeJobsCount >= MAX_CONCURRENT_JOBS) {
        sendJson(req, res, 429, { error: 'Local judge is busy with another submission. Please retry shortly.' });
        return;
      }
      activeJobsCount += 1;
      try {
        const body = await readJsonBody(req);
        const { statusCode, payload } = await handleCppRun(body, compilerInfo, suiteRegistry);
        sendJson(req, res, statusCode, payload);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg === 'PAYLOAD_TOO_LARGE') {
          sendJson(req, res, 413, { error: 'Payload exceeds 256KB limit' });
        } else if (msg === 'INVALID_JSON') {
          sendJson(req, res, 400, { error: 'Invalid JSON body' });
        } else {
          sendJson(req, res, 500, { error: msg });
        }
      } finally {
        activeJobsCount = Math.max(0, activeJobsCount - 1);
      }
      return;
    }

    sendJson(req, res, 404, { error: 'Not Found' });
  });

  server.listen(PORT, HOST, () => {
    console.log(
      `[scholaros-local-judge] Listening on http://${HOST}:${PORT} using ${compilerInfo.compiler}`
    );
  });
}

start().catch((err) => {
  console.error('[scholaros-local-judge] Startup failed:', err);
  process.exit(1);
});

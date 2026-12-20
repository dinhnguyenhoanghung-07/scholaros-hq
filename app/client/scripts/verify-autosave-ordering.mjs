import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLIENT_ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(CLIENT_ROOT, 'dist');
const LOCK_NAME = 'scholaros_restore_recovery_exclusive_lock';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function findPlaywrightCachedChromium() {
  const roots = [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    path.join(os.homedir(), '.cache', 'ms-playwright'),
    path.join(os.homedir(), 'AppData', 'Local', 'ms-playwright'),
    '/ms-playwright',
  ].filter(Boolean);

  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    let entries = [];
    try {
      entries = fs.readdirSync(root);
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!entry.startsWith('chromium-')) continue;
      const candidates = [
        path.join(root, entry, 'chrome-linux', 'chrome'),
        path.join(root, entry, 'chrome-linux64', 'chrome'),
        path.join(root, entry, 'chrome-win', 'chrome.exe'),
        path.join(root, entry, 'chrome-win64', 'chrome.exe'),
        path.join(root, entry, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
      ];
      for (const cand of candidates) {
        if (fs.existsSync(cand)) return cand;
      }
    }
  }
  return null;
}

function resolveChromiumExecutable() {
  const envPath = process.env.CHROMIUM_PATH || process.env.CHROME_PATH;
  if (envPath && fs.existsSync(envPath)) return envPath;

  const pwCached = findPlaywrightCachedChromium();
  if (pwCached) return pwCached;

  const localAppData = process.env.LOCALAPPDATA || '';
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    localAppData ? path.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe') : '',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);

  for (const cand of candidates) {
    if (fs.existsSync(cand)) return cand;
  }
  throw new Error(
    'No Chromium/Chrome executable found. Set CHROMIUM_PATH or install Chrome/Playwright Chromium.'
  );
}

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let relPath = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, '');
      if (!relPath) relPath = 'index.html';
      let filePath = path.resolve(rootDir, relPath);
      if (!filePath.startsWith(rootDir)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(rootDir, 'index.html');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${addr.port}`,
      });
    });
  });
}

class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.eventWaiters = [];

    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(typeof event.data === 'string' ? event.data : event.data.toString());
      if (typeof msg.id === 'number') {
        const p = this.pending.get(msg.id);
        if (p) {
          this.pending.delete(msg.id);
          if (msg.error) {
            p.reject(new Error(`CDP ${p.method} error: ${msg.error.message}`));
          } else {
            p.resolve(msg.result);
          }
        }
      } else if (msg.method) {
        const remaining = [];
        for (const waiter of this.eventWaiters) {
          if (
            waiter.method === msg.method &&
            (waiter.sessionId === undefined || waiter.sessionId === msg.sessionId)
          ) {
            clearTimeout(waiter.timer);
            waiter.resolve(msg.params);
          } else {
            remaining.push(waiter);
          }
        }
        this.eventWaiters = remaining;
      }
    });
  }

  send(method, params = {}, sessionId) {
    const id = this.nextId++;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify(payload));
    });
  }

  waitForEvent(method, sessionId, timeoutMs = 15000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.eventWaiters = this.eventWaiters.filter((w) => w !== waiter);
        reject(new Error(`Timed out waiting for CDP event ${method}`));
      }, timeoutMs);
      const waiter = { method, sessionId, resolve, timer };
      this.eventWaiters.push(waiter);
    });
  }

  async evalInTab(sessionId, expression) {
    const res = await this.send(
      'Runtime.evaluate',
      {
        expression,
        awaitPromise: true,
        returnByValue: true,
      },
      sessionId
    );
    if (res.exceptionDetails) {
      const desc =
        res.exceptionDetails.exception?.description ||
        res.exceptionDetails.text ||
        'Unknown JS exception';
      throw new Error(`Page evaluation failed: ${desc}`);
    }
    return res.result?.value;
  }

  close() {
    this.ws.close();
  }
}

async function launchChromium(executablePath, userDataDir) {
  const args = [
    '--headless=new',
    '--window-size=1280,800',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ];

  const proc = spawn(executablePath, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const wsUrl = await new Promise((resolve, reject) => {
    let stderr = '';
    const timer = setTimeout(() => {
      reject(new Error(`Timed out starting Chromium. stderr:\n${stderr}`));
    }, 20000);

    const onData = (chunk) => {
      stderr += chunk.toString();
      const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    };
    proc.stderr.on('data', onData);
    proc.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chromium exited early with code ${code}. stderr:\n${stderr}`));
    });
  });

  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', (err) => reject(new Error(`WebSocket error: ${err}`)), {
      once: true,
    });
  });

  return { proc, cdp: new CdpClient(ws) };
}

async function openTab(cdp, url) {
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', {
    targetId,
    flatten: true,
  });
  await cdp.send('Page.enable', {}, sessionId);
  await cdp.send('Runtime.enable', {}, sessionId);
  const loadPromise = cdp.waitForEvent('Page.loadEventFired', sessionId, 20000);
  await cdp.send('Page.navigate', { url }, sessionId);
  await loadPromise;
  return { targetId, sessionId };
}

async function waitForSelector(cdp, sessionId, selector, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const found = await cdp.evalInTab(
      sessionId,
      `Boolean(document.querySelector(${JSON.stringify(selector)}))`
    );
    if (found) return;
    await sleep(50);
  }
  throw new Error(`Timed out waiting for selector: ${selector}`);
}

async function openScratchpad(cdp, sessionId) {
  const expandSel = 'button[aria-label="Mở rộng Bảng điều khiển học tập"]';
  const btnSel = 'button[title="Nháp nhanh tự lưu ngay tại chỗ"]';
  const textareaSel = 'textarea[placeholder*="Ghi nhanh ý tưởng"]';

  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    const state = await cdp.evalInTab(
      sessionId,
      `({
        hasTextarea: Boolean(document.querySelector(${JSON.stringify(textareaSel)})),
        hasBtn: Boolean(document.querySelector(${JSON.stringify(btnSel)})),
        hasExpand: Boolean(document.querySelector(${JSON.stringify(expandSel)})),
      })`
    );
    if (state.hasTextarea) return;
    if (state.hasBtn) {
      await cdp.evalInTab(
        sessionId,
        `document.querySelector(${JSON.stringify(btnSel)}).click()`
      );
      await waitForSelector(cdp, sessionId, textareaSel, 10000);
      return;
    }
    if (state.hasExpand) {
      await cdp.evalInTab(
        sessionId,
        `document.querySelector(${JSON.stringify(expandSel)}).click()`
      );
      await waitForSelector(cdp, sessionId, btnSel, 10000);
      await cdp.evalInTab(
        sessionId,
        `document.querySelector(${JSON.stringify(btnSel)}).click()`
      );
      await waitForSelector(cdp, sessionId, textareaSel, 10000);
      return;
    }
    await sleep(50);
  }
  const debugSummary = await cdp.evalInTab(
    sessionId,
    `({
      title: document.title,
      textSample: (document.body?.innerText || '').slice(0, 300),
      buttons: Array.from(document.querySelectorAll('button')).slice(0, 20).map((b) => ({
        title: b.getAttribute('title'),
        aria: b.getAttribute('aria-label'),
        text: (b.textContent || '').trim().slice(0, 40),
      })),
    })`
  );
  throw new Error(
    `Timed out waiting for scratchpad controls. Page debug: ${JSON.stringify(debugSummary)}`
  );
}

async function setScratchpadValueViaReact(cdp, sessionId, value) {
  const textareaSel = 'textarea[placeholder*="Ghi nhanh ý tưởng"]';
  await cdp.evalInTab(
    sessionId,
    `(() => {
      const el = document.querySelector(${JSON.stringify(textareaSel)});
      if (!el) throw new Error('Scratchpad textarea not found');
      el.focus();
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event('input', { bubbles: true }));
    })()`
  );
}

async function appendKeyboardTextToScratchpad(cdp, sessionId, text) {
  const textareaSel = 'textarea[placeholder*="Ghi nhanh ý tưởng"]';
  await cdp.evalInTab(
    sessionId,
    `(() => {
      const el = document.querySelector(${JSON.stringify(textareaSel)});
      if (!el) throw new Error('Scratchpad textarea not found');
      el.focus();
      const len = el.value.length;
      el.setSelectionRange(len, len);
    })()`
  );
  await cdp.send('Input.insertText', { text }, sessionId);
}

async function readDurableScratchpads(cdp, sessionId) {
  return cdp.evalInTab(
    sessionId,
    `(async () => {
      const textarea = document.querySelector('textarea[placeholder*="Ghi nhanh ý tưởng"]');
      const ui = textarea ? textarea.value : null;
      let ls = null;
      try {
        const raw = localStorage.getItem('scholaros_state_v1');
        ls = raw ? JSON.parse(raw).scratchpad : null;
      } catch {
        ls = '__PARSE_ERR__';
      }
      const idb = await new Promise((resolve) => {
        const req = indexedDB.open('ScholarOSDB', 1);
        req.onerror = () => resolve('__IDB_OPEN_ERR__');
        req.onsuccess = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('snapshots')) {
            resolve(null);
            return;
          }
          const tx = db.transaction('snapshots', 'readonly');
          const getReq = tx.objectStore('snapshots').get('primary');
          getReq.onsuccess = () => resolve(getReq.result ? getReq.result.scratchpad : null);
          getReq.onerror = () => resolve('__IDB_READ_ERR__');
        };
      });
      return { ui, ls, idb };
    })()`
  );
}

async function installIdbWriteRecorder(cdp, sessionId) {
  await cdp.evalInTab(
    sessionId,
    `(() => {
      if (window.__r15IdbWrites) {
        window.__r15IdbWrites.length = 0;
        return;
      }
      window.__r15IdbWrites = [];
      const origPut = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (value, key) {
        try {
          if (this.name === 'snapshots' && key === 'primary' && value && typeof value.scratchpad === 'string') {
            window.__r15IdbWrites.push({ ts: Date.now(), scratchpad: value.scratchpad });
          }
        } catch {
          // ignore observer errors
        }
        return origPut.apply(this, arguments);
      };
    })()`
  );
}

async function readIdbWriteLog(cdp, sessionId) {
  return cdp.evalInTab(sessionId, `window.__r15IdbWrites ? [...window.__r15IdbWrites] : []`);
}

async function holdExclusiveLockInTab(cdp, sessionId) {
  const acquired = await cdp.evalInTab(
    sessionId,
    `new Promise((resolve, reject) => {
      window.__releaseExclusiveLock = null;
      navigator.locks.request(${JSON.stringify(LOCK_NAME)}, { mode: 'exclusive' }, () => {
        return new Promise((release) => {
          window.__releaseExclusiveLock = release;
          resolve(true);
        });
      }).catch(reject);
    })`
  );
  assert.equal(acquired, true, 'Tab C failed to acquire exclusive Web Lock');
}

async function releaseExclusiveLockInTab(cdp, sessionId) {
  await cdp.evalInTab(
    sessionId,
    `(() => {
      if (typeof window.__releaseExclusiveLock === 'function') {
        const fn = window.__releaseExclusiveLock;
        window.__releaseExclusiveLock = null;
        fn();
      }
    })()`
  );
}

async function reloadAndOpenScratchpad(cdp, sessionId) {
  const loadPromise = cdp.waitForEvent('Page.loadEventFired', sessionId, 20000);
  await cdp.send('Page.reload', { ignoreCache: false }, sessionId);
  await loadPromise;
  // Allow async IDB hydration to finish
  await sleep(300);
  await openScratchpad(cdp, sessionId);
}

async function main() {
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    throw new Error('dist/index.html missing — run `npm run build` first.');
  }

  const executablePath = resolveChromiumExecutable();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'scholaros-r15-chromium-'));
  const { server, baseUrl } = await startStaticServer(DIST_DIR);
  let proc = null;
  let cdp = null;

  try {
    const launched = await launchChromium(executablePath, userDataDir);
    proc = launched.proc;
    cdp = launched.cdp;

    const tabB = await openTab(cdp, baseUrl);
    await sleep(400);
    await openScratchpad(cdp, tabB.sessionId);

    // Seed baseline ORIGINAL and verify reload persistence
    await setScratchpadValueViaReact(cdp, tabB.sessionId, 'ORIGINAL');
    await sleep(400);
    const baseline = await readDurableScratchpads(cdp, tabB.sessionId);
    assert.deepEqual(baseline, { ui: 'ORIGINAL', ls: 'ORIGINAL', idb: 'ORIGINAL' });

    await reloadAndOpenScratchpad(cdp, tabB.sessionId);
    const afterBaseReload = await readDurableScratchpads(cdp, tabB.sessionId);
    assert.deepEqual(afterBaseReload, { ui: 'ORIGINAL', ls: 'ORIGINAL', idb: 'ORIGINAL' });

    // Open Tab C on same origin to hold real Web Lock
    const tabC = await openTab(cdp, baseUrl);
    await sleep(300);

    // Scenario 1: P1-R14-01 primary reproduction (FIRST EDIT blocked by lock -> SECOND EDIT -> delayed retry -> reload)
    await installIdbWriteRecorder(cdp, tabB.sessionId);
    await holdExclusiveLockInTab(cdp, tabC.sessionId);

    await setScratchpadValueViaReact(cdp, tabB.sessionId, 'FIRST EDIT');
    await sleep(260); // past 150ms debounce -> hits exclusive lock & queues pending retry

    const whileLocked = await readDurableScratchpads(cdp, tabB.sessionId);
    assert.equal(whileLocked.ui, 'FIRST EDIT');
    assert.equal(whileLocked.ls, 'ORIGINAL', 'localStorage must not mutate while exclusive lock is held');
    assert.equal(whileLocked.idb, 'ORIGINAL', 'IndexedDB must not mutate while exclusive lock is held');

    await releaseExclusiveLockInTab(cdp, tabC.sessionId);
    await setScratchpadValueViaReact(cdp, tabB.sessionId, 'SECOND EDIT');

    // Wait past 150ms debounce AND multiple 250ms retry poll ticks
    await sleep(900);

    const afterSecondEdit = await readDurableScratchpads(cdp, tabB.sessionId);
    const writeLog1 = await readIdbWriteLog(cdp, tabB.sessionId);
    assert.deepEqual(afterSecondEdit, {
      ui: 'SECOND EDIT',
      ls: 'SECOND EDIT',
      idb: 'SECOND EDIT',
    });
    const lastWrite1 = writeLog1[writeLog1.length - 1];
    assert.equal(
      lastWrite1?.scratchpad,
      'SECOND EDIT',
      `Stale write detected in IndexedDB log: ${JSON.stringify(writeLog1)}`
    );

    await reloadAndOpenScratchpad(cdp, tabB.sessionId);
    const afterReload1 = await readDurableScratchpads(cdp, tabB.sessionId);
    assert.deepEqual(afterReload1, {
      ui: 'SECOND EDIT',
      ls: 'SECOND EDIT',
      idb: 'SECOND EDIT',
    });

    // Scenario 2: Single-character keyboard edit ("Results" -> "Results!") under lock contention + reload
    await installIdbWriteRecorder(cdp, tabB.sessionId);
    await holdExclusiveLockInTab(cdp, tabC.sessionId);

    await setScratchpadValueViaReact(cdp, tabB.sessionId, 'Results');
    await sleep(210); // lock contention buffers "Results" as pending

    const whileLocked2 = await readDurableScratchpads(cdp, tabB.sessionId);
    assert.equal(whileLocked2.ls, 'SECOND EDIT');
    assert.equal(whileLocked2.idb, 'SECOND EDIT');

    await releaseExclusiveLockInTab(cdp, tabC.sessionId);
    await appendKeyboardTextToScratchpad(cdp, tabB.sessionId, '!');

    await sleep(900);

    const afterBang = await readDurableScratchpads(cdp, tabB.sessionId);
    const writeLog2 = await readIdbWriteLog(cdp, tabB.sessionId);
    assert.deepEqual(afterBang, {
      ui: 'Results!',
      ls: 'Results!',
      idb: 'Results!',
    });
    assert.equal(
      writeLog2[writeLog2.length - 1]?.scratchpad,
      'Results!',
      `Stale 'Results' overwrote 'Results!' in log: ${JSON.stringify(writeLog2)}`
    );

    await reloadAndOpenScratchpad(cdp, tabB.sessionId);
    const afterReload2 = await readDurableScratchpads(cdp, tabB.sessionId);
    assert.deepEqual(afterReload2, {
      ui: 'Results!',
      ls: 'Results!',
      idb: 'Results!',
    });

    // Scenario 3: 3 repeated tight-timing cycles (170ms, 200ms, 250ms) verifying 0/3 stale overwrites
    const delays = [170, 200, 250];
    for (let i = 0; i < delays.length; i++) {
      const firstVal = `CYCLE_${i}_OLD`;
      const secondVal = `CYCLE_${i}_NEW!`;
      await installIdbWriteRecorder(cdp, tabB.sessionId);
      await holdExclusiveLockInTab(cdp, tabC.sessionId);
      await setScratchpadValueViaReact(cdp, tabB.sessionId, firstVal);
      await sleep(delays[i]);
      await releaseExclusiveLockInTab(cdp, tabC.sessionId);
      await setScratchpadValueViaReact(cdp, tabB.sessionId, secondVal);
      await sleep(850);

      const state = await readDurableScratchpads(cdp, tabB.sessionId);
      const log = await readIdbWriteLog(cdp, tabB.sessionId);
      assert.deepEqual(state, { ui: secondVal, ls: secondVal, idb: secondVal });
      assert.equal(log[log.length - 1]?.scratchpad, secondVal);

      await reloadAndOpenScratchpad(cdp, tabB.sessionId);
      const reloaded = await readDurableScratchpads(cdp, tabB.sessionId);
      assert.deepEqual(reloaded, { ui: secondVal, ls: secondVal, idb: secondVal });
    }

    console.log(
      '[test:chromium-autosave] PASS — Mounted Chromium verified lock contention, superseding edits (FIRST EDIT->SECOND EDIT, Results->Results!, 3/3 stress cycles), delayed 250ms retries, IndexedDB write ordering, and browser reloads.'
    );
  } finally {
    if (cdp) {
      try {
        cdp.close();
      } catch {
        // ignore close errors
      }
    }
    if (proc && !proc.killed) {
      try {
        proc.kill();
      } catch {
        // ignore kill errors
      }
    }
    server.close();
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // ignore temp dir cleanup failure on Windows handle lag
    }
  }
}

main().catch((err) => {
  console.error('[test:chromium-autosave] FAIL:', err);
  process.exit(1);
});

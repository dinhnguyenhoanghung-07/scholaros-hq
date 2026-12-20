import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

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

async function openTab(cdp, url, browserContextId) {
  const createParams = { url: 'about:blank' };
  if (browserContextId) createParams.browserContextId = browserContextId;
  const { targetId } = await cdp.send('Target.createTarget', createParams);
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

async function openTabWithInitScript(cdp, url, initScript, browserContextId) {
  const createParams = { url: 'about:blank' };
  if (browserContextId) createParams.browserContextId = browserContextId;
  const { targetId } = await cdp.send('Target.createTarget', createParams);
  const { sessionId } = await cdp.send('Target.attachToTarget', {
    targetId,
    flatten: true,
  });
  await cdp.send('Page.enable', {}, sessionId);
  await cdp.send('Runtime.enable', {}, sessionId);
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: initScript }, sessionId);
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

async function waitForAppReady(cdp, sessionId, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const ready = await cdp.evalInTab(
      sessionId,
      `Boolean(document.querySelector('button[aria-label="Cài đặt"]') && document.querySelector('[data-profile-hydrated="true"][data-chat-hydrated="true"][data-media-sync-settled="true"]'))`
    );
    if (ready) return;
    await sleep(60);
  }
  throw new Error('Timed out waiting for app shell, profile/chat hydration & settled media sync');
}

async function waitForDurableScratchpad(cdp, sessionId, expected, timeoutMs = 3000) {
  const deadline = Date.now() + timeoutMs;
  let last = null;
  while (Date.now() < deadline) {
    last = await readDurableScratchpads(cdp, sessionId);
    if (last.ui === expected && last.ls === expected && last.idb === expected) {
      return last;
    }
    await sleep(80);
  }
  return last;
}

async function reloadAndOpenScratchpad(cdp, sessionId) {
  const loadPromise = cdp.waitForEvent('Page.loadEventFired', sessionId, 20000);
  await cdp.send('Page.reload', { ignoreCache: false }, sessionId);
  await loadPromise;
  await waitForAppReady(cdp, sessionId);
  await openScratchpad(cdp, sessionId);
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC32_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function generateValidPng512(seedOffset = 0) {
  const width = 512;
  const height = 512;
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = 1 + width * 3;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // filter None
    const by = y >> 4;
    for (let x = 0; x < width; x++) {
      const px = rowStart + 1 + x * 3;
      const bx = x >> 5;
      const diag = Math.abs(x - y) < 6 ? 1 : 0;
      raw[px] = diag ? (235 + seedOffset) & 0xff : (by * 17 + bx * 19 + seedOffset * 7) & 0xff;
      raw[px + 1] = diag ? 180 : (bx * 23 + ((by & 1) * 16) + seedOffset * 13) & 0xff;
      raw[px + 2] = diag ? 60 : (by * 13 + 40 + seedOffset * 29) & 0xff;
    }
  }
  const idat = zlib.deflateSync(raw, { level: 6 });
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

async function armSimulatedRestore(cdp, sessionId, ownerTabId = 'tab_a_restorer') {
  return cdp.evalInTab(
    sessionId,
    `(async () => {
      const rawLs = localStorage.getItem('scholaros_state_v1');
      const meta = await new Promise((resolve) => {
        const req = indexedDB.open('ScholarOSCore', 1);
        req.onerror = () => resolve({ activeGeneration: 'G1', revision: 1 });
        req.onsuccess = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('meta')) {
            resolve({ activeGeneration: 'G1', revision: 1 });
            return;
          }
          const tx = db.transaction('meta', 'readonly');
          const getReq = tx.objectStore('meta').get('generations');
          getReq.onsuccess = () => resolve(getReq.result || { activeGeneration: 'G1', revision: 1 });
          getReq.onerror = () => resolve({ activeGeneration: 'G1', revision: 1 });
        };
      });
      const wal = {
        status: 'in_progress',
        startedAt: new Date().toISOString(),
        expectedGeneration: meta.activeGeneration || 'G1',
        expectedRevision: meta.revision || 1,
        restoreScope: 'legacy_scholar_data',
        ownerTabId: ${JSON.stringify(ownerTabId)},
        heartbeatAt: Date.now(),
        localStorageSnapshot: [['scholaros_state_v1', rawLs]],
      };
      await new Promise((resolve, reject) => {
        const req = indexedDB.open('ScholarOSCore', 1);
        req.onerror = () => reject(new Error('Failed to open ScholarOSCore'));
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('journal', 'readwrite');
          tx.objectStore('journal').put(wal, 'pending_restore');
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => reject(new Error('Failed to write pending_restore'));
          tx.onabort = () => reject(new Error('Aborted pending_restore write'));
        };
      });
      const lease = JSON.stringify({
        ownerTabId: ${JSON.stringify(ownerTabId)},
        updatedAt: Date.now(),
        expiresAt: Date.now() + 6000,
      });
      localStorage.setItem('scholaros_restore_lease_v1', lease);
      window.dispatchEvent(new CustomEvent('scholaros:external-restore-state', { detail: { active: true } }));
      return meta;
    })()`
  );
}

async function clearSimulatedRestore(cdp, sessionId, dispatchUnlockEvent = true) {
  await cdp.evalInTab(
    sessionId,
    `(async () => {
      await new Promise((resolve, reject) => {
        const req = indexedDB.open('ScholarOSCore', 1);
        req.onerror = () => reject(new Error('Failed to open ScholarOSCore'));
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('journal', 'readwrite');
          tx.objectStore('journal').delete('pending_restore');
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => reject(new Error('Failed to delete pending_restore'));
          tx.onabort = () => reject(new Error('Aborted pending_restore delete'));
        };
      });
      localStorage.removeItem('scholaros_restore_lease_v1');
      if (${JSON.stringify(dispatchUnlockEvent)}) {
        window.dispatchEvent(new CustomEvent('scholaros:external-restore-state', { detail: { active: false } }));
      }
    })()`
  );
}

async function commitSimulatedGenerationAdvance(cdp, sessionId, nextScratchpad) {
  return cdp.evalInTab(
    sessionId,
    `(async () => {
      const rawLs = localStorage.getItem('scholaros_state_v1');
      const parsed = rawLs ? JSON.parse(rawLs) : {};
      parsed.scratchpad = ${JSON.stringify(nextScratchpad)};
      parsed.updatedAt = new Date().toISOString();
      const serialized = JSON.stringify(parsed);
      localStorage.setItem('scholaros_state_v1', serialized);

      await new Promise((resolve, reject) => {
        const req = indexedDB.open('ScholarOSDB', 1);
        req.onerror = () => reject(new Error('Failed to open ScholarOSDB'));
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('snapshots', 'readwrite');
          tx.objectStore('snapshots').put(parsed, 'primary');
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => reject(new Error('Failed to update ScholarOSDB'));
          tx.onabort = () => reject(new Error('Aborted ScholarOSDB update'));
        };
      });

      const nextMeta = await new Promise((resolve, reject) => {
        const req = indexedDB.open('ScholarOSCore', 1);
        req.onerror = () => reject(new Error('Failed to open ScholarOSCore'));
        req.onsuccess = () => {
          const db = req.result;
          const txRead = db.transaction('meta', 'readonly');
          const getReq = txRead.objectStore('meta').get('generations');
          getReq.onsuccess = () => {
            const cur = getReq.result || { activeGeneration: 'G1', revision: 1 };
            const rev = (Number(cur.revision) || 1) + 1;
            const meta = {
              activeGeneration: 'G' + rev,
              revision: rev,
              updatedAt: new Date().toISOString(),
            };
            const txWrite = db.transaction(['meta', 'journal'], 'readwrite');
            txWrite.objectStore('meta').put(meta, 'generations');
            txWrite.objectStore('journal').delete('pending_restore');
            txWrite.oncomplete = () => resolve(meta);
            txWrite.onerror = () => reject(new Error('Failed to write next generation meta'));
            txWrite.onabort = () => reject(new Error('Aborted next generation meta write'));
          };
          getReq.onerror = () => reject(new Error('Failed to read current generation meta'));
        };
      });

      localStorage.setItem('scholaros_active_generation_v1', JSON.stringify(nextMeta));
      localStorage.removeItem('scholaros_restore_lease_v1');
      window.dispatchEvent(
        new CustomEvent('scholaros:core-generation-changed', {
          detail: {
            type: 'GENERATION_CHANGED',
            activeGeneration: nextMeta.activeGeneration,
            revision: nextMeta.revision,
          },
        })
      );
      window.dispatchEvent(
        new CustomEvent('scholaros:external-restore-state', { detail: { active: false } })
      );
      return nextMeta;
    })()`
  );
}

async function openTutorDrawer(cdp, sessionId) {
  const textareaSel = 'textarea[placeholder*="Ctrl+V dán ảnh chụp màn hình"]';
  const expandSel = 'button[aria-label="Mở rộng Bảng điều khiển học tập"]';
  const dockTutorSel = 'button[title*="Ctrl+J"]';
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    const state = await cdp.evalInTab(
      sessionId,
      `({
        open: Boolean(document.querySelector(${JSON.stringify(textareaSel)})),
        hasDockBtn: Boolean(document.querySelector(${JSON.stringify(dockTutorSel)})),
        hasExpand: Boolean(document.querySelector(${JSON.stringify(expandSel)})),
      })`
    );
    if (state.open) return;
    if (state.hasDockBtn) {
      await cdp.evalInTab(
        sessionId,
        `document.querySelector(${JSON.stringify(dockTutorSel)}).click()`
      );
      await waitForSelector(cdp, sessionId, textareaSel, 10000);
      return;
    }
    if (state.hasExpand) {
      await cdp.evalInTab(
        sessionId,
        `document.querySelector(${JSON.stringify(expandSel)}).click()`
      );
      await waitForSelector(cdp, sessionId, dockTutorSel, 10000);
      await cdp.evalInTab(
        sessionId,
        `document.querySelector(${JSON.stringify(dockTutorSel)}).click()`
      );
      await waitForSelector(cdp, sessionId, textareaSel, 10000);
      return;
    }
    await sleep(50);
  }
  throw new Error('Timed out opening Hỏi Em drawer');
}

async function readTutorChatIdbMedia(cdp, sessionId, expectedDataUrl) {
  return cdp.evalInTab(
    sessionId,
    `(async () => {
      const target = ${JSON.stringify(expectedDataUrl)};
      const openDb = () => new Promise((resolve) => {
        const req = indexedDB.open('scholaros_chat_history_db', 1);
        req.onerror = () => resolve(null);
        req.onsuccess = () => resolve(req.result);
      });
      const db = await openDb();
      if (!db) return { chatHasExact: false, overlayHasExact: false, chatLen: 0, overlayLen: 0 };

      const readKey = (storeName, key) => new Promise((resolve) => {
        if (!db.objectStoreNames.contains(storeName)) return resolve(null);
        const tx = db.transaction(storeName, 'readonly');
        const r = tx.objectStore(storeName).get(key);
        r.onsuccess = () => resolve(r.result ?? null);
        r.onerror = () => resolve(null);
      });

      const chat = await readKey('chat_threads', 'threads');
      const overlay = await readKey('overlay_threads', 'all');

      let chatLen = 0;
      let chatHasExact = false;
      if (Array.isArray(chat)) {
        for (const t of chat) {
          for (const m of t?.messages || []) {
            const url = m?.attachmentPreviewUrl;
            if (typeof url === 'string' && url.length > chatLen) chatLen = url.length;
            if (url === target) chatHasExact = true;
          }
        }
      }

      let overlayLen = 0;
      let overlayHasExact = false;
      if (overlay && typeof overlay === 'object') {
        for (const list of Object.values(overlay)) {
          if (!Array.isArray(list)) continue;
          for (const m of list) {
            const url = m?.attachmentPreviewUrl;
            if (typeof url === 'string' && url.length > overlayLen) overlayLen = url.length;
            if (url === target) overlayHasExact = true;
          }
        }
      }

      return { chatHasExact, overlayHasExact, chatLen, overlayLen };
    })()`
  );
}

async function captureFullBackupViaSettings(cdp, sessionId) {
  await cdp.evalInTab(
    sessionId,
    `(() => {
      window.__r16Errors = [];
      const origErr = console.error.bind(console);
      console.error = function (...args) {
        window.__r16Errors.push(args.map((a) => String(a)).join(' '));
        return origErr(...args);
      };
      window.__r16CapturedBackupText = null;
      window.__r16CreateCalls = 0;
      window.__r16LastBlobLen = 0;
      const origCreate = URL.createObjectURL.bind(URL);
      URL.createObjectURL = function (blob) {
        window.__r16CreateCalls += 1;
        if (blob && typeof blob.text === 'function') {
          blob.text().then((txt) => {
            window.__r16LastBlobLen = txt.length;
            if (txt.includes('"backupMode"')) {
              window.__r16CapturedBackupText = txt;
            }
          });
        }
        return origCreate(blob);
      };
      const origClick = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () {
        if (this.download && String(this.download).includes('scholaros-full')) {
          return;
        }
        return origClick.apply(this, arguments);
      };
    })()`
  );

  // Close Hỏi Em drawer first if open so nothing intercepts modal backdrop/focus
  await cdp.evalInTab(
    sessionId,
    `(() => {
      const closeBtn = document.querySelector('button[aria-label="Đóng cửa sổ"]');
      if (closeBtn) closeBtn.click();
    })()`
  );
  await sleep(150);

  // Open Settings modal -> Dữ liệu & Đồng bộ -> Tải sao lưu đầy đủ (kèm media)
  await cdp.evalInTab(
    sessionId,
    `(() => {
      const btn = document.querySelector('button[aria-label="Cài đặt"]');
      if (!btn) throw new Error('Settings button not found');
      btn.click();
    })()`
  );
  const tabDeadline = Date.now() + 10000;
  let clickedTab = false;
  while (Date.now() < tabDeadline) {
    clickedTab = await cdp.evalInTab(
      sessionId,
      `(() => {
        const tab = Array.from(document.querySelectorAll('button')).find((b) =>
          (b.textContent || '').includes('Dữ liệu & Đồng bộ')
        );
        if (!tab) return false;
        tab.click();
        return true;
      })()`
    );
    if (clickedTab) break;
    await sleep(80);
  }
  if (!clickedTab) throw new Error('Dữ liệu & Đồng bộ tab not found');

  const btnDeadline = Date.now() + 10000;
  let clickedExport = false;
  while (Date.now() < btnDeadline) {
    clickedExport = await cdp.evalInTab(
      sessionId,
      `(() => {
        const btn = Array.from(document.querySelectorAll('button')).find((b) =>
          (b.textContent || '').includes('Tải sao lưu đầy đủ (kèm media)')
        );
        if (!btn) return false;
        btn.click();
        return true;
      })()`
    );
    if (clickedExport) break;
    await sleep(80);
  }
  if (!clickedExport) throw new Error('Full backup button not found');

  const deadline = Date.now() + 12000;
  while (Date.now() < deadline) {
    const txt = await cdp.evalInTab(sessionId, `window.__r16CapturedBackupText`);
    if (typeof txt === 'string' && txt.length > 0) return txt;
    await sleep(100);
  }
  const diag = await cdp.evalInTab(
    sessionId,
    `(() => {
      const fullBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        (b.textContent || '').includes('Tải sao lưu đầy đủ')
      );
      return {
        createCalls: window.__r16CreateCalls || 0,
        lastBlobLen: window.__r16LastBlobLen || 0,
        fullBtnDisabled: fullBtn?.disabled,
        errors: window.__r16Errors || [],
        mediaSyncState: localStorage.getItem('scholaros_media_sync_state_v1'),
        settingsText: (document.querySelector('[aria-label="Cài đặt ScholarOS"]')?.innerText || '').slice(-600),
      };
    })()`
  );
  throw new Error(`Timed out capturing full backup JSON blob. diag=${JSON.stringify(diag)}`);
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
    await waitForAppReady(cdp, tabB.sessionId);
    await openScratchpad(cdp, tabB.sessionId);

    // Seed baseline ORIGINAL and wait deterministically for both durable stores to commit
    await setScratchpadValueViaReact(cdp, tabB.sessionId, 'ORIGINAL');
    const baseline = await waitForDurableScratchpad(cdp, tabB.sessionId, 'ORIGINAL', 3000);
    assert.deepEqual(baseline, { ui: 'ORIGINAL', ls: 'ORIGINAL', idb: 'ORIGINAL' });

    await reloadAndOpenScratchpad(cdp, tabB.sessionId);
    const afterBaseReload = await readDurableScratchpads(cdp, tabB.sessionId);
    assert.deepEqual(afterBaseReload, { ui: 'ORIGINAL', ls: 'ORIGINAL', idb: 'ORIGINAL' });

    // Open Tab C on same origin to hold real Web Lock, then re-activate Tab B as foreground tab
    const tabC = await openTab(cdp, baseUrl);
    await waitForAppReady(cdp, tabC.sessionId);
    await cdp.send('Target.activateTarget', { targetId: tabB.targetId });
    await sleep(150);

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

    // Part B (P1-R15-01): Edit recorded BEFORE restore lease starts (fires debounce while blocked)
    // B1: Rollback to G1 with unlock event -> JUST BEFORE AND subsequent LATER EDIT survive reload
    await setScratchpadValueViaReact(cdp, tabB.sessionId, 'ORIGINAL');
    await sleep(400);
    await setScratchpadValueViaReact(cdp, tabB.sessionId, 'JUST BEFORE');
    await sleep(25); // BEFORE 150ms debounce fires!
    await armSimulatedRestore(cdp, tabB.sessionId, 'tab_a_b1');
    await sleep(260); // 150ms debounce fires synchronously while blocked (wedged R15!)

    const b1WhileLocked = await readDurableScratchpads(cdp, tabB.sessionId);
    assert.equal(b1WhileLocked.ls, 'ORIGINAL', 'B1: LS must stay ORIGINAL during restore lock');
    assert.equal(b1WhileLocked.idb, 'ORIGINAL', 'B1: IDB must stay ORIGINAL during restore lock');

    await clearSimulatedRestore(cdp, tabB.sessionId, true);
    await sleep(600);
    assert.deepEqual(await readDurableScratchpads(cdp, tabB.sessionId), {
      ui: 'JUST BEFORE',
      ls: 'JUST BEFORE',
      idb: 'JUST BEFORE',
    });
    await reloadAndOpenScratchpad(cdp, tabB.sessionId);
    assert.deepEqual(await readDurableScratchpads(cdp, tabB.sessionId), {
      ui: 'JUST BEFORE',
      ls: 'JUST BEFORE',
      idb: 'JUST BEFORE',
    });

    await setScratchpadValueViaReact(cdp, tabB.sessionId, 'LATER EDIT');
    await sleep(550);
    assert.deepEqual(await readDurableScratchpads(cdp, tabB.sessionId), {
      ui: 'LATER EDIT',
      ls: 'LATER EDIT',
      idb: 'LATER EDIT',
    });
    await reloadAndOpenScratchpad(cdp, tabB.sessionId);
    assert.deepEqual(await readDurableScratchpads(cdp, tabB.sessionId), {
      ui: 'LATER EDIT',
      ls: 'LATER EDIT',
      idb: 'LATER EDIT',
    });

    // B2: Rollback WITHOUT unlock event (relying solely on 250ms poll reconciliation)
    await setScratchpadValueViaReact(cdp, tabB.sessionId, 'JUST BEFORE NO BC');
    await sleep(25);
    await armSimulatedRestore(cdp, tabB.sessionId, 'tab_a_b2');
    await sleep(260);
    await clearSimulatedRestore(cdp, tabB.sessionId, false);
    await sleep(750);
    assert.deepEqual(await readDurableScratchpads(cdp, tabB.sessionId), {
      ui: 'JUST BEFORE NO BC',
      ls: 'JUST BEFORE NO BC',
      idb: 'JUST BEFORE NO BC',
    });
    await setScratchpadValueViaReact(cdp, tabB.sessionId, 'LATER EDIT NO BC');
    await sleep(550);
    await reloadAndOpenScratchpad(cdp, tabB.sessionId);
    assert.deepEqual(await readDurableScratchpads(cdp, tabB.sessionId), {
      ui: 'LATER EDIT NO BC',
      ls: 'LATER EDIT NO BC',
      idb: 'LATER EDIT NO BC',
    });

    // B3: Successful G1 -> G2 switch after blocked debounce -> G2 edit survives reload
    await setScratchpadValueViaReact(cdp, tabB.sessionId, 'STALE PRE-G2');
    await sleep(25);
    await armSimulatedRestore(cdp, tabB.sessionId, 'tab_a_b3');
    await sleep(260);
    await commitSimulatedGenerationAdvance(cdp, tabB.sessionId, 'NEW G2');
    await sleep(500);
    assert.equal((await readDurableScratchpads(cdp, tabB.sessionId)).ls, 'NEW G2');
    await setScratchpadValueViaReact(cdp, tabB.sessionId, 'LATER G2 EDIT');
    await sleep(550);
    await reloadAndOpenScratchpad(cdp, tabB.sessionId);
    assert.deepEqual(await readDurableScratchpads(cdp, tabB.sessionId), {
      ui: 'LATER G2 EDIT',
      ls: 'LATER G2 EDIT',
      idb: 'LATER G2 EDIT',
    });

    // Part C (P1-R15-02): Real 512x512 PNG upload in Hỏi Em while Tab C holds exclusive boot lock
    const pngBuffer = generateValidPng512();
    const expectedPngDataUrl = `data:image/png;base64,${pngBuffer.toString('base64')}`;
    assert.ok(
      expectedPngDataUrl.length > 6000,
      `Expected 512x512 PNG dataUrl > 6000 chars so LS compacts it, got ${expectedPngDataUrl.length}`
    );
    const pngFilePath = path.join(userDataDir, 'r16-test-512.png');
    fs.writeFileSync(pngFilePath, pngBuffer);

    await openTutorDrawer(cdp, tabB.sessionId);
    await cdp.send('DOM.enable', {}, tabB.sessionId);
    const doc = await cdp.send('DOM.getDocument', {}, tabB.sessionId);
    const fileInput = await cdp.send(
      'DOM.querySelector',
      {
        nodeId: doc.root.nodeId,
        selector: 'input[type="file"][accept*="image/*"]',
      },
      tabB.sessionId
    );
    assert.ok(fileInput.nodeId > 0, 'Hỏi Em image file input not found');
    await cdp.send(
      'DOM.setFileInputFiles',
      {
        nodeId: fileInput.nodeId,
        files: [pngFilePath],
      },
      tabB.sessionId
    );
    await waitForSelector(cdp, tabB.sessionId, 'button[aria-label="Gỡ tệp"]', 10000);

    // Tab C holds REAL exclusive Web Lock while Tab B sends the PNG message
    await holdExclusiveLockInTab(cdp, tabC.sessionId);
    await cdp.evalInTab(
      tabB.sessionId,
      `(() => {
        const ta = document.querySelector('textarea[placeholder*="Ctrl+V dán ảnh chụp màn hình"]');
        if (!ta) throw new Error('Tutor textarea not found');
        const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
        setter.call(ta, 'Kiểm tra ảnh PNG khi lock');
        ta.dispatchEvent(new Event('input', { bubbles: true }));
        const form = ta.closest('form');
        const submitBtn = form ? form.querySelector('button[type="submit"]') : null;
        if (!submitBtn) throw new Error('Tutor submit button not found');
        submitBtn.click();
      })()`
    );

    // Confirm competing IDB writes do NOT occur while Tab C holds the exclusive lock
    await sleep(350);
    const duringLockMedia = await readTutorChatIdbMedia(cdp, tabB.sessionId, expectedPngDataUrl);
    assert.equal(duringLockMedia.chatHasExact, false, 'chat_threads must not write during exclusive lock');
    assert.equal(duringLockMedia.overlayHasExact, false, 'overlay_threads must not write during exclusive lock');

    // Release Tab C lock -> retry queue MUST persist exact full PNG into BOTH stores
    await releaseExclusiveLockInTab(cdp, tabC.sessionId);
    let afterLockMedia = await readTutorChatIdbMedia(cdp, tabB.sessionId, expectedPngDataUrl);
    const settleDeadline = Date.now() + 2500;
    while (
      (!afterLockMedia.chatHasExact || !afterLockMedia.overlayHasExact) &&
      Date.now() < settleDeadline
    ) {
      await sleep(100);
      afterLockMedia = await readTutorChatIdbMedia(cdp, tabB.sessionId, expectedPngDataUrl);
    }
    assert.equal(
      afterLockMedia.chatHasExact,
      true,
      `chat_threads missing full PNG after lock release: ${JSON.stringify(afterLockMedia)}`
    );
    assert.equal(
      afterLockMedia.overlayHasExact,
      true,
      `overlay_threads missing full PNG after lock release: ${JSON.stringify(afterLockMedia)}`
    );

    // Reload Tab B, re-open Hỏi Em, verify full PNG <img> survives reload
    const reloadPromise = cdp.waitForEvent('Page.loadEventFired', tabB.sessionId, 20000);
    await cdp.send('Page.reload', { ignoreCache: false }, tabB.sessionId);
    await reloadPromise;
    await sleep(450);
    await openTutorDrawer(cdp, tabB.sessionId);
    await sleep(350);
    const hasImgAfterReload = await cdp.evalInTab(
      tabB.sessionId,
      `Array.from(document.querySelectorAll('img')).some((img) => img.src === ${JSON.stringify(expectedPngDataUrl)})`
    );
    assert.equal(hasImgAfterReload, true, 'Full 512x512 PNG <img> missing in Hỏi Em after reload');

    // Capture Full Backup via Settings UI and verify byte-for-byte PNG integrity
    const backupText = await captureFullBackupViaSettings(cdp, tabB.sessionId);
    const backupJson = JSON.parse(backupText);
    assert.equal(backupJson.backupMode, 'full', 'Exported backupMode must be full');
    const manifest = Array.isArray(backupJson.mediaManifest) ? backupJson.mediaManifest : [];
    const omittedCount = manifest.filter((m) => m && m.omitted === true).length;
    assert.equal(omittedCount, 0, `Expected 0 omitted media entries, got ${omittedCount}`);
    const payloadEntries = backupJson.mediaPayloads ? Object.values(backupJson.mediaPayloads) : [];
    assert.ok(payloadEntries.length >= 1, 'Expected at least 1 mediaPayload entry in full backup');
    const matchedByteForByte = payloadEntries.some((entry) => {
      if (!entry || typeof entry.dataUrl !== 'string') return false;
      const commaIdx = entry.dataUrl.indexOf(',');
      if (commaIdx === -1) return false;
      const decoded = Buffer.from(entry.dataUrl.slice(commaIdx + 1), 'base64');
      return Buffer.compare(decoded, pngBuffer) === 0;
    });
    assert.equal(
      matchedByteForByte,
      true,
      'Full backup mediaPayloads did not contain byte-for-byte matching 512x512 PNG'
    );

    // Helper: install URL.createObjectURL capture + click "Tải sao lưu đầy đủ (kèm media)" and return outcome
    async function attemptFullBackupViaSettings(sessionId) {
      await cdp.evalInTab(
        sessionId,
        `(() => {
          if (!window.__r17HookedObjectUrl) {
            window.__r17HookedObjectUrl = true;
            const origCreate = URL.createObjectURL.bind(URL);
            URL.createObjectURL = function (blob) {
              window.__r17CreateCalls = (window.__r17CreateCalls || 0) + 1;
              if (blob && typeof blob.text === 'function') {
                blob.text().then((txt) => {
                  if (txt.includes('"backupMode"')) {
                    window.__r17CapturedBackupText = txt;
                  }
                });
              }
              return origCreate(blob);
            };
            const origClick = HTMLAnchorElement.prototype.click;
            HTMLAnchorElement.prototype.click = function () {
              if (this.download && String(this.download).includes('scholaros-full')) {
                return;
              }
              return origClick.apply(this, arguments);
            };
          }
          window.__r17CreateCalls = 0;
          window.__r17CapturedBackupText = null;
          const closeBtn = document.querySelector('button[aria-label="Đóng cửa sổ"]');
          if (closeBtn) closeBtn.click();
        })()`
      );
      await sleep(120);

      await cdp.evalInTab(
        sessionId,
        `(() => {
          const settingsOpen = Boolean(document.querySelector('[aria-label="Cài đặt ScholarOS"]'));
          if (!settingsOpen) {
            const btn = document.querySelector('button[aria-label="Cài đặt"]');
            if (!btn) throw new Error('Settings button not found');
            btn.click();
          }
        })()`
      );

      const tabDeadline = Date.now() + 10000;
      let clickedTab = false;
      while (Date.now() < tabDeadline) {
        clickedTab = await cdp.evalInTab(
          sessionId,
          `(() => {
            const tab = Array.from(document.querySelectorAll('button')).find((b) =>
              (b.textContent || '').includes('Dữ liệu & Đồng bộ')
            );
            if (!tab) return false;
            tab.click();
            return true;
          })()`
        );
        if (clickedTab) break;
        await sleep(80);
      }
      if (!clickedTab) throw new Error('Dữ liệu & Đồng bộ tab not found');

      const btnDeadline = Date.now() + 10000;
      let clickedBtn = false;
      while (Date.now() < btnDeadline) {
        clickedBtn = await cdp.evalInTab(
          sessionId,
          `(() => {
            const btn = Array.from(document.querySelectorAll('button')).find((b) =>
              (b.textContent || '').includes('Tải sao lưu đầy đủ (kèm media)')
            );
            if (!btn || btn.disabled) return false;
            btn.click();
            return true;
          })()`
        );
        if (clickedBtn) break;
        await sleep(80);
      }
      if (!clickedBtn) throw new Error('Full backup button not available');

      // Wait until export settles (either downloaded blob or re-enabled button with error message)
      await sleep(120);
      const settleStart = Date.now();
      while (Date.now() - settleStart < 10000) {
        const res = await cdp.evalInTab(
          sessionId,
          `(() => {
            const btn = Array.from(document.querySelectorAll('button')).find((b) =>
              (b.textContent || '').includes('Tải sao lưu đầy đủ (kèm media)')
            );
            return {
              disabled: Boolean(btn?.disabled),
              createCalls: window.__r17CreateCalls || 0,
              captured: window.__r17CapturedBackupText,
              text: (document.querySelector('[aria-label="Cài đặt ScholarOS"]')?.innerText || ''),
            };
          })()`
        );
        if (!res.disabled && (res.captured || res.createCalls === 0)) {
          return res;
        }
        if (res.captured) {
          return res;
        }
        await sleep(100);
      }
      throw new Error('Timed out waiting for full backup export attempt to settle');
    }

    async function attachAndSendPngInTutor(sessionId, filePath, promptText) {
      await openTutorDrawer(cdp, sessionId);
      await cdp.send('DOM.enable', {}, sessionId);
      const doc = await cdp.send('DOM.getDocument', {}, sessionId);
      const fileInput = await cdp.send(
        'DOM.querySelector',
        {
          nodeId: doc.root.nodeId,
          selector: 'input[type="file"][accept*="image/*"]',
        },
        sessionId
      );
      assert.ok(fileInput.nodeId > 0, 'Hỏi Em image file input not found');
      await cdp.send('DOM.setFileInputFiles', { nodeId: fileInput.nodeId, files: [filePath] }, sessionId);
      await waitForSelector(cdp, sessionId, 'button[aria-label="Gỡ tệp"]', 10000);
      await cdp.evalInTab(
        sessionId,
        `(() => {
          const ta = document.querySelector('textarea[placeholder*="Ctrl+V dán ảnh chụp màn hình"]');
          if (!ta) throw new Error('Tutor textarea not found');
          const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
          setter.call(ta, ${JSON.stringify(promptText)});
          ta.dispatchEvent(new Event('input', { bubbles: true }));
          const submitBtn = ta.closest('form')?.querySelector('button[type="submit"]');
          if (!submitBtn) throw new Error('Tutor submit button not found');
          submitBtn.click();
        })()`
      );
    }

    function assertBackupContainsExactPng(backupText, expectedBuf, label) {
      const parsed = JSON.parse(backupText);
      assert.equal(parsed.backupMode, 'full', `${label}: backupMode must be full`);
      const manifest = Array.isArray(parsed.mediaManifest) ? parsed.mediaManifest : [];
      const omitted = manifest.filter((m) => m && m.omitted === true).length;
      assert.equal(omitted, 0, `${label}: expected 0 omitted media, got ${omitted}`);
      const payloads = parsed.mediaPayloads ? Object.values(parsed.mediaPayloads) : [];
      assert.ok(payloads.length >= 2, `${label}: expected >= 2 mediaPayloads, got ${payloads.length}`);
      const hasMatch = payloads.some((entry) => {
        if (!entry || typeof entry.dataUrl !== 'string') return false;
        const comma = entry.dataUrl.indexOf(',');
        if (comma === -1) return false;
        return Buffer.compare(Buffer.from(entry.dataUrl.slice(comma + 1), 'base64'), expectedBuf) === 0;
      });
      assert.equal(hasMatch, true, `${label}: mediaPayloads missing byte-for-byte matching PNG`);
      return parsed;
    }

    // Part D1 (P1-R16-01): Exclusive Web Lock prevents incomplete full backup download
    const pngD1 = generateValidPng512(11);
    const pngD1Url = `data:image/png;base64,${pngD1.toString('base64')}`;
    const pngD1Path = path.join(userDataDir, 'r17-d1-512.png');
    fs.writeFileSync(pngD1Path, pngD1);

    // Close Settings modal left open by Part C before starting Part D1
    await cdp.evalInTab(
      tabB.sessionId,
      `(() => {
        const closeSettings = document.querySelector('button[aria-label="Đóng cài đặt"]');
        if (closeSettings) closeSettings.click();
      })()`
    );
    await sleep(120);

    await holdExclusiveLockInTab(cdp, tabC.sessionId);
    await attachAndSendPngInTutor(tabB.sessionId, pngD1Path, 'R17 D1 lock export');
    await sleep(200);
    const d1Blocked = await attemptFullBackupViaSettings(tabB.sessionId);
    assert.equal(d1Blocked.createCalls, 0, 'D1: incomplete full backup must NOT download while lock holds pending media');
    assert.match(d1Blocked.text, /chưa lưu hoàn tất/i, 'D1: expected clear Vietnamese pending-media error message');

    await releaseExclusiveLockInTab(cdp, tabC.sessionId);
    let d1Media = await readTutorChatIdbMedia(cdp, tabB.sessionId, pngD1Url);
    const d1Deadline = Date.now() + 3000;
    while ((!d1Media.chatHasExact || !d1Media.overlayHasExact) && Date.now() < d1Deadline) {
      await sleep(100);
      d1Media = await readTutorChatIdbMedia(cdp, tabB.sessionId, pngD1Url);
    }
    assert.equal(d1Media.chatHasExact, true, `D1: chat_threads missing pngD1 after lock release: ${JSON.stringify(d1Media)}`);
    assert.equal(d1Media.overlayHasExact, true, `D1: overlay_threads missing pngD1 after lock release: ${JSON.stringify(d1Media)}`);

    const d1Allowed = await attemptFullBackupViaSettings(tabB.sessionId);
    assert.ok(d1Allowed.captured, 'D1: full backup should download after persistence completes');
    assertBackupContainsExactPng(d1Allowed.captured, pngD1, 'D1');

    // Part D2 (P1-R16-01): Transient media tx abort prevents incomplete full backup download
    const pngD2 = generateValidPng512(27);
    const pngD2Url = `data:image/png;base64,${pngD2.toString('base64')}`;
    const pngD2Path = path.join(userDataDir, 'r17-d2-512.png');
    fs.writeFileSync(pngD2Path, pngD2);

    await cdp.evalInTab(
      tabB.sessionId,
      `(() => {
        window.__r17AbortMediaPuts = true;
        if (!window.__r17PatchedPut) {
          window.__r17PatchedPut = true;
          const origPut = IDBObjectStore.prototype.put;
          IDBObjectStore.prototype.put = function () {
            if (window.__r17AbortMediaPuts && (this.name === 'chat_threads' || this.name === 'overlay_threads')) {
              const req = origPut.apply(this, arguments);
              try { this.transaction.abort(); } catch {}
              return req;
            }
            return origPut.apply(this, arguments);
          };
        }
        const closeSettings = document.querySelector('button[aria-label="Đóng cài đặt"]');
        if (closeSettings) closeSettings.click();
      })()`
    );
    await sleep(120);
    await attachAndSendPngInTutor(tabB.sessionId, pngD2Path, 'R17 D2 abort export');
    await sleep(220);

    const d2Blocked = await attemptFullBackupViaSettings(tabB.sessionId);
    assert.equal(d2Blocked.createCalls, 0, 'D2: incomplete full backup must NOT download while tx aborts keep media pending');
    assert.match(d2Blocked.text, /chưa lưu hoàn tất/i, 'D2: expected clear Vietnamese pending-media error message');

    await cdp.evalInTab(tabB.sessionId, `window.__r17AbortMediaPuts = false;`);
    let d2Media = await readTutorChatIdbMedia(cdp, tabB.sessionId, pngD2Url);
    const d2Deadline = Date.now() + 3000;
    while ((!d2Media.chatHasExact || !d2Media.overlayHasExact) && Date.now() < d2Deadline) {
      await sleep(100);
      d2Media = await readTutorChatIdbMedia(cdp, tabB.sessionId, pngD2Url);
    }
    assert.equal(d2Media.chatHasExact, true, 'D2: chat_threads missing pngD2 after aborts cleared');
    assert.equal(d2Media.overlayHasExact, true, 'D2: overlay_threads missing pngD2 after aborts cleared');

    const d2Allowed = await attemptFullBackupViaSettings(tabB.sessionId);
    assert.ok(d2Allowed.captured, 'D2: full backup should download after tx recovery');
    assertBackupContainsExactPng(d2Allowed.captured, pngD2, 'D2');

    // Part D3 (P1-R16-01): Restore exported full backup into a completely fresh browser context
    const exportedPath = path.join(userDataDir, 'r17-exported.scholaros-full.json');
    fs.writeFileSync(exportedPath, d2Allowed.captured, 'utf8');
    const { browserContextId } = await cdp.send('Target.createBrowserContext');
    try {
      const freshTab = await openTab(cdp, baseUrl, browserContextId);
      await cdp.send('Target.activateTarget', { targetId: freshTab.targetId });
      await waitForAppReady(cdp, freshTab.sessionId);

      const beforeRestore = await readTutorChatIdbMedia(cdp, freshTab.sessionId, pngD2Url);
      assert.equal(beforeRestore.chatHasExact, false, 'D3: fresh context must start empty');
      assert.equal(beforeRestore.overlayHasExact, false, 'D3: fresh context must start empty');

      await cdp.evalInTab(
        freshTab.sessionId,
        `(() => {
          const btn = document.querySelector('button[aria-label="Cài đặt"]');
          if (!btn) throw new Error('Settings button not found in fresh context');
          btn.click();
        })()`
      );
      const tabDl = Date.now() + 10000;
      let okTab = false;
      while (Date.now() < tabDl) {
        okTab = await cdp.evalInTab(
          freshTab.sessionId,
          `(() => {
            const tab = Array.from(document.querySelectorAll('button')).find((b) =>
              (b.textContent || '').includes('Dữ liệu & Đồng bộ')
            );
            if (!tab) return false;
            tab.click();
            return true;
          })()`
        );
        if (okTab) break;
        await sleep(80);
      }
      assert.equal(okTab, true, 'D3: Dữ liệu & Đồng bộ tab not found in fresh context');
      await sleep(150);

      await cdp.send('DOM.enable', {}, freshTab.sessionId);
      const fDoc = await cdp.send('DOM.getDocument', {}, freshTab.sessionId);
      const backupInput = await cdp.send(
        'DOM.querySelector',
        { nodeId: fDoc.root.nodeId, selector: 'input[type="file"][accept*=".scholaros.json"]' },
        freshTab.sessionId
      );
      assert.ok(backupInput.nodeId > 0, 'D3: backup file input not found in fresh context');
      await cdp.send(
        'DOM.setFileInputFiles',
        { nodeId: backupInput.nodeId, files: [exportedPath] },
        freshTab.sessionId
      );

      const confirmDl = Date.now() + 12000;
      let clickedConfirm = false;
      while (Date.now() < confirmDl) {
        clickedConfirm = await cdp.evalInTab(
          freshTab.sessionId,
          `(() => {
            const btn = Array.from(document.querySelectorAll('button')).find((b) =>
              (b.textContent || '').includes('Xác nhận khôi phục hồ sơ') && !b.disabled
            );
            if (!btn) return false;
            btn.click();
            return true;
          })()`
        );
        if (clickedConfirm) break;
        await sleep(100);
      }
      assert.equal(clickedConfirm, true, 'D3: Confirm restore button never became ready');

      const restoreDl = Date.now() + 12000;
      let restoredMedia = await readTutorChatIdbMedia(cdp, freshTab.sessionId, pngD2Url);
      while ((!restoredMedia.chatHasExact || !restoredMedia.overlayHasExact) && Date.now() < restoreDl) {
        await sleep(150);
        restoredMedia = await readTutorChatIdbMedia(cdp, freshTab.sessionId, pngD2Url);
      }
      assert.equal(restoredMedia.chatHasExact, true, 'D3: restored fresh context chat_threads missing pngD2');
      assert.equal(restoredMedia.overlayHasExact, true, 'D3: restored fresh context overlay_threads missing pngD2');

      const freshReload = cdp.waitForEvent('Page.loadEventFired', freshTab.sessionId, 20000);
      await cdp.send('Page.reload', { ignoreCache: false }, freshTab.sessionId);
      await freshReload;
      await waitForAppReady(cdp, freshTab.sessionId);
      await openTutorDrawer(cdp, freshTab.sessionId);
      const renderedDeadline = Date.now() + 5000;
      let renderedDims = null;
      while (Date.now() < renderedDeadline) {
        renderedDims = await cdp.evalInTab(
          freshTab.sessionId,
          `(() => {
            const img = Array.from(document.querySelectorAll('img')).find((el) => el.src === ${JSON.stringify(pngD2Url)});
            return img && img.naturalWidth > 0 ? { w: img.naturalWidth, h: img.naturalHeight } : null;
          })()`
        );
        if (renderedDims) break;
        await sleep(100);
      }
      assert.deepEqual(renderedDims, { w: 512, h: 512 }, 'D3: restored 512x512 PNG did not render after reload in fresh context');
    } finally {
      try {
        await cdp.send('Target.disposeBrowserContext', { browserContextId });
      } catch {
        // ignore dispose error
      }
    }

    // Part D4 (P1-R17-01): Cross-tab full backup barrier (boot lock, tx aborts, crashed writer tab)
    const tabExport = await openTab(cdp, baseUrl);
    await waitForAppReady(cdp, tabExport.sessionId);
    await cdp.send('Target.activateTarget', { targetId: tabB.targetId });
    await cdp.evalInTab(
      tabB.sessionId,
      `(() => {
        const closeSettings = document.querySelector('button[aria-label="Đóng cài đặt"]');
        if (closeSettings) closeSettings.click();
      })()`
    );
    await sleep(120);

    // D4a: Cross-tab boot recovery lock
    const pngD4a = generateValidPng512(41);
    const pngD4aUrl = `data:image/png;base64,${pngD4a.toString('base64')}`;
    const pngD4aPath = path.join(userDataDir, 'r18-d4a-512.png');
    fs.writeFileSync(pngD4aPath, pngD4a);

    await holdExclusiveLockInTab(cdp, tabC.sessionId);
    await attachAndSendPngInTutor(tabB.sessionId, pngD4aPath, 'R18 D4a cross-tab lock');
    await sleep(200);
    await cdp.send('Target.activateTarget', { targetId: tabExport.targetId });
    const d4aBlocked = await attemptFullBackupViaSettings(tabExport.sessionId);
    assert.equal(d4aBlocked.createCalls, 0, 'D4a: separate open tab MUST block full export while Tab B media is locked pending');
    assert.match(d4aBlocked.text, /chưa lưu hoàn tất/i, 'D4a: expected Vietnamese pending-media message in other tab');

    await releaseExclusiveLockInTab(cdp, tabC.sessionId);
    let d4aMedia = await readTutorChatIdbMedia(cdp, tabExport.sessionId, pngD4aUrl);
    const d4aDeadline = Date.now() + 4000;
    while ((!d4aMedia.chatHasExact || !d4aMedia.overlayHasExact) && Date.now() < d4aDeadline) {
      await sleep(100);
      d4aMedia = await readTutorChatIdbMedia(cdp, tabExport.sessionId, pngD4aUrl);
    }
    assert.equal(d4aMedia.chatHasExact, true, 'D4a: chat_threads missing pngD4a after lock release');
    assert.equal(d4aMedia.overlayHasExact, true, 'D4a: overlay_threads missing pngD4a after lock release');

    const d4aAllowed = await attemptFullBackupViaSettings(tabExport.sessionId);
    assert.ok(d4aAllowed.captured, 'D4a: other tab should export full backup after persistence completes');
    assertBackupContainsExactPng(d4aAllowed.captured, pngD4a, 'D4a');

    // D4b: Cross-tab transient tx aborts
    const pngD4b = generateValidPng512(53);
    const pngD4bUrl = `data:image/png;base64,${pngD4b.toString('base64')}`;
    const pngD4bPath = path.join(userDataDir, 'r18-d4b-512.png');
    fs.writeFileSync(pngD4bPath, pngD4b);

    await cdp.send('Target.activateTarget', { targetId: tabB.targetId });
    await cdp.evalInTab(tabB.sessionId, `window.__r17AbortMediaPuts = true;`);
    await attachAndSendPngInTutor(tabB.sessionId, pngD4bPath, 'R18 D4b cross-tab abort');
    await sleep(220);

    await cdp.send('Target.activateTarget', { targetId: tabExport.targetId });
    const d4bBlocked = await attemptFullBackupViaSettings(tabExport.sessionId);
    assert.equal(d4bBlocked.createCalls, 0, 'D4b: separate open tab MUST block full export while Tab B hits tx aborts');
    assert.match(d4bBlocked.text, /chưa lưu hoàn tất/i, 'D4b: expected Vietnamese pending-media message in other tab');

    await cdp.evalInTab(tabB.sessionId, `window.__r17AbortMediaPuts = false;`);
    let d4bMedia = await readTutorChatIdbMedia(cdp, tabExport.sessionId, pngD4bUrl);
    const d4bDeadline = Date.now() + 4000;
    while ((!d4bMedia.chatHasExact || !d4bMedia.overlayHasExact) && Date.now() < d4bDeadline) {
      await sleep(100);
      d4bMedia = await readTutorChatIdbMedia(cdp, tabExport.sessionId, pngD4bUrl);
    }
    assert.equal(d4bMedia.chatHasExact, true, 'D4b: chat_threads missing pngD4b after abort recovery');
    assert.equal(d4bMedia.overlayHasExact, true, 'D4b: overlay_threads missing pngD4b after abort recovery');

    const d4bAllowed = await attemptFullBackupViaSettings(tabExport.sessionId);
    assert.ok(d4bAllowed.captured, 'D4b: other tab should export full backup after tx recovery');
    assertBackupContainsExactPng(d4bAllowed.captured, pngD4b, 'D4b');

    // D4c: Crashed writer tab leaves unresolved marker -> MUST stay fail-closed (never authorize incomplete export!)
    const tabCrash = await openTab(cdp, baseUrl);
    await waitForAppReady(cdp, tabCrash.sessionId);
    const pngD4c = generateValidPng512(67);
    const pngD4cPath = path.join(userDataDir, 'r18-d4c-512.png');
    fs.writeFileSync(pngD4cPath, pngD4c);
    await cdp.evalInTab(
      tabCrash.sessionId,
      `(() => {
        window.__r18AbortCrashTab = true;
        const origPut = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function () {
          if (window.__r18AbortCrashTab && (this.name === 'chat_threads' || this.name === 'overlay_threads')) {
            const req = origPut.apply(this, arguments);
            try { this.transaction.abort(); } catch {}
            return req;
          }
          return origPut.apply(this, arguments);
        };
      })()`
    );
    await attachAndSendPngInTutor(tabCrash.sessionId, pngD4cPath, 'R18 D4c crashed writer');
    await sleep(220);
    await cdp.send('Target.closeTarget', { targetId: tabCrash.targetId });
    await sleep(450);

    await cdp.send('Target.activateTarget', { targetId: tabExport.targetId });
    const d4cBlocked = await attemptFullBackupViaSettings(tabExport.sessionId);
    assert.equal(d4cBlocked.createCalls, 0, 'D4c: crashed writer marker MUST block incomplete full export');
    assert.match(d4cBlocked.text, /đóng đột ngột|chưa kịp lưu hoàn tất/i, 'D4c: expected crashed-writer Vietnamese error message');

    // Part E (P1-R17-02): Early edit during startup IndexedDB hydration survives hydration & reload
    const { browserContextId: eCtxId } = await cdp.send('Target.createBrowserContext');
    try {
      const tabE1 = await openTab(cdp, baseUrl, eCtxId);
      await waitForAppReady(cdp, tabE1.sessionId);
      await openScratchpad(cdp, tabE1.sessionId);
      await setScratchpadValueViaReact(cdp, tabE1.sessionId, 'ORIGINAL');
      const eBase = await waitForDurableScratchpad(cdp, tabE1.sessionId, 'ORIGINAL', 3000);
      assert.deepEqual(eBase, { ui: 'ORIGINAL', ls: 'ORIGINAL', idb: 'ORIGINAL' });

      // Hold a REAL readwrite transaction open on ScholarOSDB/snapshots so Tab E2's initial IDB hydration stalls
      await cdp.evalInTab(
        tabE1.sessionId,
        `new Promise((resolve, reject) => {
          window.__eReleaseTx = false;
          const openReq = indexedDB.open('ScholarOSDB', 1);
          openReq.onerror = () => reject(new Error('Tab E1 failed to open ScholarOSDB'));
          openReq.onsuccess = () => {
            const db = openReq.result;
            const tx = db.transaction('snapshots', 'readwrite');
            const store = tx.objectStore('snapshots');
            const pump = () => {
              if (window.__eReleaseTx) return;
              const req = store.get('primary');
              req.onsuccess = pump;
            };
            pump();
            resolve(true);
          };
        })`
      );

      // Open Tab E2 while Tab E1 holds the readwrite tx -> enter EARLY EDIT before hydration completes!
      const tabE2 = await openTab(cdp, baseUrl, eCtxId);
      await cdp.send('Target.activateTarget', { targetId: tabE2.targetId });
      await openScratchpad(cdp, tabE2.sessionId);

      const preHydrationState = await cdp.evalInTab(
        tabE2.sessionId,
        `document.querySelector('[data-profile-hydrated]')?.getAttribute('data-profile-hydrated')`
      );
      assert.equal(preHydrationState, 'false', 'E: expected Tab E2 hydration to still be blocked by competing IDB tx');

      await setScratchpadValueViaReact(cdp, tabE2.sessionId, 'EARLY EDIT');
      await sleep(150);

      // Release Tab E1's readwrite transaction -> Tab E2 finishes hydration and MUST persist EARLY EDIT!
      await cdp.evalInTab(tabE1.sessionId, `window.__eReleaseTx = true;`);
      await waitForAppReady(cdp, tabE2.sessionId, 10000);
      const eAfterHydration = await waitForDurableScratchpad(cdp, tabE2.sessionId, 'EARLY EDIT', 4000);
      assert.deepEqual(
        eAfterHydration,
        { ui: 'EARLY EDIT', ls: 'EARLY EDIT', idb: 'EARLY EDIT' },
        `E: EARLY EDIT was lost after hydration finished: ${JSON.stringify(eAfterHydration)}`
      );

      await reloadAndOpenScratchpad(cdp, tabE2.sessionId);
      const eAfterReload = await readDurableScratchpads(cdp, tabE2.sessionId);
      assert.deepEqual(
        eAfterReload,
        { ui: 'EARLY EDIT', ls: 'EARLY EDIT', idb: 'EARLY EDIT' },
        `E: EARLY EDIT did not survive reload: ${JSON.stringify(eAfterReload)}`
      );
    } finally {
      try {
        await cdp.send('Target.disposeBrowserContext', { browserContextId: eCtxId });
      } catch {
        // ignore dispose error
      }
    }

    // Part F (P1-R18-01): Real localStorage quota exhaustion cross-tab protection (F1 boot lock, F2 tx aborts, F3 crashed writer)
    async function fillLocalStorageToRealQuota(sessionId) {
      const result = await cdp.evalInTab(
        sessionId,
        `(() => {
          const sizes = [256 * 1024, 32 * 1024, 4096, 512, 64, 8, 1];
          let idx = 0;
          let hitQuota = false;
          for (const sz of sizes) {
            const chunk = 'q'.repeat(sz);
            while (true) {
              const key = '__r19_quota_fill_' + idx;
              try {
                window.localStorage.setItem(key, chunk);
                idx += 1;
              } catch (err) {
                hitQuota = true;
                break;
              }
            }
          }
          let overflowErrName = '';
          try {
            window.localStorage.setItem('__r19_overflow_check', 'x'.repeat(256));
          } catch (err) {
            overflowErrName = (err && err.name) ? String(err.name) : String(err);
          }
          return { fillKeys: idx, hitQuota, overflowErrName };
        })()`
      );
      assert.equal(result.hitQuota, true, `F: expected real localStorage QuotaExceededError, got ${JSON.stringify(result)}`);
      assert.match(result.overflowErrName, /QuotaExceededError/i, `F: expected QuotaExceededError on overflow write, got ${JSON.stringify(result)}`);
      return result;
    }

    async function freeLocalStorageQuotaFiller(sessionId) {
      await cdp.evalInTab(
        sessionId,
        `(() => {
          const keys = [];
          for (let i = 0; i < window.localStorage.length; i++) {
            const k = window.localStorage.key(i);
            if (k && (k.startsWith('__r19_quota_fill_') || k === '__r19_overflow_check')) {
              keys.push(k);
            }
          }
          for (const k of keys) {
            window.localStorage.removeItem(k);
          }
        })()`
      );
    }

    async function readMediaSyncPendingCount(sessionId) {
      return cdp.evalInTab(
        sessionId,
        `(() => {
          const raw = window.localStorage.getItem('scholaros_media_sync_state_v1');
          if (!raw) return 0;
          const parsed = JSON.parse(raw);
          return parsed && parsed.pending ? Object.keys(parsed.pending).length : 0;
        })()`
      );
    }

    async function assertBackupRestoresInFreshContext(backupText, expectedBuf, expectedDataUrl, label) {
      const parsed = JSON.parse(backupText);
      assert.equal(parsed.backupMode, 'full', `${label}: backupMode must be full`);
      const manifest = Array.isArray(parsed.mediaManifest) ? parsed.mediaManifest : [];
      const omitted = manifest.filter((m) => m && m.omitted === true).length;
      assert.equal(omitted, 0, `${label}: expected 0 omitted media, got ${omitted}`);
      const payloads = parsed.mediaPayloads ? Object.values(parsed.mediaPayloads) : [];
      assert.ok(payloads.length >= 1, `${label}: expected >= 1 mediaPayloads, got ${payloads.length}`);
      const hasMatch = payloads.some((entry) => {
        if (!entry || typeof entry.dataUrl !== 'string') return false;
        const comma = entry.dataUrl.indexOf(',');
        if (comma === -1) return false;
        return Buffer.compare(Buffer.from(entry.dataUrl.slice(comma + 1), 'base64'), expectedBuf) === 0;
      });
      assert.equal(hasMatch, true, `${label}: mediaPayloads missing byte-for-byte matching PNG`);

      const restorePath = path.join(userDataDir, `r19-${label.toLowerCase()}.scholaros-full.json`);
      fs.writeFileSync(restorePath, backupText, 'utf8');
      const { browserContextId: restoreCtxId } = await cdp.send('Target.createBrowserContext');
      try {
        const freshTab = await openTab(cdp, baseUrl, restoreCtxId);
        await cdp.send('Target.activateTarget', { targetId: freshTab.targetId });
        await waitForAppReady(cdp, freshTab.sessionId);

        await cdp.evalInTab(
          freshTab.sessionId,
          `(() => {
            const btn = document.querySelector('button[aria-label="Cài đặt"]');
            if (!btn) throw new Error('Settings button not found in restore context');
            btn.click();
          })()`
        );
        const tabDl = Date.now() + 10000;
        let okTab = false;
        while (Date.now() < tabDl) {
          okTab = await cdp.evalInTab(
            freshTab.sessionId,
            `(() => {
              const tab = Array.from(document.querySelectorAll('button')).find((b) =>
                (b.textContent || '').includes('Dữ liệu & Đồng bộ')
              );
              if (!tab) return false;
              tab.click();
              return true;
            })()`
          );
          if (okTab) break;
          await sleep(80);
        }
        assert.equal(okTab, true, `${label}: Dữ liệu & Đồng bộ tab not found in restore context`);
        await sleep(150);

        await cdp.send('DOM.enable', {}, freshTab.sessionId);
        const fDoc = await cdp.send('DOM.getDocument', {}, freshTab.sessionId);
        const backupInput = await cdp.send(
          'DOM.querySelector',
          { nodeId: fDoc.root.nodeId, selector: 'input[type="file"][accept*=".scholaros.json"]' },
          freshTab.sessionId
        );
        assert.ok(backupInput.nodeId > 0, `${label}: backup file input not found`);
        await cdp.send(
          'DOM.setFileInputFiles',
          { nodeId: backupInput.nodeId, files: [restorePath] },
          freshTab.sessionId
        );

        const confirmDl = Date.now() + 12000;
        let clickedConfirm = false;
        while (Date.now() < confirmDl) {
          clickedConfirm = await cdp.evalInTab(
            freshTab.sessionId,
            `(() => {
              const btn = Array.from(document.querySelectorAll('button')).find((b) =>
                (b.textContent || '').includes('Xác nhận khôi phục hồ sơ') && !b.disabled
              );
              if (!btn) return false;
              btn.click();
              return true;
            })()`
          );
          if (clickedConfirm) break;
          await sleep(100);
        }
        assert.equal(clickedConfirm, true, `${label}: Confirm restore button never became ready`);

        const mediaDl = Date.now() + 12000;
        let restoredMedia = await readTutorChatIdbMedia(cdp, freshTab.sessionId, expectedDataUrl);
        while ((!restoredMedia.chatHasExact || !restoredMedia.overlayHasExact) && Date.now() < mediaDl) {
          await sleep(150);
          restoredMedia = await readTutorChatIdbMedia(cdp, freshTab.sessionId, expectedDataUrl);
        }
        assert.equal(restoredMedia.chatHasExact, true, `${label}: restored chat_threads missing PNG`);
        assert.equal(restoredMedia.overlayHasExact, true, `${label}: restored overlay_threads missing PNG`);

        const freshReload = cdp.waitForEvent('Page.loadEventFired', freshTab.sessionId, 20000);
        await cdp.send('Page.reload', { ignoreCache: false }, freshTab.sessionId);
        await freshReload;
        await waitForAppReady(cdp, freshTab.sessionId);
        await openTutorDrawer(cdp, freshTab.sessionId);
        const renderDl = Date.now() + 5000;
        let dims = null;
        while (Date.now() < renderDl) {
          dims = await cdp.evalInTab(
            freshTab.sessionId,
            `(() => {
              const img = Array.from(document.querySelectorAll('img')).find((el) => el.src === ${JSON.stringify(expectedDataUrl)});
              return img && img.naturalWidth > 0 ? { w: img.naturalWidth, h: img.naturalHeight } : null;
            })()`
          );
          if (dims) break;
          await sleep(100);
        }
        assert.deepEqual(dims, { w: 512, h: 512 }, `${label}: restored 512x512 PNG did not render after reload`);
      } finally {
        try {
          await cdp.send('Target.disposeBrowserContext', { browserContextId: restoreCtxId });
        } catch {
          // ignore dispose error
        }
      }
    }

    const { browserContextId: fCtxId } = await cdp.send('Target.createBrowserContext');
    try {
      const tabFA = await openTab(cdp, baseUrl, fCtxId);
      const tabFB = await openTab(cdp, baseUrl, fCtxId);
      const tabFC = await openTab(cdp, baseUrl, fCtxId);
      await waitForAppReady(cdp, tabFA.sessionId);
      await waitForAppReady(cdp, tabFB.sessionId);
      await waitForAppReady(cdp, tabFC.sessionId);

      // Ensure baseline LS media sync state is settled and empty before exhausting quota
      await cdp.evalInTab(
        tabFA.sessionId,
        `(() => {
          window.localStorage.setItem(
            'scholaros_media_sync_state_v1',
            JSON.stringify({ generationKey: 'G1:1', committedRevision: 1, pending: {} })
          );
        })()`
      );

      // F1: Real localStorage quota exhaustion + exclusive boot recovery lock
      const pngF1 = generateValidPng512(73);
      const pngF1Url = `data:image/png;base64,${pngF1.toString('base64')}`;
      const pngF1Path = path.join(userDataDir, 'r19-f1-512.png');
      fs.writeFileSync(pngF1Path, pngF1);

      await cdp.send('Target.activateTarget', { targetId: tabFA.targetId });
      await holdExclusiveLockInTab(cdp, tabFC.sessionId);
      await fillLocalStorageToRealQuota(tabFA.sessionId);
      await attachAndSendPngInTutor(tabFA.sessionId, pngF1Path, 'R19 F1 quota lock');
      await sleep(250);

      const f1LsPending = await readMediaSyncPendingCount(tabFA.sessionId);
      assert.equal(f1LsPending, 0, 'F1: expected QuotaExceededError to prevent LS pending marker publication');

      const f1BlockedA = await attemptFullBackupViaSettings(tabFA.sessionId);
      assert.equal(f1BlockedA.createCalls, 0, 'F1: Tab F_A must block incomplete export under quota + boot lock');
      assert.match(f1BlockedA.text, /chưa lưu hoàn tất/i, 'F1: expected pending-media Vietnamese error in Tab F_A');

      await cdp.send('Target.activateTarget', { targetId: tabFB.targetId });
      const f1BlockedB = await attemptFullBackupViaSettings(tabFB.sessionId);
      assert.equal(f1BlockedB.createCalls, 0, 'F1: Tab F_B must block incomplete export under quota + boot lock');
      assert.match(f1BlockedB.text, /chưa lưu hoàn tất/i, 'F1: expected pending-media Vietnamese error in Tab F_B');

      await freeLocalStorageQuotaFiller(tabFB.sessionId);
      await releaseExclusiveLockInTab(cdp, tabFC.sessionId);
      let f1Media = await readTutorChatIdbMedia(cdp, tabFB.sessionId, pngF1Url);
      const f1Deadline = Date.now() + 4500;
      while ((!f1Media.chatHasExact || !f1Media.overlayHasExact) && Date.now() < f1Deadline) {
        await sleep(100);
        f1Media = await readTutorChatIdbMedia(cdp, tabFB.sessionId, pngF1Url);
      }
      assert.equal(f1Media.chatHasExact, true, 'F1: chat_threads missing pngF1 after recovery');
      assert.equal(f1Media.overlayHasExact, true, 'F1: overlay_threads missing pngF1 after recovery');

      const f1Allowed = await attemptFullBackupViaSettings(tabFB.sessionId);
      assert.ok(f1Allowed.captured, 'F1: Tab F_B should export full backup after recovery');
      await assertBackupRestoresInFreshContext(f1Allowed.captured, pngF1, pngF1Url, 'F1');

      // F2: Real localStorage quota exhaustion + transient IDB transaction aborts
      const pngF2 = generateValidPng512(89);
      const pngF2Url = `data:image/png;base64,${pngF2.toString('base64')}`;
      const pngF2Path = path.join(userDataDir, 'r19-f2-512.png');
      fs.writeFileSync(pngF2Path, pngF2);

      await cdp.send('Target.activateTarget', { targetId: tabFA.targetId });
      await cdp.evalInTab(
        tabFA.sessionId,
        `(() => {
          const closeSettings = document.querySelector('button[aria-label="Đóng cài đặt"]');
          if (closeSettings) closeSettings.click();
          window.__r19AbortMediaPuts = true;
          if (!window.__r19PatchedPut) {
            window.__r19PatchedPut = true;
            const origPut = IDBObjectStore.prototype.put;
            IDBObjectStore.prototype.put = function () {
              if (window.__r19AbortMediaPuts && (this.name === 'chat_threads' || this.name === 'overlay_threads')) {
                const req = origPut.apply(this, arguments);
                try { this.transaction.abort(); } catch {}
                return req;
              }
              return origPut.apply(this, arguments);
            };
          }
        })()`
      );
      await fillLocalStorageToRealQuota(tabFA.sessionId);
      await attachAndSendPngInTutor(tabFA.sessionId, pngF2Path, 'R19 F2 quota abort');
      await sleep(250);

      const f2LsPending = await readMediaSyncPendingCount(tabFA.sessionId);
      assert.equal(f2LsPending, 0, 'F2: expected QuotaExceededError to prevent LS pending marker publication');

      const f2BlockedA = await attemptFullBackupViaSettings(tabFA.sessionId);
      assert.equal(f2BlockedA.createCalls, 0, 'F2: Tab F_A must block incomplete export under quota + tx aborts');
      assert.match(f2BlockedA.text, /chưa lưu hoàn tất/i, 'F2: expected pending-media error in Tab F_A');

      await cdp.send('Target.activateTarget', { targetId: tabFB.targetId });
      const f2BlockedB = await attemptFullBackupViaSettings(tabFB.sessionId);
      assert.equal(f2BlockedB.createCalls, 0, 'F2: Tab F_B must block incomplete export under quota + tx aborts');
      assert.match(f2BlockedB.text, /chưa lưu hoàn tất/i, 'F2: expected pending-media error in Tab F_B');

      await cdp.evalInTab(tabFA.sessionId, `window.__r19AbortMediaPuts = false;`);
      await freeLocalStorageQuotaFiller(tabFB.sessionId);
      let f2Media = await readTutorChatIdbMedia(cdp, tabFB.sessionId, pngF2Url);
      const f2Deadline = Date.now() + 4500;
      while ((!f2Media.chatHasExact || !f2Media.overlayHasExact) && Date.now() < f2Deadline) {
        await sleep(100);
        f2Media = await readTutorChatIdbMedia(cdp, tabFB.sessionId, pngF2Url);
      }
      assert.equal(f2Media.chatHasExact, true, 'F2: chat_threads missing pngF2 after recovery');
      assert.equal(f2Media.overlayHasExact, true, 'F2: overlay_threads missing pngF2 after recovery');

      const f2Allowed = await attemptFullBackupViaSettings(tabFB.sessionId);
      assert.ok(f2Allowed.captured, 'F2: Tab F_B should export full backup after tx recovery');
      await assertBackupRestoresInFreshContext(f2Allowed.captured, pngF2, pngF2Url, 'F2');

      // F3: Real localStorage quota exhaustion + crashed writer tab (Repro B: new tab while quota full; Repro A: direct reload after free without intermediate export)
      const tabFCrash = await openTab(cdp, baseUrl, fCtxId);
      await waitForAppReady(cdp, tabFCrash.sessionId);
      const pngF3 = generateValidPng512(97);
      const pngF3Path = path.join(userDataDir, 'r19-f3-512.png');
      fs.writeFileSync(pngF3Path, pngF3);

      await cdp.evalInTab(
        tabFCrash.sessionId,
        `(() => {
          window.__r19AbortCrash = true;
          const origPut = IDBObjectStore.prototype.put;
          IDBObjectStore.prototype.put = function () {
            if (window.__r19AbortCrash && (this.name === 'chat_threads' || this.name === 'overlay_threads')) {
              const req = origPut.apply(this, arguments);
              try { this.transaction.abort(); } catch {}
              return req;
            }
            return origPut.apply(this, arguments);
          };
        })()`
      );
      await fillLocalStorageToRealQuota(tabFCrash.sessionId);
      await attachAndSendPngInTutor(tabFCrash.sessionId, pngF3Path, 'R19 F3 quota crash');
      await sleep(250);

      const f3LsPendingBeforeCrash = await readMediaSyncPendingCount(tabFCrash.sessionId);
      assert.equal(f3LsPendingBeforeCrash, 0, 'F3: expected QuotaExceededError to prevent LS marker before crash');

      await cdp.send('Target.closeTarget', { targetId: tabFCrash.targetId });
      await sleep(450);

      await cdp.send('Target.activateTarget', { targetId: tabFB.targetId });
      const f3BlockedUnderQuota = await attemptFullBackupViaSettings(tabFB.sessionId);
      assert.equal(f3BlockedUnderQuota.createCalls, 0, 'F3: crashed writer under quota MUST block full export in existing observer');
      assert.match(f3BlockedUnderQuota.text, /đóng đột ngột|chưa kịp lưu hoàn tất/i, 'F3: expected crashed-writer Vietnamese error under quota');

      // F3a (P1-R19-01 Repro B): Newly opened tab while localStorage quota REMAINS 100% full MUST still reject!
      const tabFNewUnderQuota = await openTab(cdp, baseUrl, fCtxId);
      await cdp.send('Target.activateTarget', { targetId: tabFNewUnderQuota.targetId });
      await waitForAppReady(cdp, tabFNewUnderQuota.sessionId);
      const f3aNewTabBlocked = await attemptFullBackupViaSettings(tabFNewUnderQuota.sessionId);
      assert.equal(f3aNewTabBlocked.createCalls, 0, 'F3a: newly opened tab while quota full MUST block incomplete full export');
      assert.match(f3aNewTabBlocked.text, /đóng đột ngột|chưa kịp lưu hoàn tất/i, 'F3a: expected crashed-writer error in newly opened tab');
      await cdp.send('Target.closeTarget', { targetId: tabFNewUnderQuota.targetId });

      // F3b (P1-R19-01 Repro A): Free quota, wait, and DIRECTLY reload Tab F_B WITHOUT any intermediate export!
      await cdp.send('Target.activateTarget', { targetId: tabFB.targetId });
      await freeLocalStorageQuotaFiller(tabFB.sessionId);
      await sleep(300);
      const fbReload = cdp.waitForEvent('Page.loadEventFired', tabFB.sessionId, 20000);
      await cdp.send('Page.reload', { ignoreCache: false }, tabFB.sessionId);
      await fbReload;
      await waitForAppReady(cdp, tabFB.sessionId);
      const f3bBlockedAfterDirectReload = await attemptFullBackupViaSettings(tabFB.sessionId);
      assert.equal(f3bBlockedAfterDirectReload.createCalls, 0, 'F3b: direct observer reload after quota freed MUST stay fail-closed without intermediate export');
      assert.match(f3bBlockedAfterDirectReload.text, /đóng đột ngột|chưa kịp lưu hoàn tất/i, 'F3b: expected crashed-writer error after direct reload');

      // F4 (P2-R19-01): Malformed hasMedia (missing / null) MUST fail closed via coordination_unavailable
      const { browserContextId: fP2CtxId } = await cdp.send('Target.createBrowserContext');
      try {
        const tabFP2 = await openTab(cdp, baseUrl, fP2CtxId);
        await cdp.send('Target.activateTarget', { targetId: tabFP2.targetId });
        await waitForAppReady(cdp, tabFP2.sessionId);

        const baseEntry = {
          tabId: 'tab_malformed_p2',
          scope: 'chat',
          generationKey: 'G1:1',
          seq: 1,
          startedAt: Date.now() - 10_000,
          heartbeatAt: Date.now() - 10_000,
        };
        for (const variant of [
          { ...baseEntry },
          { ...baseEntry, hasMedia: null },
        ]) {
          await cdp.evalInTab(
            tabFP2.sessionId,
            `window.localStorage.setItem('scholaros_media_sync_state_v1', ${JSON.stringify(
              JSON.stringify({
                generationKey: 'G1:1',
                committedRevision: 1,
                pending: { 'tab_malformed_p2:chat': variant },
              })
            )});`
          );
          const f4Blocked = await attemptFullBackupViaSettings(tabFP2.sessionId);
          assert.equal(f4Blocked.createCalls, 0, 'F4: malformed hasMedia MUST block incomplete export');
          assert.match(f4Blocked.text, /Không thể xác minh trạng thái đồng bộ/i, 'F4: expected coordination_unavailable Vietnamese error');
        }
      } finally {
        try {
          await cdp.send('Target.disposeBrowserContext', { browserContextId: fP2CtxId });
        } catch {
          // ignore dispose error
        }
      }
    } finally {
      try {
        await cdp.send('Target.disposeBrowserContext', { browserContextId: fCtxId });
      } catch {
        // ignore dispose error
      }
    }

    // Part G (P1-R20-01 & P1-R20-02): Cache Storage WAL solo crash, delayed observer resurrection, and cleanup abort retry
    async function readDurableMediaSyncPendingCounts(sessionId) {
      return cdp.evalInTab(
        sessionId,
        `(async () => {
          let idbPending = 0;
          try {
            const db = await new Promise((resolve, reject) => {
              const req = indexedDB.open('scholaros_media_sync_db');
              req.onsuccess = () => resolve(req.result);
              req.onerror = () => reject(req.error);
            });
            const tx = db.transaction('pending_markers', 'readonly');
            idbPending = await new Promise((resolve, reject) => {
              const req = tx.objectStore('pending_markers').getAll();
              req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result.length : 0);
              req.onerror = () => reject(req.error);
            });
            db.close();
          } catch {
            idbPending = -1;
          }
          let cachePending = 0;
          try {
            if (window.caches && typeof window.caches.open === 'function') {
              const cache = await window.caches.open('scholaros-media-sync-wal-v1');
              const keys = await cache.keys();
              cachePending = keys.filter((k) => new URL(k.url).pathname.includes('/pending/')).length;
            }
          } catch {
            cachePending = -1;
          }
          return { idbPending, cachePending };
        })()`
      );
    }

    async function assertFullBackupContainsExactBuffer(backupText, expectedBuf, label) {
      const parsed = JSON.parse(backupText);
      assert.equal(parsed.backupMode, 'full', `${label}: backupMode must be full`);
      const manifest = Array.isArray(parsed.mediaManifest) ? parsed.mediaManifest : [];
      const omitted = manifest.filter((m) => m && m.omitted === true).length;
      assert.equal(omitted, 0, `${label}: expected 0 omitted media, got ${omitted}`);
      const payloads = parsed.mediaPayloads ? Object.values(parsed.mediaPayloads) : [];
      assert.ok(payloads.length >= 1, `${label}: expected >= 1 mediaPayloads`);
      const matched = payloads.some((entry) => {
        if (!entry || typeof entry.dataUrl !== 'string') return false;
        const comma = entry.dataUrl.indexOf(',');
        if (comma === -1) return false;
        return Buffer.compare(Buffer.from(entry.dataUrl.slice(comma + 1), 'base64'), expectedBuf) === 0;
      });
      assert.equal(matched, true, `${label}: full backup missing byte-for-byte PNG`);
    }

    // G1a (P1-R20-01): Solo writer crash while competing readwrite tx holds pending_markers + real localStorage quota full
    const { browserContextId: g1CtxId } = await cdp.send('Target.createBrowserContext');
    try {
      const tabG1 = await openTab(cdp, baseUrl, g1CtxId);
      await cdp.send('Target.activateTarget', { targetId: tabG1.targetId });
      await waitForAppReady(cdp, tabG1.sessionId);

      // Verify exactly 1 tab in g1CtxId and warm competing readwrite tx on pending_markers
      await cdp.evalInTab(
        tabG1.sessionId,
        `new Promise((resolve, reject) => {
          window.__g1ReleaseMarkerTx = false;
          window.__g1AbortMedia = true;
          const origPut = IDBObjectStore.prototype.put;
          IDBObjectStore.prototype.put = function () {
            if (window.__g1AbortMedia && (this.name === 'chat_threads' || this.name === 'overlay_threads')) {
              const req = origPut.apply(this, arguments);
              try { this.transaction.abort(); } catch {}
              return req;
            }
            return origPut.apply(this, arguments);
          };
          const req = indexedDB.open('scholaros_media_sync_db');
          req.onerror = () => reject(new Error('G1 failed to open media sync db'));
          req.onsuccess = () => {
            const db = req.result;
            const tx = db.transaction('pending_markers', 'readwrite');
            const store = tx.objectStore('pending_markers');
            const pump = () => {
              if (window.__g1ReleaseMarkerTx) return;
              const r = store.get('__g1_hold');
              r.onsuccess = pump;
            };
            pump();
            resolve(true);
          };
        })`
      );
      await fillLocalStorageToRealQuota(tabG1.sessionId);
      const pngG1 = generateValidPng512(101);
      const pngG1Path = path.join(userDataDir, 'r21-g1-512.png');
      fs.writeFileSync(pngG1Path, pngG1);
      await attachAndSendPngInTutor(tabG1.sessionId, pngG1Path, 'R21 G1 solo stalled marker');
      await sleep(300); // competing pending_markers tx is STILL active

      const g1LsPending = await readMediaSyncPendingCount(tabG1.sessionId);
      assert.equal(g1LsPending, 0, 'G1a: localStorage quota must block LS pending marker');

      await cdp.send('Target.closeTarget', { targetId: tabG1.targetId });
      await sleep(450);

      const tabG1Reopen = await openTab(cdp, baseUrl, g1CtxId);
      await cdp.send('Target.activateTarget', { targetId: tabG1Reopen.targetId });
      await waitForAppReady(cdp, tabG1Reopen.sessionId);
      const g1Blocked = await attemptFullBackupViaSettings(tabG1Reopen.sessionId);
      assert.equal(g1Blocked.createCalls, 0, 'G1a: solo writer crash with stalled pending_markers tx MUST block incomplete full export via Cache Storage WAL');
      assert.match(g1Blocked.text, /đóng đột ngột|chưa kịp lưu hoàn tất/i, 'G1a: expected crashed-writer Vietnamese error');
    } finally {
      try {
        await cdp.send('Target.disposeBrowserContext', { browserContextId: g1CtxId });
      } catch {
        // ignore dispose error
      }
    }

    // G1b (P1-R20-01 control): Release competing pending_markers tx before closing solo writer
    const { browserContextId: g1CtrlCtxId } = await cdp.send('Target.createBrowserContext');
    try {
      const tabG1Ctrl = await openTab(cdp, baseUrl, g1CtrlCtxId);
      await cdp.send('Target.activateTarget', { targetId: tabG1Ctrl.targetId });
      await waitForAppReady(cdp, tabG1Ctrl.sessionId);
      await cdp.evalInTab(
        tabG1Ctrl.sessionId,
        `new Promise((resolve, reject) => {
          window.__g1CtrlRelease = false;
          window.__g1CtrlAbort = true;
          const origPut = IDBObjectStore.prototype.put;
          IDBObjectStore.prototype.put = function () {
            if (window.__g1CtrlAbort && (this.name === 'chat_threads' || this.name === 'overlay_threads')) {
              const req = origPut.apply(this, arguments);
              try { this.transaction.abort(); } catch {}
              return req;
            }
            return origPut.apply(this, arguments);
          };
          const req = indexedDB.open('scholaros_media_sync_db');
          req.onerror = () => reject(new Error('G1b open failed'));
          req.onsuccess = () => {
            const tx = req.result.transaction('pending_markers', 'readwrite');
            const store = tx.objectStore('pending_markers');
            const pump = () => {
              if (window.__g1CtrlRelease) return;
              const r = store.get('__g1_hold');
              r.onsuccess = pump;
            };
            pump();
            resolve(true);
          };
        })`
      );
      await fillLocalStorageToRealQuota(tabG1Ctrl.sessionId);
      const pngG1CtrlPath = path.join(userDataDir, 'r21-g1-ctrl-512.png');
      fs.writeFileSync(pngG1CtrlPath, generateValidPng512(102));
      await attachAndSendPngInTutor(tabG1Ctrl.sessionId, pngG1CtrlPath, 'R21 G1b control');
      await sleep(250);
      await cdp.evalInTab(tabG1Ctrl.sessionId, `window.__g1CtrlRelease = true;`);
      await sleep(300);
      await cdp.send('Target.closeTarget', { targetId: tabG1Ctrl.targetId });
      await sleep(450);

      const tabG1CtrlReopen = await openTab(cdp, baseUrl, g1CtrlCtxId);
      await cdp.send('Target.activateTarget', { targetId: tabG1CtrlReopen.targetId });
      await waitForAppReady(cdp, tabG1CtrlReopen.sessionId);
      const g1CtrlBlocked = await attemptFullBackupViaSettings(tabG1CtrlReopen.sessionId);
      assert.equal(g1CtrlBlocked.createCalls, 0, 'G1b control: released marker tx MUST block incomplete full export');
      assert.match(g1CtrlBlocked.text, /đóng đột ngột|chưa kịp lưu hoàn tất/i, 'G1b control: expected crashed-writer Vietnamese error');
    } finally {
      try {
        await cdp.send('Target.disposeBrowserContext', { browserContextId: g1CtrlCtxId });
      } catch {
        // ignore dispose error
      }
    }

    // G2 (P1-R20-02 Repro A): Delayed observer receives obsolete media-pending after writer commit
    const { browserContextId: g2CtxId } = await cdp.send('Target.createBrowserContext');
    try {
      const tabG2A = await openTab(cdp, baseUrl, g2CtxId);
      await waitForAppReady(cdp, tabG2A.sessionId);

      const tabG2B = await openTab(cdp, baseUrl, g2CtxId);
      await cdp.send('Page.enable', {}, tabG2B.sessionId);
      await cdp.send(
        'Page.addScriptToEvaluateOnNewDocument',
        {
          source: `(() => {
            const origAdd = BroadcastChannel.prototype.addEventListener;
            BroadcastChannel.prototype.addEventListener = function (type, listener, options) {
              if (type === 'message' && this.name === 'scholaros_media_sync_channel_v1' && typeof listener === 'function') {
                const wrapped = function (ev) {
                  if (ev && ev.data && ev.data.type === 'media-pending') {
                    setTimeout(() => listener.call(this, ev), 1400);
                    return;
                  }
                  return listener.call(this, ev);
                };
                return origAdd.call(this, type, wrapped, options);
              }
              return origAdd.call(this, type, listener, options);
            };
          })();`,
        },
        tabG2B.sessionId
      );
      const g2bInitReload = cdp.waitForEvent('Page.loadEventFired', tabG2B.sessionId, 20000);
      await cdp.send('Page.reload', { ignoreCache: false }, tabG2B.sessionId);
      await g2bInitReload;
      await waitForAppReady(cdp, tabG2B.sessionId);

      await cdp.send('Target.activateTarget', { targetId: tabG2A.targetId });
      await fillLocalStorageToRealQuota(tabG2A.sessionId);
      const pngG2 = generateValidPng512(103);
      const pngG2Url = `data:image/png;base64,${pngG2.toString('base64')}`;
      const pngG2Path = path.join(userDataDir, 'r21-g2-512.png');
      fs.writeFileSync(pngG2Path, pngG2);
      await attachAndSendPngInTutor(tabG2A.sessionId, pngG2Path, 'R21 G2 delayed observer');

      // Wait for writer to commit both IDB stores and clear durable markers
      let g2Media = await readTutorChatIdbMedia(cdp, tabG2A.sessionId, pngG2Url);
      const g2Deadline = Date.now() + 5000;
      while ((!g2Media.chatHasExact || !g2Media.overlayHasExact) && Date.now() < g2Deadline) {
        await sleep(100);
        g2Media = await readTutorChatIdbMedia(cdp, tabG2A.sessionId, pngG2Url);
      }
      assert.equal(g2Media.chatHasExact, true, 'G2: chat_threads missing pngG2');
      assert.equal(g2Media.overlayHasExact, true, 'G2: overlay_threads missing pngG2');

      // Wait past 1.4s delayed media-pending firing in Tab G2B
      await sleep(1800);
      await freeLocalStorageQuotaFiller(tabG2B.sessionId);
      await cdp.send('Target.closeTarget', { targetId: tabG2A.targetId });

      await cdp.send('Target.activateTarget', { targetId: tabG2B.targetId });
      for (const reloadNum of [1, 2]) {
        const reloadP = cdp.waitForEvent('Page.loadEventFired', tabG2B.sessionId, 20000);
        await cdp.send('Page.reload', { ignoreCache: false }, tabG2B.sessionId);
        await reloadP;
        await waitForAppReady(cdp, tabG2B.sessionId);

        const counts = await readDurableMediaSyncPendingCounts(tabG2B.sessionId);
        assert.deepEqual(counts, { idbPending: 0, cachePending: 0 }, `G2 reload ${reloadNum}: obsolete marker survived`);

        const g2Export = await attemptFullBackupViaSettings(tabG2B.sessionId);
        assert.ok(g2Export.captured, `G2 reload ${reloadNum}: valid full backup MUST succeed`);
        await assertFullBackupContainsExactBuffer(g2Export.captured, pngG2, `G2-r${reloadNum}`);
      }
    } finally {
      try {
        await cdp.send('Target.disposeBrowserContext', { browserContextId: g2CtxId });
      } catch {
        // ignore dispose error
      }
    }

    // G3 (P1-R20-02 Repro B): Single marker-deletion tx abort for BOTH chat and overlay retries automatically
    const { browserContextId: g3CtxId } = await cdp.send('Target.createBrowserContext');
    try {
      const tabG3 = await openTab(cdp, baseUrl, g3CtxId);
      await cdp.send('Target.activateTarget', { targetId: tabG3.targetId });
      await waitForAppReady(cdp, tabG3.sessionId);
      await cdp.evalInTab(
        tabG3.sessionId,
        `(() => {
          window.__g3AbortChatOnce = false;
          window.__g3AbortOverlayOnce = false;
          const origDel = IDBObjectStore.prototype.delete;
          IDBObjectStore.prototype.delete = function (key) {
            if (this.name === 'pending_markers') {
              const k = String(key || '');
              if (window.__g3AbortChatOnce && k.endsWith(':chat')) {
                window.__g3AbortChatOnce = false;
                const req = origDel.apply(this, arguments);
                try { this.transaction.abort(); } catch {}
                return req;
              }
              if (window.__g3AbortOverlayOnce && k.endsWith(':overlay')) {
                window.__g3AbortOverlayOnce = false;
                const req = origDel.apply(this, arguments);
                try { this.transaction.abort(); } catch {}
                return req;
              }
            }
            return origDel.apply(this, arguments);
          };
        })()`
      );

      for (const caseCfg of [
        { label: 'G3-chat', flag: '__g3AbortChatOnce', seed: 107 },
        { label: 'G3-overlay', flag: '__g3AbortOverlayOnce', seed: 109 },
      ]) {
        const pngG3 = generateValidPng512(caseCfg.seed);
        const pngG3Url = `data:image/png;base64,${pngG3.toString('base64')}`;
        const pngG3Path = path.join(userDataDir, `r21-${caseCfg.label}.png`);
        fs.writeFileSync(pngG3Path, pngG3);

        await cdp.evalInTab(
          tabG3.sessionId,
          `(() => {
            window.${caseCfg.flag} = true;
            const closeSettings = document.querySelector('button[aria-label="Đóng cài đặt"]');
            if (closeSettings) closeSettings.click();
          })()`
        );
        await attachAndSendPngInTutor(tabG3.sessionId, pngG3Path, `R21 ${caseCfg.label}`);

        let g3Media = await readTutorChatIdbMedia(cdp, tabG3.sessionId, pngG3Url);
        const g3Deadline = Date.now() + 5000;
        while ((!g3Media.chatHasExact || !g3Media.overlayHasExact) && Date.now() < g3Deadline) {
          await sleep(100);
          g3Media = await readTutorChatIdbMedia(cdp, tabG3.sessionId, pngG3Url);
        }
        assert.equal(g3Media.chatHasExact, true, `${caseCfg.label}: chat_threads missing PNG`);
        assert.equal(g3Media.overlayHasExact, true, `${caseCfg.label}: overlay_threads missing PNG`);

        // Wait for automatic cleanup retry loop to clear stale marker
        let counts = await readDurableMediaSyncPendingCounts(tabG3.sessionId);
        const cleanDl = Date.now() + 3000;
        while ((counts.idbPending !== 0 || counts.cachePending !== 0) && Date.now() < cleanDl) {
          await sleep(100);
          counts = await readDurableMediaSyncPendingCounts(tabG3.sessionId);
        }
        assert.deepEqual(counts, { idbPending: 0, cachePending: 0 }, `${caseCfg.label}: cleanup retry did not clear marker`);

        const g3Reload = cdp.waitForEvent('Page.loadEventFired', tabG3.sessionId, 20000);
        await cdp.send('Page.reload', { ignoreCache: false }, tabG3.sessionId);
        await g3Reload;
        await waitForAppReady(cdp, tabG3.sessionId);

        const g3Export = await attemptFullBackupViaSettings(tabG3.sessionId);
        assert.ok(g3Export.captured, `${caseCfg.label}: valid full backup MUST succeed after reload`);
        await assertFullBackupContainsExactBuffer(g3Export.captured, pngG3, caseCfg.label);
      }
    } finally {
      try {
        await cdp.send('Target.disposeBrowserContext', { browserContextId: g3CtxId });
      } catch {
        // ignore dispose error
      }
    }

    // Part H (R22: P1-R21-01 SW cache preservation, P1-R21-02 redundant startup chat write, P2-R21-02 blocked v1->v2 upgrade)
    // H1 (P1-R21-01): Shipped /sw.js activate MUST delete obsolete scholaros-shell-v0 while preserving scholaros-media-sync-wal-v1
    const { browserContextId: h1CtxId } = await cdp.send('Target.createBrowserContext');
    try {
      const tabH1 = await openTab(cdp, baseUrl, h1CtxId);
      await cdp.send('Target.activateTarget', { targetId: tabH1.targetId });
      await waitForAppReady(cdp, tabH1.sessionId);

      await cdp.evalInTab(
        tabH1.sessionId,
        `new Promise((resolve, reject) => {
          window.__h1ReleaseMarkerTx = false;
          window.__h1AbortMedia = true;
          const origPut = IDBObjectStore.prototype.put;
          IDBObjectStore.prototype.put = function () {
            if (window.__h1AbortMedia && (this.name === 'chat_threads' || this.name === 'overlay_threads')) {
              const req = origPut.apply(this, arguments);
              try { this.transaction.abort(); } catch {}
              return req;
            }
            return origPut.apply(this, arguments);
          };
          const req = indexedDB.open('scholaros_media_sync_db');
          req.onerror = () => reject(new Error('H1 failed to open media sync db'));
          req.onsuccess = () => {
            const db = req.result;
            const tx = db.transaction('pending_markers', 'readwrite');
            const store = tx.objectStore('pending_markers');
            const pump = () => {
              if (window.__h1ReleaseMarkerTx) return;
              const r = store.get('__h1_hold');
              r.onsuccess = pump;
            };
            pump();
            resolve(true);
          };
        })`
      );
      await fillLocalStorageToRealQuota(tabH1.sessionId);
      const pngH1Path = path.join(userDataDir, 'r22-h1-512.png');
      fs.writeFileSync(pngH1Path, generateValidPng512(131));
      await attachAndSendPngInTutor(tabH1.sessionId, pngH1Path, 'R22 H1 SW WAL test');
      await sleep(300);

      await cdp.send('Target.closeTarget', { targetId: tabH1.targetId });
      await sleep(450);

      const tabH1Reopen = await openTab(cdp, baseUrl, h1CtxId);
      await cdp.send('Target.activateTarget', { targetId: tabH1Reopen.targetId });
      await waitForAppReady(cdp, tabH1Reopen.sessionId);

      const swResult = await cdp.evalInTab(
        tabH1Reopen.sessionId,
        `(async () => {
          if (!('serviceWorker' in navigator)) return { supported: false };
          await caches.open('scholaros-shell-v0');
          const beforeKeys = await caches.keys();
          const reg = await navigator.serviceWorker.register('/sw.js');
          const deadline = Date.now() + 8000;
          while (Date.now() < deadline) {
            if (reg.active && reg.active.state === 'activated') break;
            await new Promise((r) => setTimeout(r, 80));
          }
          await new Promise((r) => setTimeout(r, 250));
          const afterKeys = await caches.keys();
          return {
            supported: true,
            activeState: reg.active ? reg.active.state : null,
            beforeKeys,
            afterKeys,
          };
        })()`
      );
      assert.equal(swResult.supported, true, 'H1: serviceWorker must be available in Chromium context');
      assert.equal(swResult.activeState, 'activated', 'H1: shipped /sw.js must activate');
      assert.equal(swResult.beforeKeys.includes('scholaros-shell-v0'), true, 'H1: expected seeded scholaros-shell-v0');
      assert.equal(swResult.afterKeys.includes('scholaros-shell-v0'), false, 'H1: SW activate must delete obsolete scholaros-shell-v0');
      assert.equal(swResult.afterKeys.includes('scholaros-media-sync-wal-v1'), true, 'H1: SW activate MUST preserve scholaros-media-sync-wal-v1');

      const h1Blocked = await attemptFullBackupViaSettings(tabH1Reopen.sessionId);
      assert.equal(h1Blocked.createCalls, 0, 'H1: solo writer crash marker in Cache WAL MUST survive SW activation and block full export');
      assert.match(h1Blocked.text, /đóng đột ngột|chưa kịp lưu hoàn tất/i, 'H1: expected crashed-writer Vietnamese error');
    } finally {
      try {
        await cdp.send('Target.disposeBrowserContext', { browserContextId: h1CtxId });
      } catch {
        // ignore dispose error
      }
    }

    // H2 (P1-R21-02): Opening a tab with existing durable media chat and making ZERO edits MUST NOT trigger startup chat_threads put
    const { browserContextId: h2CtxId } = await cdp.send('Target.createBrowserContext');
    try {
      const tabH2A = await openTab(cdp, baseUrl, h2CtxId);
      await cdp.send('Target.activateTarget', { targetId: tabH2A.targetId });
      await waitForAppReady(cdp, tabH2A.sessionId);

      const pngH2 = generateValidPng512(137);
      const pngH2Url = `data:image/png;base64,${pngH2.toString('base64')}`;
      const pngH2Path = path.join(userDataDir, 'r22-h2-512.png');
      fs.writeFileSync(pngH2Path, pngH2);
      await attachAndSendPngInTutor(tabH2A.sessionId, pngH2Path, 'R22 H2 durable startup test');

      let h2Media = await readTutorChatIdbMedia(cdp, tabH2A.sessionId, pngH2Url);
      const h2Dl = Date.now() + 5000;
      while ((!h2Media.chatHasExact || !h2Media.overlayHasExact) && Date.now() < h2Dl) {
        await sleep(100);
        h2Media = await readTutorChatIdbMedia(cdp, tabH2A.sessionId, pngH2Url);
      }
      assert.equal(h2Media.chatHasExact, true, 'H2: chat_threads missing pngH2');
      assert.equal(h2Media.overlayHasExact, true, 'H2: overlay_threads missing pngH2');

      let h2Counts = await readDurableMediaSyncPendingCounts(tabH2A.sessionId);
      const h2CleanDl = Date.now() + 4000;
      while ((h2Counts.idbPending !== 0 || h2Counts.cachePending !== 0) && Date.now() < h2CleanDl) {
        await sleep(100);
        h2Counts = await readDurableMediaSyncPendingCounts(tabH2A.sessionId);
      }
      assert.deepEqual(h2Counts, { idbPending: 0, cachePending: 0 }, 'H2: initial markers did not settle');

      const h2InitExport = await attemptFullBackupViaSettings(tabH2A.sessionId);
      assert.ok(h2InitExport.captured, 'H2: initial full backup must succeed');
      await assertFullBackupContainsExactBuffer(h2InitExport.captured, pngH2, 'H2-init');
      await cdp.send('Target.closeTarget', { targetId: tabH2A.targetId });

      // Open passive second tab that counts & aborts any startup chat_threads put
      const tabH2B = await openTabWithInitScript(
        cdp,
        baseUrl,
        `(() => {
          window.__h2StartupChatPutCount = 0;
          const origPut = IDBObjectStore.prototype.put;
          IDBObjectStore.prototype.put = function () {
            if (this.name === 'chat_threads') {
              window.__h2StartupChatPutCount += 1;
              const req = origPut.apply(this, arguments);
              try { this.transaction.abort(); } catch {}
              return req;
            }
            return origPut.apply(this, arguments);
          };
        })();`,
        h2CtxId
      );
      await cdp.send('Target.activateTarget', { targetId: tabH2B.targetId });
      await waitForAppReady(cdp, tabH2B.sessionId);
      await sleep(300);

      const h2StartupPuts = await cdp.evalInTab(tabH2B.sessionId, `window.__h2StartupChatPutCount`);
      const h2PassiveLsPending = await readMediaSyncPendingCount(tabH2B.sessionId);
      const h2PassiveCounts = await readDurableMediaSyncPendingCounts(tabH2B.sessionId);
      assert.equal(h2StartupPuts, 0, 'H2: passive startup hydration MUST NOT issue redundant chat_threads put');
      assert.equal(h2PassiveLsPending, 0, 'H2: passive tab must not create LS pending marker');
      assert.deepEqual(h2PassiveCounts, { idbPending: 0, cachePending: 0 }, 'H2: passive tab must not create durable pending markers');

      await cdp.send('Target.closeTarget', { targetId: tabH2B.targetId });
      await sleep(450);

      const tabH2C = await openTab(cdp, baseUrl, h2CtxId);
      await cdp.send('Target.activateTarget', { targetId: tabH2C.targetId });
      for (const pass of [1, 2]) {
        if (pass === 2) {
          const reloadP = cdp.waitForEvent('Page.loadEventFired', tabH2C.sessionId, 20000);
          await cdp.send('Page.reload', { ignoreCache: false }, tabH2C.sessionId);
          await reloadP;
        }
        await waitForAppReady(cdp, tabH2C.sessionId);
        const cCounts = await readDurableMediaSyncPendingCounts(tabH2C.sessionId);
        assert.deepEqual(cCounts, { idbPending: 0, cachePending: 0 }, `H2 pass ${pass}: unexpected pending marker`);
        const h2Export = await attemptFullBackupViaSettings(tabH2C.sessionId);
        assert.ok(h2Export.captured, `H2 pass ${pass}: full backup MUST succeed cleanly`);
        await assertFullBackupContainsExactBuffer(h2Export.captured, pngH2, `H2-pass-${pass}`);
      }
    } finally {
      try {
        await cdp.send('Target.disposeBrowserContext', { browserContextId: h2CtxId });
      } catch {
        // ignore dispose error
      }
    }

    // H3 (P2-R21-02): Open legacy v1 scholaros_media_sync_db connection -> v2 upgrade blocked MUST fail fast with actionable warning and recover once v1 closes
    const { browserContextId: h3CtxId } = await cdp.send('Target.createBrowserContext');
    try {
      const tabH3Old = await openTab(cdp, `${baseUrl}/manifest.json`, h3CtxId);
      await cdp.evalInTab(
        tabH3Old.sessionId,
        `new Promise((resolve, reject) => {
          const req = indexedDB.open('scholaros_media_sync_db', 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains('pending_markers')) {
              db.createObjectStore('pending_markers');
            }
          };
          req.onerror = () => reject(new Error('H3 failed to open legacy v1 db'));
          req.onsuccess = () => {
            window.__h3OldV1Db = req.result;
            resolve(req.result.version);
          };
        })`
      );

      const tabH3New = await openTab(cdp, baseUrl, h3CtxId);
      await cdp.send('Target.activateTarget', { targetId: tabH3New.targetId });
      await waitForAppReady(cdp, tabH3New.sessionId);

      const h3Start = Date.now();
      const h3Blocked = await attemptFullBackupViaSettings(tabH3New.sessionId);
      const h3Elapsed = Date.now() - h3Start;
      assert.ok(h3Elapsed < 6000, `H3: blocked v1->v2 upgrade must fail fast (<6s), took ${h3Elapsed}ms`);
      assert.equal(h3Blocked.createCalls, 0, 'H3: blocked v1->v2 upgrade MUST block export');
      assert.match(
        h3Blocked.text,
        /phiên bản cũ|nâng cấp cơ sở dữ liệu|đóng hoặc tải lại/i,
        'H3: expected actionable Vietnamese v1->v2 upgrade-blocked warning'
      );

      // Close legacy v1 connection & tab -> v2 upgrade completes cleanly and full backup succeeds!
      await cdp.evalInTab(
        tabH3Old.sessionId,
        `(() => {
          if (window.__h3OldV1Db) {
            window.__h3OldV1Db.close();
            window.__h3OldV1Db = null;
          }
        })()`
      );
      await cdp.send('Target.closeTarget', { targetId: tabH3Old.targetId });
      await sleep(350);

      const h3Recovered = await attemptFullBackupViaSettings(tabH3New.sessionId);
      assert.ok(h3Recovered.captured, 'H3: full backup MUST recover cleanly after closing legacy v1 tab');
      const parsedH3 = JSON.parse(h3Recovered.captured);
      assert.equal(parsedH3.backupMode, 'full', 'H3: recovered export must be full mode');
      const upgradedVer = await cdp.evalInTab(
        tabH3New.sessionId,
        `new Promise((resolve, reject) => {
          const req = indexedDB.open('scholaros_media_sync_db');
          req.onerror = () => reject(req.error);
          req.onsuccess = () => {
            const v = req.result.version;
            req.result.close();
            resolve(v);
          };
        })`
      );
      assert.equal(upgradedVer, 2, 'H3: scholaros_media_sync_db must upgrade to version 2 after legacy tab closes');
    } finally {
      try {
        await cdp.send('Target.disposeBrowserContext', { browserContextId: h3CtxId });
      } catch {
        // ignore dispose error
      }
    }

    // Part I (R23: P0-R22-01 cross-tab chat/overlay loss, P0-R22-02 cross-tab profile loss, P2-R22-01 zero premature-ready, P2-R22-02 blocked upgrade during cleanup)
    async function sendTextInTutor(sessionId, promptText) {
      await openTutorDrawer(cdp, sessionId);
      await waitForSelector(cdp, sessionId, 'textarea[placeholder*="Ctrl+V dán ảnh chụp màn hình"]', 10000);
      await cdp.evalInTab(
        sessionId,
        `(() => {
          const ta = document.querySelector('textarea[placeholder*="Ctrl+V dán ảnh chụp màn hình"]');
          if (!ta) throw new Error('Tutor textarea not found');
          const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
          setter.call(ta, ${JSON.stringify(promptText)});
          ta.dispatchEvent(new Event('input', { bubbles: true }));
          const submitBtn = ta.closest('form')?.querySelector('button[type="submit"]');
          if (!submitBtn) throw new Error('Tutor submit button not found');
          submitBtn.click();
        })()`
      );
    }

    async function readChatOverlaySnapshot(sessionId) {
      return cdp.evalInTab(
        sessionId,
        `(async () => {
          const db = await new Promise((resolve, reject) => {
            const req = indexedDB.open('scholaros_chat_history_db', 1);
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
          });
          const tx = db.transaction(['chat_threads', 'overlay_threads'], 'readonly');
          const chatThreads = await new Promise((resolve, reject) => {
            const r = tx.objectStore('chat_threads').get('threads');
            r.onsuccess = () => resolve(Array.isArray(r.result) ? r.result : []);
            r.onerror = () => reject(r.error);
          });
          const overlayMap = await new Promise((resolve, reject) => {
            const r = tx.objectStore('overlay_threads').get('all');
            r.onsuccess = () => resolve(r.result && typeof r.result === 'object' ? r.result : {});
            r.onerror = () => reject(r.error);
          });
          db.close();
          let lsThreads = [];
          try {
            const raw = localStorage.getItem('chatThreads');
            lsThreads = raw ? JSON.parse(raw) : [];
          } catch {
            lsThreads = [];
          }
          const chatMsgs = chatThreads.flatMap((t) => Array.isArray(t.messages) ? t.messages : []);
          const overlayMsgs = Object.values(overlayMap).flatMap((list) => Array.isArray(list) ? list : []);
          const lsMsgs = Array.isArray(lsThreads) ? lsThreads.flatMap((t) => Array.isArray(t.messages) ? t.messages : []) : [];
          return {
            chatThreads,
            overlayMap,
            chatContents: chatMsgs.map((m) => m.content || ''),
            overlayContents: overlayMsgs.map((m) => m.content || ''),
            lsContents: lsMsgs.map((m) => m.content || ''),
            chatMediaUrls: chatMsgs.map((m) => m.attachmentPreviewUrl).filter(Boolean),
            overlayMediaUrls: overlayMsgs.map((m) => m.attachmentPreviewUrl).filter(Boolean),
          };
        })()`
      );
    }

    async function waitForChatHistorySettled(sessionId, timeoutMs = 6000) {
      const deadline = Date.now() + timeoutMs;
      while (Date.now() < deadline) {
        const settled = await cdp.evalInTab(
          sessionId,
          `Boolean(document.querySelector('[data-media-sync-settled="true"]'))`
        );
        const counts = await readDurableMediaSyncPendingCounts(sessionId);
        if (settled && counts.idbPending === 0 && counts.cachePending === 0) return;
        await sleep(100);
      }
      throw new Error('Timed out waiting for chat media sync markers to settle');
    }

    // I1a (P0-R22-01 Repro 1): Open Tab A & Tab B -> A commits PNG & closes -> stale B sends text & closes -> BOTH survive!
    const { browserContextId: i1aCtxId } = await cdp.send('Target.createBrowserContext');
    try {
      const tabI1aA = await openTab(cdp, baseUrl, i1aCtxId);
      const tabI1aB = await openTab(cdp, baseUrl, i1aCtxId);
      await waitForAppReady(cdp, tabI1aA.sessionId);
      await waitForAppReady(cdp, tabI1aB.sessionId);

      const pngI1a = generateValidPng512(149);
      const pngI1aUrl = `data:image/png;base64,${pngI1a.toString('base64')}`;
      const pngI1aPath = path.join(userDataDir, 'r23-i1a-512.png');
      fs.writeFileSync(pngI1aPath, pngI1a);

      await cdp.send('Target.activateTarget', { targetId: tabI1aA.targetId });
      await attachAndSendPngInTutor(tabI1aA.sessionId, pngI1aPath, 'Image question from A');
      await waitForChatHistorySettled(tabI1aA.sessionId);
      const i1aBackupA = await attemptFullBackupViaSettings(tabI1aA.sessionId);
      assert.ok(i1aBackupA.captured, 'I1a: Tab A initial full backup must succeed');
      await assertFullBackupContainsExactBuffer(i1aBackupA.captured, pngI1a, 'I1a-TabA');
      await cdp.send('Target.closeTarget', { targetId: tabI1aA.targetId });

      // Stale already-open Tab B sends text-only follow-up
      await cdp.send('Target.activateTarget', { targetId: tabI1aB.targetId });
      await sendTextInTutor(tabI1aB.sessionId, 'Follow-up from B');
      const i1aWaitB = Date.now() + 5000;
      while (Date.now() < i1aWaitB) {
        const snap = await readChatOverlaySnapshot(tabI1aB.sessionId);
        if (snap.chatContents.some((c) => c.includes('Follow-up from B')) && snap.overlayContents.some((c) => c.includes('Follow-up from B'))) {
          break;
        }
        await sleep(100);
      }
      await waitForChatHistorySettled(tabI1aB.sessionId);
      await cdp.send('Target.closeTarget', { targetId: tabI1aB.targetId });

      const tabI1aC = await openTab(cdp, baseUrl, i1aCtxId);
      await cdp.send('Target.activateTarget', { targetId: tabI1aC.targetId });
      await waitForAppReady(cdp, tabI1aC.sessionId);
      const snapI1a = await readChatOverlaySnapshot(tabI1aC.sessionId);
      assert.equal(snapI1a.chatContents.some((c) => c.includes('Image question from A')), true, 'I1a: chat IDB lost Tab A message');
      assert.equal(snapI1a.chatContents.some((c) => c.includes('Follow-up from B')), true, 'I1a: chat IDB missing Tab B message');
      assert.equal(snapI1a.overlayContents.some((c) => c.includes('Image question from A')), true, 'I1a: overlay IDB lost Tab A message');
      assert.equal(snapI1a.overlayContents.some((c) => c.includes('Follow-up from B')), true, 'I1a: overlay IDB missing Tab B message');
      assert.equal(snapI1a.chatMediaUrls.includes(pngI1aUrl), true, 'I1a: chat IDB lost exact Tab A PNG');
      assert.equal(snapI1a.overlayMediaUrls.includes(pngI1aUrl), true, 'I1a: overlay IDB lost exact Tab A PNG');
      assert.equal(snapI1a.lsContents.some((c) => c.includes('Image question from A')), true, 'I1a: LS lost Tab A message');
      const i1aFinal = await attemptFullBackupViaSettings(tabI1aC.sessionId);
      assert.ok(i1aFinal.captured, 'I1a: Tab C full backup must succeed');
      await assertFullBackupContainsExactBuffer(i1aFinal.captured, pngI1a, 'I1a-Final');
    } finally {
      try {
        await cdp.send('Target.disposeBrowserContext', { browserContextId: i1aCtxId });
      } catch {
        // ignore dispose error
      }
    }

    // I1b (P0-R22-01 Repro 2): Shared existing conversation -> Tab A adds PNG & closes -> stale Tab B adds text -> ALL 3 survive!
    const { browserContextId: i1bCtxId } = await cdp.send('Target.createBrowserContext');
    try {
      const tabI1bA = await openTab(cdp, baseUrl, i1bCtxId);
      await cdp.send('Target.activateTarget', { targetId: tabI1bA.targetId });
      await waitForAppReady(cdp, tabI1bA.sessionId);
      await sendTextInTutor(tabI1bA.sessionId, 'Shared baseline chat');
      const baseWait = Date.now() + 5000;
      while (Date.now() < baseWait) {
        const snap = await readChatOverlaySnapshot(tabI1bA.sessionId);
        if (snap.chatContents.some((c) => c.includes('Shared baseline chat'))) break;
        await sleep(100);
      }
      await waitForChatHistorySettled(tabI1bA.sessionId);

      // Tab B hydrates AFTER shared baseline exists
      const tabI1bB = await openTab(cdp, baseUrl, i1bCtxId);
      await waitForAppReady(cdp, tabI1bB.sessionId);

      const pngI1b = generateValidPng512(151);
      const pngI1bUrl = `data:image/png;base64,${pngI1b.toString('base64')}`;
      const pngI1bPath = path.join(userDataDir, 'r23-i1b-512.png');
      fs.writeFileSync(pngI1bPath, pngI1b);

      await cdp.send('Target.activateTarget', { targetId: tabI1bA.targetId });
      await attachAndSendPngInTutor(tabI1bA.sessionId, pngI1bPath, 'Shared PNG from A');
      await waitForChatHistorySettled(tabI1bA.sessionId);
      await cdp.send('Target.closeTarget', { targetId: tabI1bA.targetId });

      // Stale Tab B sends text in the SAME shared conversation
      await cdp.send('Target.activateTarget', { targetId: tabI1bB.targetId });
      await sendTextInTutor(tabI1bB.sessionId, 'Shared follow-up from B');
      const waitI1b = Date.now() + 5000;
      while (Date.now() < waitI1b) {
        const snap = await readChatOverlaySnapshot(tabI1bB.sessionId);
        if (snap.chatContents.some((c) => c.includes('Shared follow-up from B'))) break;
        await sleep(100);
      }
      await waitForChatHistorySettled(tabI1bB.sessionId);
      await cdp.send('Target.closeTarget', { targetId: tabI1bB.targetId });

      const tabI1bC = await openTab(cdp, baseUrl, i1bCtxId);
      await cdp.send('Target.activateTarget', { targetId: tabI1bC.targetId });
      await waitForAppReady(cdp, tabI1bC.sessionId);
      const snapI1b = await readChatOverlaySnapshot(tabI1bC.sessionId);
      for (const expectedText of ['Shared baseline chat', 'Shared PNG from A', 'Shared follow-up from B']) {
        assert.equal(snapI1b.chatContents.some((c) => c.includes(expectedText)), true, `I1b: chat IDB missing "${expectedText}"`);
        assert.equal(snapI1b.overlayContents.some((c) => c.includes(expectedText)), true, `I1b: overlay IDB missing "${expectedText}"`);
      }
      assert.equal(snapI1b.chatMediaUrls.includes(pngI1bUrl), true, 'I1b: chat IDB lost shared PNG');
      assert.equal(snapI1b.overlayMediaUrls.includes(pngI1bUrl), true, 'I1b: overlay IDB lost shared PNG');
    } finally {
      try {
        await cdp.send('Target.disposeBrowserContext', { browserContextId: i1bCtxId });
      } catch {
        // ignore dispose error
      }
    }

    // I2 (P0-R22-02): Stale Tab B changing display name preserves Tab A's committed scratchpad edit
    const { browserContextId: i2CtxId } = await cdp.send('Target.createBrowserContext');
    try {
      const tabI2A = await openTab(cdp, baseUrl, i2CtxId);
      await cdp.send('Target.activateTarget', { targetId: tabI2A.targetId });
      await waitForAppReady(cdp, tabI2A.sessionId);
      await openScratchpad(cdp, tabI2A.sessionId);
      await setScratchpadValueViaReact(cdp, tabI2A.sessionId, 'Shared baseline');
      assert.deepEqual(
        await waitForDurableScratchpad(cdp, tabI2A.sessionId, 'Shared baseline', 4000),
        { ui: 'Shared baseline', ls: 'Shared baseline', idb: 'Shared baseline' }
      );

      const tabI2B = await openTab(cdp, baseUrl, i2CtxId);
      await waitForAppReady(cdp, tabI2B.sessionId);

      // Tab A updates scratchpad & closes
      await cdp.send('Target.activateTarget', { targetId: tabI2A.targetId });
      await setScratchpadValueViaReact(cdp, tabI2A.sessionId, 'Saved note from A');
      assert.deepEqual(
        await waitForDurableScratchpad(cdp, tabI2A.sessionId, 'Saved note from A', 4000),
        { ui: 'Saved note from A', ls: 'Saved note from A', idb: 'Saved note from A' }
      );
      await cdp.send('Target.closeTarget', { targetId: tabI2A.targetId });

      // Stale Tab B changes ONLY display name in Settings
      await cdp.send('Target.activateTarget', { targetId: tabI2B.targetId });
      await cdp.evalInTab(
        tabI2B.sessionId,
        `document.querySelector('button[aria-label="Cài đặt"]')?.click()`
      );
      await waitForSelector(cdp, tabI2B.sessionId, '#settings-user-name', 8000);
      await cdp.evalInTab(
        tabI2B.sessionId,
        `(() => {
          const input = document.querySelector('#settings-user-name');
          if (!input) throw new Error('settings-user-name input not found');
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          setter.call(input, 'New name from B');
          input.dispatchEvent(new Event('input', { bubbles: true }));
          document.querySelector('button[aria-label="Đóng cài đặt"]')?.click();
        })()`
      );

      const i2Wait = Date.now() + 4000;
      let i2Durable = null;
      while (Date.now() < i2Wait) {
        i2Durable = await cdp.evalInTab(
          tabI2B.sessionId,
          `(async () => {
            let ls = null;
            try {
              const raw = localStorage.getItem('scholaros_state_v1');
              ls = raw ? JSON.parse(raw) : null;
            } catch {}
            const idb = await new Promise((resolve) => {
              const req = indexedDB.open('ScholarOSDB', 1);
              req.onsuccess = () => {
                const tx = req.result.transaction('snapshots', 'readonly');
                const g = tx.objectStore('snapshots').get('primary');
                g.onsuccess = () => { req.result.close(); resolve(g.result || null); };
                g.onerror = () => { req.result.close(); resolve(null); };
              };
              req.onerror = () => resolve(null);
            });
            return {
              lsScratch: ls?.scratchpad ?? null,
              lsName: ls?.settings?.userName ?? null,
              idbScratch: idb?.scratchpad ?? null,
              idbName: idb?.settings?.userName ?? null,
            };
          })()`
        );
        if (i2Durable.lsName === 'New name from B' && i2Durable.idbName === 'New name from B') break;
        await sleep(100);
      }
      assert.deepEqual(
        i2Durable,
        {
          lsScratch: 'Saved note from A',
          lsName: 'New name from B',
          idbScratch: 'Saved note from A',
          idbName: 'New name from B',
        },
        'I2: stale Tab B name edit MUST preserve Tab A scratchpad in both LS and IDB'
      );
      await cdp.send('Target.closeTarget', { targetId: tabI2B.targetId });

      const tabI2C = await openTab(cdp, baseUrl, i2CtxId);
      await cdp.send('Target.activateTarget', { targetId: tabI2C.targetId });
      await waitForAppReady(cdp, tabI2C.sessionId);
      await openScratchpad(cdp, tabI2C.sessionId);
      const tabI2CState = await readDurableScratchpads(cdp, tabI2C.sessionId);
      assert.deepEqual(tabI2CState, {
        ui: 'Saved note from A',
        ls: 'Saved note from A',
        idb: 'Saved note from A',
      });
    } finally {
      try {
        await cdp.send('Target.disposeBrowserContext', { browserContextId: i2CtxId });
      } catch {
        // ignore dispose error
      }
    }

    // I3 (P2-R22-01): Genuine boot overlay merge MUST NOT emit a premature-ready window before chat persistence enqueues
    const { browserContextId: i3CtxId } = await cdp.send('Target.createBrowserContext');
    try {
      const tabI3A = await openTab(cdp, baseUrl, i3CtxId);
      await cdp.send('Target.activateTarget', { targetId: tabI3A.targetId });
      await waitForAppReady(cdp, tabI3A.sessionId);
      const pngI3 = generateValidPng512(157);
      const pngI3Path = path.join(userDataDir, 'r23-i3-512.png');
      fs.writeFileSync(pngI3Path, pngI3);
      await attachAndSendPngInTutor(tabI3A.sessionId, pngI3Path, 'I3 baseline PNG');
      await waitForChatHistorySettled(tabI3A.sessionId);

      // Inject one extra message ONLY into overlay_threads so next boot triggers a genuine merge write
      await cdp.evalInTab(
        tabI3A.sessionId,
        `new Promise((resolve, reject) => {
          const req = indexedDB.open('scholaros_chat_history_db', 1);
          req.onerror = () => reject(req.error);
          req.onsuccess = () => {
            const db = req.result;
            const tx = db.transaction(['chat_threads', 'overlay_threads'], 'readwrite');
            const cStore = tx.objectStore('chat_threads');
            const oStore = tx.objectStore('overlay_threads');
            const g = cStore.get('threads');
            g.onsuccess = () => {
              const threads = Array.isArray(g.result) ? g.result : [];
              const tid = threads[0]?.id;
              if (!tid) { reject(new Error('I3 missing thread')); return; }
              const go = oStore.get('all');
              go.onsuccess = () => {
                const map = go.result && typeof go.result === 'object' ? go.result : {};
                const list = Array.isArray(map[tid]) ? map[tid] : [];
                list.push({
                  id: 'm_i3_overlay_only',
                  role: 'assistant',
                  content: 'I3 genuine overlay merge message',
                  timestamp: '10:59',
                  createdAt: new Date(Date.now() + 2000).toISOString(),
                });
                map[tid] = list;
                oStore.put(map, 'all');
              };
            };
            tx.oncomplete = () => { db.close(); resolve(true); };
            tx.onerror = () => reject(tx.error);
          };
        })`
      );
      await cdp.send('Target.closeTarget', { targetId: tabI3A.targetId });

      const tabI3B = await openTabWithInitScript(
        cdp,
        baseUrl,
        `(() => {
          window.__i3ChatPutCount = 0;
          window.__i3PrematureReadyCount = 0;
          const origPut = IDBObjectStore.prototype.put;
          IDBObjectStore.prototype.put = function () {
            if (this.name === 'chat_threads') {
              window.__i3ChatPutCount += 1;
            }
            return origPut.apply(this, arguments);
          };
          const checkReady = () => {
            const el = document.querySelector('[data-profile-hydrated="true"][data-chat-hydrated="true"][data-media-sync-settled="true"]');
            if (el && window.__i3ChatPutCount === 0) {
              window.__i3PrematureReadyCount += 1;
            }
          };
          const observer = new MutationObserver(checkReady);
          const start = () => {
            if (document.documentElement) {
              observer.observe(document.documentElement, { subtree: true, attributes: true, childList: true });
              checkReady();
            } else {
              setTimeout(start, 0);
            }
          };
          start();
        })();`,
        i3CtxId
      );
      await cdp.send('Target.activateTarget', { targetId: tabI3B.targetId });
      await waitForAppReady(cdp, tabI3B.sessionId);
      await sleep(200);
      const i3Stats = await cdp.evalInTab(
        tabI3B.sessionId,
        `({ puts: window.__i3ChatPutCount, premature: window.__i3PrematureReadyCount })`
      );
      assert.equal(i3Stats.premature, 0, 'I3: MUST NOT expose premature-ready state before genuine overlay merge persists');
      assert.ok(i3Stats.puts >= 1, 'I3: genuine overlay merge must persist to chat_threads');
      const snapI3 = await readChatOverlaySnapshot(tabI3B.sessionId);
      assert.equal(
        snapI3.chatContents.some((c) => c.includes('I3 genuine overlay merge message')),
        true,
        'I3: merged overlay message must persist in chat_threads IDB'
      );
    } finally {
      try {
        await cdp.send('Target.disposeBrowserContext', { browserContextId: i3CtxId });
      } catch {
        // ignore dispose error
      }
    }

    // I4 (P2-R22-02): Blocked v1->v2 upgrade WITH active media cleanup MUST surface actionable warning within < 6s
    const { browserContextId: i4CtxId } = await cdp.send('Target.createBrowserContext');
    try {
      const tabI4Old = await openTab(cdp, `${baseUrl}/manifest.json`, i4CtxId);
      await cdp.evalInTab(
        tabI4Old.sessionId,
        `new Promise((resolve, reject) => {
          const req = indexedDB.open('scholaros_media_sync_db', 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains('pending_markers')) {
              db.createObjectStore('pending_markers');
            }
          };
          req.onerror = () => reject(new Error('I4 failed to open legacy v1 db'));
          req.onsuccess = () => {
            window.__i4OldV1Db = req.result;
            resolve(req.result.version);
          };
        })`
      );

      const tabI4New = await openTab(cdp, baseUrl, i4CtxId);
      await cdp.send('Target.activateTarget', { targetId: tabI4New.targetId });
      await waitForAppReady(cdp, tabI4New.sessionId);

      const pngI4 = generateValidPng512(163);
      const pngI4Url = `data:image/png;base64,${pngI4.toString('base64')}`;
      const pngI4Path = path.join(userDataDir, 'r23-i4-512.png');
      fs.writeFileSync(pngI4Path, pngI4);
      await attachAndSendPngInTutor(tabI4New.sessionId, pngI4Path, 'I4 PNG during blocked upgrade');

      let i4Media = await readTutorChatIdbMedia(cdp, tabI4New.sessionId, pngI4Url);
      const i4MediaDl = Date.now() + 5000;
      while ((!i4Media.chatHasExact || !i4Media.overlayHasExact) && Date.now() < i4MediaDl) {
        await sleep(100);
        i4Media = await readTutorChatIdbMedia(cdp, tabI4New.sessionId, pngI4Url);
      }
      assert.equal(i4Media.chatHasExact, true, 'I4: chat_threads missing PNG');
      assert.equal(i4Media.overlayHasExact, true, 'I4: overlay_threads missing PNG');

      const i4Start = Date.now();
      const i4Blocked = await attemptFullBackupViaSettings(tabI4New.sessionId);
      const i4Elapsed = Date.now() - i4Start;
      assert.ok(i4Elapsed < 6000, `I4: blocked upgrade during active cleanup MUST warn within <6s, took ${i4Elapsed}ms`);
      assert.equal(i4Blocked.createCalls, 0, 'I4: blocked upgrade MUST block export');
      assert.match(
        i4Blocked.text,
        /phiên bản cũ|nâng cấp cơ sở dữ liệu|đóng hoặc tải lại/i,
        'I4: expected actionable Vietnamese v1->v2 upgrade-blocked warning during cleanup'
      );

      await cdp.evalInTab(
        tabI4Old.sessionId,
        `(() => {
          if (window.__i4OldV1Db) {
            window.__i4OldV1Db.close();
            window.__i4OldV1Db = null;
          }
        })()`
      );
      await cdp.send('Target.closeTarget', { targetId: tabI4Old.targetId });
      await sleep(700);

      const i4Recovered = await attemptFullBackupViaSettings(tabI4New.sessionId);
      assert.ok(i4Recovered.captured, 'I4: full backup MUST recover cleanly after closing legacy v1 tab');
      await assertFullBackupContainsExactBuffer(i4Recovered.captured, pngI4, 'I4-recovered');
    } finally {
      try {
        await cdp.send('Target.disposeBrowserContext', { browserContextId: i4CtxId });
      } catch {
        // ignore dispose error
      }
    }

    // Part J (R24: P0-R23-01 generation-scoped tombstones, P0-R23-02 strict IDB durability across tx abort, P1-R23-01 per-message tombstone exclusion, P1-R23-02 Clean Slate preserves newer durable settings)
    async function deleteActiveThreadViaTutorTab(sessionId) {
      await cdp.evalInTab(
        sessionId,
        `(() => {
          window.location.hash = '#/tutor';
        })()`
      );
      await waitForSelector(cdp, sessionId, 'button[title="Xóa cuộc trò chuyện"]', 10000);
      await cdp.evalInTab(
        sessionId,
        `document.querySelector('button[title="Xóa cuộc trò chuyện"]')?.click()`
      );
      await sleep(300);
    }

    async function openSettingsDataTab(sessionId) {
      await cdp.evalInTab(
        sessionId,
        `document.querySelector('button[aria-label="Cài đặt"]')?.click()`
      );
      const tabDl = Date.now() + 10000;
      let okTab = false;
      while (Date.now() < tabDl) {
        okTab = await cdp.evalInTab(
          sessionId,
          `(() => {
            const tab = Array.from(document.querySelectorAll('button')).find((b) =>
              (b.textContent || '').includes('Dữ liệu & Đồng bộ')
            );
            if (!tab) return false;
            tab.click();
            return true;
          })()`
        );
        if (okTab) break;
        await sleep(80);
      }
      assert.equal(okTab, true, 'Settings Dữ liệu & Đồng bộ tab did not appear');
      await sleep(150);
    }

    async function restoreBackupFileInSettings(sessionId, filePath) {
      await openSettingsDataTab(sessionId);
      await waitForSelector(cdp, sessionId, 'input[type="file"][accept*=".scholaros.json"]', 10000);
      await cdp.send('DOM.enable', {}, sessionId);
      const doc = await cdp.send('DOM.getDocument', {}, sessionId);
      const input = await cdp.send(
        'DOM.querySelector',
        { nodeId: doc.root.nodeId, selector: 'input[type="file"][accept*=".scholaros.json"]' },
        sessionId
      );
      assert.ok(input.nodeId > 0, 'J1: backup file input not found');
      await cdp.send('DOM.setFileInputFiles', { nodeId: input.nodeId, files: [filePath] }, sessionId);
      const confirmDl = Date.now() + 10000;
      let clicked = false;
      while (Date.now() < confirmDl) {
        clicked = await cdp.evalInTab(
          sessionId,
          `(() => {
            const btn = Array.from(document.querySelectorAll('button')).find((b) =>
              (b.textContent || '').includes('Xác nhận khôi phục hồ sơ') && !b.disabled
            );
            if (!btn) return false;
            btn.click();
            return true;
          })()`
        );
        if (clicked) break;
        await sleep(100);
      }
      assert.equal(clicked, true, 'J1: confirm restore button did not become ready');
      await sleep(600);
    }

    // J1 (P0-R23-01): Delete thread in A (G1) -> restore backup in B (G2) -> stale A creates new chat & sends msg -> G2 PNG survives!
    const { browserContextId: j1CtxId } = await cdp.send('Target.createBrowserContext');
    try {
      const tabJ1Init = await openTab(cdp, baseUrl, j1CtxId);
      await cdp.send('Target.activateTarget', { targetId: tabJ1Init.targetId });
      await waitForAppReady(cdp, tabJ1Init.sessionId);

      const pngJ1 = generateValidPng512(173);
      const pngJ1Url = `data:image/png;base64,${pngJ1.toString('base64')}`;
      const pngJ1Path = path.join(userDataDir, 'r24-j1-512.png');
      fs.writeFileSync(pngJ1Path, pngJ1);
      await attachAndSendPngInTutor(tabJ1Init.sessionId, pngJ1Path, 'J1 original PNG');
      await waitForChatHistorySettled(tabJ1Init.sessionId);

      const j1Backup = await attemptFullBackupViaSettings(tabJ1Init.sessionId);
      assert.ok(j1Backup.captured, 'J1: initial full backup must succeed');
      const j1BackupPath = path.join(userDataDir, 'r24-j1-backup.scholaros.json');
      fs.writeFileSync(j1BackupPath, j1Backup.captured);
      await cdp.send('Target.closeTarget', { targetId: tabJ1Init.targetId });

      const tabJ1A = await openTab(cdp, baseUrl, j1CtxId);
      const tabJ1B = await openTab(cdp, baseUrl, j1CtxId);
      await waitForAppReady(cdp, tabJ1A.sessionId);
      await waitForAppReady(cdp, tabJ1B.sessionId);

      // Delete conversation in A (records G1 tombstone)
      await cdp.send('Target.activateTarget', { targetId: tabJ1A.targetId });
      await deleteActiveThreadViaTutorTab(tabJ1A.sessionId);
      await waitForChatHistorySettled(tabJ1A.sessionId);

      // Restore original backup in B (switches to G2)
      await cdp.send('Target.activateTarget', { targetId: tabJ1B.targetId });
      await restoreBackupFileInSettings(tabJ1B.sessionId, j1BackupPath);
      const j1RestoredDl = Date.now() + 8000;
      let j1Media = await readTutorChatIdbMedia(cdp, tabJ1B.sessionId, pngJ1Url);
      while ((!j1Media.chatHasExact || !j1Media.overlayHasExact) && Date.now() < j1RestoredDl) {
        await sleep(120);
        j1Media = await readTutorChatIdbMedia(cdp, tabJ1B.sessionId, pngJ1Url);
      }
      assert.equal(j1Media.chatHasExact, true, 'J1: G2 restore missing chat PNG');
      assert.equal(j1Media.overlayHasExact, true, 'J1: G2 restore missing overlay PNG');
      await sleep(300);

      // Stale Tab A sends an unrelated message -> MUST NOT erase G2 restored PNG!
      await cdp.send('Target.activateTarget', { targetId: tabJ1A.targetId });
      await sendTextInTutor(tabJ1A.sessionId, 'J1 unrelated message from A');
      await waitForChatHistorySettled(tabJ1A.sessionId);
      await cdp.send('Target.closeTarget', { targetId: tabJ1A.targetId });
      await cdp.send('Target.closeTarget', { targetId: tabJ1B.targetId });

      const tabJ1C = await openTab(cdp, baseUrl, j1CtxId);
      await cdp.send('Target.activateTarget', { targetId: tabJ1C.targetId });
      await waitForAppReady(cdp, tabJ1C.sessionId);
      const j1After = await readChatOverlaySnapshot(tabJ1C.sessionId);
      assert.equal(j1After.chatMediaUrls.includes(pngJ1Url), true, 'J1: stale G1 tombstone erased restored G2 chat PNG');
      assert.equal(j1After.overlayMediaUrls.includes(pngJ1Url), true, 'J1: stale G1 tombstone erased restored G2 overlay PNG');
      const j1FinalBackup = await attemptFullBackupViaSettings(tabJ1C.sessionId);
      assert.ok(j1FinalBackup.captured, 'J1: final full backup must succeed');
      await assertFullBackupContainsExactBuffer(j1FinalBackup.captured, pngJ1, 'J1-G2-final');
    } finally {
      try {
        await cdp.send('Target.disposeBrowserContext', { browserContextId: j1CtxId });
      } catch {
        // ignore dispose error
      }
    }

    // J2 (P0-R23-02): Single ScholarOSDB tx abort MUST NOT revert scratchpad on subsequent unrelated name edit
    const { browserContextId: j2CtxId } = await cdp.send('Target.createBrowserContext');
    try {
      const tabJ2 = await openTab(cdp, baseUrl, j2CtxId);
      await cdp.send('Target.activateTarget', { targetId: tabJ2.targetId });
      await waitForAppReady(cdp, tabJ2.sessionId);
      await openScratchpad(cdp, tabJ2.sessionId);
      await setScratchpadValueViaReact(cdp, tabJ2.sessionId, 'ORIGINAL');
      assert.deepEqual(
        await waitForDurableScratchpad(cdp, tabJ2.sessionId, 'ORIGINAL', 4000),
        { ui: 'ORIGINAL', ls: 'ORIGINAL', idb: 'ORIGINAL' }
      );

      // Abort exactly ONE put on ScholarOSDB snapshots
      await cdp.evalInTab(
        tabJ2.sessionId,
        `(() => {
          window.__j2AbortOnce = true;
          const origPut = IDBObjectStore.prototype.put;
          IDBObjectStore.prototype.put = function () {
            if (window.__j2AbortOnce && this.name === 'snapshots') {
              window.__j2AbortOnce = false;
              const req = origPut.apply(this, arguments);
              try { this.transaction.abort(); } catch {}
              return req;
            }
            return origPut.apply(this, arguments);
          };
        })()`
      );
      await setScratchpadValueViaReact(cdp, tabJ2.sessionId, 'IMPORTANT new text');
      // Wait for automatic retry to heal IDB
      assert.deepEqual(
        await waitForDurableScratchpad(cdp, tabJ2.sessionId, 'IMPORTANT new text', 4000),
        { ui: 'IMPORTANT new text', ls: 'IMPORTANT new text', idb: 'IMPORTANT new text' }
      );

      // Change only display name -> scratchpad MUST stay IMPORTANT new text
      await cdp.evalInTab(
        tabJ2.sessionId,
        `document.querySelector('button[aria-label="Cài đặt"]')?.click()`
      );
      await waitForSelector(cdp, tabJ2.sessionId, '#settings-user-name', 8000);
      await cdp.evalInTab(
        tabJ2.sessionId,
        `(() => {
          const input = document.querySelector('#settings-user-name');
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          setter.call(input, 'J2 Name');
          input.dispatchEvent(new Event('input', { bubbles: true }));
          document.querySelector('button[aria-label="Đóng cài đặt"]')?.click();
        })()`
      );
      await sleep(500);
      await cdp.send('Target.closeTarget', { targetId: tabJ2.targetId });

      const tabJ2Reopen = await openTab(cdp, baseUrl, j2CtxId);
      await waitForAppReady(cdp, tabJ2Reopen.sessionId);
      await openScratchpad(cdp, tabJ2Reopen.sessionId);
      const j2Final = await readDurableScratchpads(cdp, tabJ2Reopen.sessionId);
      assert.deepEqual(j2Final, {
        ui: 'IMPORTANT new text',
        ls: 'IMPORTANT new text',
        idb: 'IMPORTANT new text',
      });
    } finally {
      try {
        await cdp.send('Target.disposeBrowserContext', { browserContextId: j2CtxId });
      } catch {
        // ignore dispose error
      }
    }

    // J3 (P1-R23-01): Deleted PNG conversation MUST NOT be resurrected by stale follow-up from Tab B
    const { browserContextId: j3CtxId } = await cdp.send('Target.createBrowserContext');
    try {
      const tabJ3A = await openTab(cdp, baseUrl, j3CtxId);
      await cdp.send('Target.activateTarget', { targetId: tabJ3A.targetId });
      await waitForAppReady(cdp, tabJ3A.sessionId);
      const pngJ3 = generateValidPng512(179);
      const pngJ3Url = `data:image/png;base64,${pngJ3.toString('base64')}`;
      const pngJ3Path = path.join(userDataDir, 'r24-j3-512.png');
      fs.writeFileSync(pngJ3Path, pngJ3);
      await attachAndSendPngInTutor(tabJ3A.sessionId, pngJ3Path, 'J3 shared PNG to delete');
      await waitForChatHistorySettled(tabJ3A.sessionId);

      // Tab B loads shared conversation before deletion
      const tabJ3B = await openTab(cdp, baseUrl, j3CtxId);
      await waitForAppReady(cdp, tabJ3B.sessionId);

      // Tab A deletes conversation
      await cdp.send('Target.activateTarget', { targetId: tabJ3A.targetId });
      await deleteActiveThreadViaTutorTab(tabJ3A.sessionId);
      await waitForChatHistorySettled(tabJ3A.sessionId);

      // Stale Tab B sends follow-up inside the deleted conversation
      await cdp.send('Target.activateTarget', { targetId: tabJ3B.targetId });
      await sendTextInTutor(tabJ3B.sessionId, 'J3 stale follow-up');
      await waitForChatHistorySettled(tabJ3B.sessionId);
      await cdp.send('Target.closeTarget', { targetId: tabJ3A.targetId });
      await cdp.send('Target.closeTarget', { targetId: tabJ3B.targetId });

      const tabJ3C = await openTab(cdp, baseUrl, j3CtxId);
      await cdp.send('Target.activateTarget', { targetId: tabJ3C.targetId });
      await waitForAppReady(cdp, tabJ3C.sessionId);
      const snapJ3 = await readChatOverlaySnapshot(tabJ3C.sessionId);
      assert.equal(snapJ3.chatMediaUrls.includes(pngJ3Url), false, 'J3: deleted PNG resurrected in chat_threads IDB');
      assert.equal(snapJ3.overlayMediaUrls.includes(pngJ3Url), false, 'J3: deleted PNG resurrected in overlay_threads IDB');
    } finally {
      try {
        await cdp.send('Target.disposeBrowserContext', { browserContextId: j3CtxId });
      } catch {
        // ignore dispose error
      }
    }

    // J4 (P1-R23-02): Clean Slate from stale Tab B MUST preserve Tab A's newer committed display name
    const { browserContextId: j4CtxId } = await cdp.send('Target.createBrowserContext');
    try {
      const tabJ4A = await openTab(cdp, baseUrl, j4CtxId);
      const tabJ4B = await openTab(cdp, baseUrl, j4CtxId);
      await waitForAppReady(cdp, tabJ4A.sessionId);
      await waitForAppReady(cdp, tabJ4B.sessionId);

      await cdp.send('Target.activateTarget', { targetId: tabJ4A.targetId });
      await cdp.evalInTab(
        tabJ4A.sessionId,
        `document.querySelector('button[aria-label="Cài đặt"]')?.click()`
      );
      await waitForSelector(cdp, tabJ4A.sessionId, '#settings-user-name', 8000);
      await cdp.evalInTab(
        tabJ4A.sessionId,
        `(() => {
          const input = document.querySelector('#settings-user-name');
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          setter.call(input, 'Preserve me');
          input.dispatchEvent(new Event('input', { bubbles: true }));
          document.querySelector('button[aria-label="Đóng cài đặt"]')?.click();
        })()`
      );
      const j4WaitA = Date.now() + 4000;
      while (Date.now() < j4WaitA) {
        const name = await cdp.evalInTab(
          tabJ4A.sessionId,
          `JSON.parse(localStorage.getItem('scholaros_state_v1') || '{}')?.settings?.userName || ''`
        );
        if (name === 'Preserve me') break;
        await sleep(100);
      }
      await sleep(300);
      await cdp.send('Target.closeTarget', { targetId: tabJ4A.targetId });

      // Stale Tab B performs Clean Slate via Settings -> Dữ liệu & Đồng bộ
      await cdp.send('Target.activateTarget', { targetId: tabJ4B.targetId });
      await openSettingsDataTab(tabJ4B.sessionId);
      await cdp.evalInTab(
        tabJ4B.sessionId,
        `Array.from(document.querySelectorAll('button')).find((b) => (b.textContent || '').includes('Đặt lại về 0 (Xóa dữ liệu học tập cũ)'))?.click()`
      );
      await sleep(100);
      await cdp.evalInTab(
        tabJ4B.sessionId,
        `Array.from(document.querySelectorAll('button')).find((b) => (b.textContent || '').includes('Xác nhận đặt lại về 0'))?.click()`
      );
      await sleep(600);
      await cdp.send('Target.closeTarget', { targetId: tabJ4B.targetId });

      const tabJ4C = await openTab(cdp, baseUrl, j4CtxId);
      await waitForAppReady(cdp, tabJ4C.sessionId);
      const j4Check = await cdp.evalInTab(
        tabJ4C.sessionId,
        `(async () => {
          const ls = JSON.parse(localStorage.getItem('scholaros_state_v1') || '{}');
          const idb = await new Promise((resolve) => {
            const req = indexedDB.open('ScholarOSDB', 1);
            req.onsuccess = () => {
              const g = req.result.transaction('snapshots', 'readonly').objectStore('snapshots').get('primary');
              g.onsuccess = () => { req.result.close(); resolve(g.result || null); };
              g.onerror = () => { req.result.close(); resolve(null); };
            };
            req.onerror = () => resolve(null);
          });
          return {
            lsName: ls?.settings?.userName ?? null,
            idbName: idb?.settings?.userName ?? null,
            idbScratch: idb?.scratchpad ?? null,
          };
        })()`
      );
      assert.deepEqual(j4Check, {
        lsName: 'Preserve me',
        idbName: 'Preserve me',
        idbScratch: '',
      });
    } finally {
      try {
        await cdp.send('Target.disposeBrowserContext', { browserContextId: j4CtxId });
      } catch {
        // ignore dispose error
      }
    }

    console.log(
      '[test:chromium-autosave] PASS — Mounted Chromium verified Parts A–I plus Part J (P0-R23-01 generation-scoped tombstones preserve restored G2 PNG, P0-R23-02 single ScholarOSDB tx abort heals cleanly without reverting scratchpad, P1-R23-01 deleted PNG is never resurrected by stale follow-up, and P1-R23-02 Clean Slate from stale tab preserves newer durable settings).'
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

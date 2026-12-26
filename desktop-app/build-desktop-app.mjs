import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = 'C:\\Users\\LAPTOP\\.gemini\\antigravity\\scratch\\scholaros-hq';
const CLIENT_DIR = path.join(REPO_ROOT, 'app', 'client');
const DIST_SRC = path.join(CLIENT_DIR, 'dist');
const SERVER_SRC = path.join(REPO_ROOT, 'app', 'legacy-server', 'server.ts');
const RUNTIME_DIR = path.join(CLIENT_DIR, '.desktop-runtime');
const DIST_DST = path.join(RUNTIME_DIR, 'dist');
const SERVER_DST = path.join(RUNTIME_DIR, 'server.ts');
const DESKTOP_DIR = path.join(REPO_ROOT, 'desktop-app');
const ICO_SRC_PNG = path.join(CLIENT_DIR, 'public', 'pwa-192x192.png');
const ICO_DST = path.join(DESKTOP_DIR, 'ScholarOS.ico');

if (!fs.existsSync(path.join(DIST_SRC, 'index.html'))) {
  throw new Error(`Missing built dist at ${DIST_SRC}. Run "npm run build" in app/client first.`);
}
if (!fs.existsSync(SERVER_SRC)) {
  throw new Error(`Missing server source at ${SERVER_SRC}`);
}

fs.mkdirSync(DESKTOP_DIR, { recursive: true });
fs.mkdirSync(RUNTIME_DIR, { recursive: true });

// 1. Copy production dist snapshot so Desktop app stays independent of dev/build rebuilds
fs.rmSync(DIST_DST, { recursive: true, force: true });
fs.cpSync(DIST_SRC, DIST_DST, { recursive: true });

// 2. Copy server.ts into app/client/.desktop-runtime (auto-resolves app/client/node_modules)
//    Bind strictly to 127.0.0.1 for local desktop security (no Windows Firewall prompt).
const rawServer = fs.readFileSync(SERVER_SRC, 'utf8');
const listenNeedle = "app.listen(PORT, '0.0.0.0', () => {";
const listenReplacement = "app.listen(PORT, process.env.SCHOLAROS_HOST || '127.0.0.1', () => {";
if (!rawServer.includes(listenNeedle)) {
  throw new Error('Could not find app.listen bind line in server.ts');
}
const patchedServer = rawServer
  .replace(listenNeedle, listenReplacement)
  .replace(
    'console.log(`ScholarOS server running on http://0.0.0.0:${PORT}`);',
    "console.log(`ScholarOS desktop server running on http://${process.env.SCHOLAROS_HOST || '127.0.0.1'}:${PORT}`);"
  );
fs.writeFileSync(SERVER_DST, patchedServer, 'utf8');

// 3. Build multi-size ICO? Use PNG-in-ICO with 192x192 fallback first (multi-res upgraded by Make-Ico.ps1)
const pngBuf = fs.readFileSync(ICO_SRC_PNG);
if (pngBuf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
  throw new Error('Invalid PNG source for icon');
}
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type: ICO
header.writeUInt16LE(1, 4); // count: 1 image (Make-Ico.ps1 can embed 256/64/48/32/16 if needed)
const entry = Buffer.alloc(16);
entry.writeUInt8(192, 0); // width
entry.writeUInt8(192, 1); // height
entry.writeUInt8(0, 2);   // color count
entry.writeUInt8(0, 3);   // reserved
entry.writeUInt16LE(1, 4); // planes
entry.writeUInt16LE(32, 6); // bit count
entry.writeUInt32LE(pngBuf.length, 8);
entry.writeUInt32LE(6 + 16, 12);
if (!fs.existsSync(ICO_DST)) {
  fs.writeFileSync(ICO_DST, Buffer.concat([header, entry, pngBuf]));
}

console.log(
  JSON.stringify(
    {
      ok: true,
      runtimeDir: RUNTIME_DIR,
      distFiles: fs.readdirSync(path.join(DIST_DST, 'assets')).length,
      serverPatched: true,
      icoPath: ICO_DST,
    },
    null,
    2
  )
);

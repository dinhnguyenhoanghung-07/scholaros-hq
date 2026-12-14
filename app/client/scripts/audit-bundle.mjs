import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const RAW_BUDGET = 850 * 1024; // 850 KiB
const GZIP_BUDGET = 250 * 1024; // 250 KiB

const distDir = path.resolve(import.meta.dirname, '..', 'dist');
const indexHtmlPath = path.join(distDir, 'index.html');

if (!fs.existsSync(indexHtmlPath)) {
  console.error('[audit:bundle] dist/index.html not found. Run npm run build first.');
  process.exit(1);
}

function measureFiles(relPaths) {
  let totalRaw = 0;
  let totalGzip = 0;
  const rows = [];
  for (const rel of relPaths) {
    const cleanRel = rel.replace(/^\/+/, '');
    const full = path.join(distDir, cleanRel);
    if (!fs.existsSync(full)) {
      console.warn(`[audit:bundle] Warning: referenced asset missing on disk: ${rel}`);
      continue;
    }
    const buf = fs.readFileSync(full);
    const gzip = zlib.gzipSync(buf, { level: 9 }).length;
    totalRaw += buf.length;
    totalGzip += gzip;
    rows.push({ file: cleanRel, raw: buf.length, gzip, code: buf.toString('utf8') });
  }
  rows.sort((a, b) => b.raw - a.raw);
  return { totalRaw, totalGzip, rows };
}

function extractStaticAssetImports(jsCode, currentRel) {
  const dir = path.posix.dirname(currentRel.replace(/\\/g, '/'));
  const found = [];
  const staticImportRe = /(?:from\s*["']|import\s*["'])(\.[^"']+\.js)["']/g;
  for (const m of jsCode.matchAll(staticImportRe)) {
    const target = path.posix.normalize(path.posix.join(dir, m[1]));
    found.push(target);
  }
  return found;
}

const html = fs.readFileSync(indexHtmlPath, 'utf8');
const entryPaths = new Set();

for (const m of html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+\.js(?:\?[^"']*)?)["']/gi)) {
  entryPaths.add(m[1].split('?')[0].replace(/^\/+/, ''));
}
for (const m of html.matchAll(/<link\b[^>]*rel=["']modulepreload["'][^>]*\bhref=["']([^"']+\.js(?:\?[^"']*)?)["']/gi)) {
  entryPaths.add(m[1].split('?')[0].replace(/^\/+/, ''));
}

const entryClosure = measureFiles(entryPaths);
console.log('\n[audit:bundle] Entry + modulepreload JS closure:');
for (const r of entryClosure.rows) {
  console.log(
    `  - ${r.file.padEnd(44)} ${(r.raw / 1024).toFixed(1).padStart(8)} KB raw | ${(r.gzip / 1024).toFixed(1).padStart(7)} KB gzip`
  );
}
console.log(
  `[audit:bundle] ENTRY TOTAL: ${(entryClosure.totalRaw / 1024).toFixed(1)} KB raw (${entryClosure.totalRaw} B) | ${(entryClosure.totalGzip / 1024).toFixed(1)} KB gzip (${entryClosure.totalGzip} B)`
);

// Traverse full cold-boot closure including StorageBoot's immediate App dynamic import + all static ESM edges
const fullBootSet = new Set(entryPaths);
const assetsDir = path.join(distDir, 'assets');
if (fs.existsSync(assetsDir)) {
  for (const fname of fs.readdirSync(assetsDir)) {
    if (/^App-[^/\\]+\.js$/i.test(fname)) {
      fullBootSet.add(`assets/${fname}`);
    }
  }
}

const queue = [...fullBootSet];
const visited = new Set();
while (queue.length > 0) {
  const rel = queue.shift();
  if (!rel || visited.has(rel)) continue;
  visited.add(rel);
  const full = path.join(distDir, rel);
  if (!fs.existsSync(full)) continue;
  const code = fs.readFileSync(full, 'utf8');
  for (const dep of extractStaticAssetImports(code, rel)) {
    if (!fullBootSet.has(dep)) {
      fullBootSet.add(dep);
      queue.push(dep);
    }
  }
}

const fullClosure = measureFiles(visited);
console.log('\n[audit:bundle] Full Cold-Boot Transitive Closure (Entry + App + static imports):');
for (const r of fullClosure.rows) {
  console.log(
    `  - ${r.file.padEnd(44)} ${(r.raw / 1024).toFixed(1).padStart(8)} KB raw | ${(r.gzip / 1024).toFixed(1).padStart(7)} KB gzip`
  );
}
console.log(
  `[audit:bundle] FULL COLD-BOOT TOTAL: ${(fullClosure.totalRaw / 1024).toFixed(1)} KB raw (${fullClosure.totalRaw} B) | ${(fullClosure.totalGzip / 1024).toFixed(1)} KB gzip (${fullClosure.totalGzip} B)`
);

const strict = process.argv.includes('--strict');
if (fullClosure.totalRaw > RAW_BUDGET || fullClosure.totalGzip > GZIP_BUDGET) {
  const msg = `[audit:bundle] Full Cold-Boot above Sprint 6 budget (<= 850.0 KB raw / <= 250.0 KB gzip).`;
  if (strict) {
    console.error(msg);
    process.exit(1);
  } else {
    console.warn(`${msg} (report-only mode)`);
  }
} else {
  console.log('[audit:bundle] PASS — Full Cold-Boot Closure is within <= 850 KB raw / <= 250 KB gzip budget!');
}

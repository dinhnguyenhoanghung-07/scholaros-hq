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

const html = fs.readFileSync(indexHtmlPath, 'utf8');
const assetPaths = new Set();

for (const m of html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+\.js(?:\?[^"']*)?)["']/gi)) {
  assetPaths.add(m[1].split('?')[0]);
}
for (const m of html.matchAll(/<link\b[^>]*rel=["']modulepreload["'][^>]*\bhref=["']([^"']+\.js(?:\?[^"']*)?)["']/gi)) {
  assetPaths.add(m[1].split('?')[0]);
}

let totalRaw = 0;
let totalGzip = 0;
const rows = [];

for (const rel of assetPaths) {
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
  rows.push({ file: cleanRel, raw: buf.length, gzip });
}

rows.sort((a, b) => b.raw - a.raw);
console.log('\n[audit:bundle] Cold startup JS closure (entry + modulepreload):');
for (const r of rows) {
  console.log(
    `  - ${r.file.padEnd(44)} ${(r.raw / 1024).toFixed(1).padStart(8)} KB raw | ${(r.gzip / 1024).toFixed(1).padStart(7)} KB gzip`
  );
}
console.log(
  `[audit:bundle] TOTAL: ${(totalRaw / 1024).toFixed(1)} KB raw (${totalRaw} B) | ${(totalGzip / 1024).toFixed(1)} KB gzip (${totalGzip} B)`
);

const strict = process.argv.includes('--strict');
if (totalRaw > RAW_BUDGET || totalGzip > GZIP_BUDGET) {
  const msg = `[audit:bundle] Above Sprint 6 target (<= 850.0 KB raw / <= 250.0 KB gzip).`;
  if (strict) {
    console.error(msg);
    process.exit(1);
  } else {
    console.warn(`${msg} (report-only mode in current release)`);
  }
} else {
  console.log('[audit:bundle] PASS within Sprint 6 startup budget.');
}

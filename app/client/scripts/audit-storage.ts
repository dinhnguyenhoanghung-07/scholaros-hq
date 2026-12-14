import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SRC_ROOT = path.resolve(__dirname, '../src');

const ALLOWLISTED_STORAGE_PATH_SNIPPETS = [
  '/src/storage/',
  '/src/utils/storage.ts',
  '/src/utils/sessionPersistence.ts',
  '/src/utils/moodTheme.ts',
  '/src/utils/audio.ts',
  '/src/utils/celebration.ts',
  '/src/utils/notifications.ts',
  '/src/utils/privacyLock.ts',
  '/src/utils/tutorOverlayStore.ts',
  '/src/utils/chatStorage.ts',
  '/src/utils/backupStorage.ts',
  '/src/utils/subjectsStorage.ts',
  '/src/utils/subjectGoalProgress.ts',
  '/src/utils/progressV3Storage.ts',
  '/src/utils/companionStorage.ts',
  '/src/utils/customStudyPackStorage.ts',
  '/src/utils/developmentProgressStorage.ts',
  '/src/utils/holisticFeedbackStorage.ts',
  '/src/utils/plannerToolsStorage.ts',
  '/src/utils/regionCaptureHistoryStorage.ts',
  '/src/utils/illustrationHistoryStorage.ts',
  '/src/utils/musicHistoryStorage.ts',
  '/src/utils/tutorPreferences.ts',
  '/src/utils/tutorMemoryStorage.ts',
  '/src/data/dailyMicroSparks.ts',
];

function walkFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) {
      out.push(full);
    }
  }
  return out;
}

function isAllowlistedAdapter(absPath: string): boolean {
  const norm = absPath.replace(/\\/g, '/');
  if (/\/src\/utils\/.*Storage\.ts$/i.test(norm)) return true;
  return ALLOWLISTED_STORAGE_PATH_SNIPPETS.some((s) => norm.includes(s));
}

function isEnclosedInTryCatch(source: string, matchIndex: number): boolean {
  const windowBefore = source.slice(Math.max(0, matchIndex - 1500), matchIndex);
  const lastTry = windowBefore.lastIndexOf('try');
  if (lastTry === -1) return false;
  const between = windowBefore.slice(lastTry);
  return !/\bcatch\b/.test(between);
}

function main(): void {
  const files = walkFiles(SRC_ROOT);
  const writeRe = /\blocalStorage\.(setItem|removeItem|clear)\s*\(/g;

  let adapterWrites = 0;
  let guardedUiWrites = 0;
  const violations: Array<{ file: string; line: number; call: string }> = [];

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const adapter = isAllowlistedAdapter(file);
    for (const m of content.matchAll(writeRe)) {
      const idx = m.index ?? 0;
      if (adapter) {
        adapterWrites += 1;
        continue;
      }
      if (isEnclosedInTryCatch(content, idx)) {
        guardedUiWrites += 1;
        continue;
      }
      const line = content.slice(0, idx).split(/\r?\n/).length;
      violations.push({
        file: path.relative(SRC_ROOT, file).replace(/\\/g, '/'),
        line,
        call: m[0],
      });
    }
  }

  if (violations.length > 0) {
    console.error('[audit:storage] Unguarded direct localStorage writes found outside storage adapters:');
    for (const v of violations) {
      console.error(`  - src/${v.file}:${v.line} -> ${v.call}`);
    }
    process.exit(1);
  }

  console.log(
    `[audit:storage] PASS — Scanned ${files.length} files (${adapterWrites} adapter writes, ${guardedUiWrites} try/catch-guarded UI writes, 0 unguarded writes).`
  );
}

main();

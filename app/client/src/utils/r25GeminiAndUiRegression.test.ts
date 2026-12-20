import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  GEMINI_MODELS,
  getAIModelDefinition,
  getGeminiModelShortLabel,
  normalizeGeminiModelId,
} from '../types';
import {
  DEVELOPMENT_PROGRESS_STORAGE_KEY,
  createDefaultDevelopmentProgressV1,
  loadDevelopmentProgressSafe,
  saveDevelopmentProgress,
} from './developmentProgressStorage';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SRC_DIR = path.resolve(__dirname, '..');

function installMockLocalStorage(seed: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(seed));
  const mockWindow = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => store.clear(),
    },
    dispatchEvent: () => true,
  };
  (globalThis as unknown as { window?: unknown }).window = mockWindow;
  (globalThis as unknown as { CustomEvent?: unknown }).CustomEvent = class {
    type: string;
    constructor(type: string) {
      this.type = type;
    }
  };
  return store;
}

test('R25: Gemini Helium replaces Hydrogen with seamless legacy migration', () => {
  const ids = GEMINI_MODELS.map((m) => m.id);
  assert.ok(ids.includes('gemini-helium'), 'GEMINI_MODELS must include gemini-helium');
  assert.ok(!ids.includes('gemini-4-hydrogen' as never), 'gemini-4-hydrogen should be retired from picker');

  assert.equal(normalizeGeminiModelId('gemini-helium'), 'gemini-helium');
  assert.equal(normalizeGeminiModelId('gemini-4-hydrogen'), 'gemini-helium');
  assert.equal(normalizeGeminiModelId('gemini-4-argon'), 'gemini-helium');
  assert.equal(normalizeGeminiModelId('gemini-4-helium'), 'gemini-helium');
  assert.equal(normalizeGeminiModelId('gemini-4-neon'), 'gemini-4-neon');
  assert.equal(normalizeGeminiModelId('gemini-4-carbon'), 'gemini-4-carbon');
  assert.equal(normalizeGeminiModelId('auto'), 'auto');

  assert.equal(getGeminiModelShortLabel('gemini-helium'), 'Helium');
  assert.equal(getGeminiModelShortLabel('gemini-4-hydrogen'), 'Helium');
  assert.equal(getAIModelDefinition('gemini-4-hydrogen').id, 'gemini-helium');
});

test('R25: Holistic corrupted progress can be safely backed up and unlocked', () => {
  const corruptPayload = '{"schemaVersion":0,"broken":true}';
  const store = installMockLocalStorage({
    [DEVELOPMENT_PROGRESS_STORAGE_KEY]: corruptPayload,
  });

  const before = loadDevelopmentProgressSafe();
  assert.equal(before.corruptedRaw, corruptPayload);
  assert.equal(saveDevelopmentProgress(createDefaultDevelopmentProgressV1()), false);

  const recovered = saveDevelopmentProgress(createDefaultDevelopmentProgressV1(), {
    allowOverwriteCorruption: true,
  });
  assert.equal(recovered, true);
  assert.equal(store.get(`${DEVELOPMENT_PROGRESS_STORAGE_KEY}_corrupt_backup`), corruptPayload);

  const after = loadDevelopmentProgressSafe();
  assert.equal(after.corruptedRaw, null);
  assert.equal(after.state.schemaVersion, 1);
});

test('R25: React 19.0/19.1 safety (no useEffectEvent) & Công cụ menu desktop positioning', () => {
  const drawerSrc = fs.readFileSync(path.join(SRC_DIR, 'components', 'GlobalTutorDrawer.tsx'), 'utf8');
  const workspaceSrc = fs.readFileSync(path.join(SRC_DIR, 'components', 'TutorWorkspace.tsx'), 'utf8');
  const toeicSrc = fs.readFileSync(path.join(SRC_DIR, 'components', 'toeic', 'ToeicListeningStudio.tsx'), 'utf8');

  const effectEventUsage = /import\s*\{[^}]*\buseEffectEvent\b|\buseEffectEvent\s*\(/;
  assert.ok(!effectEventUsage.test(drawerSrc), 'GlobalTutorDrawer must not depend on React 19.2 useEffectEvent');
  assert.ok(!effectEventUsage.test(toeicSrc), 'ToeicListeningStudio must not depend on React 19.2 useEffectEvent');

  assert.ok(
    drawerSrc.includes('fixed inset-x-0 bottom-0 sm:absolute sm:inset-x-auto sm:bottom-full'),
    'GlobalTutorDrawer + Công cụ menu must use sm:absolute on desktop so it does not render offscreen above y=0'
  );
  assert.ok(
    workspaceSrc.includes('fixed inset-x-0 bottom-0 sm:absolute sm:inset-x-auto sm:bottom-full'),
    'TutorWorkspace + Công cụ menu must use sm:absolute on desktop so it does not render offscreen above y=0'
  );
});

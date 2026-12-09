// Persistent IndexedDB storage for 8K Cinematic Knowledge Tree AI artwork (stage_1..stage_6)
// Strictly opt-in: only populated when the user explicitly clicks "✨ Ảnh 8K (AI)".

export interface SavedTreeArtRecord {
  key: string; // 'stage_1' .. 'stage_6'
  stageNumber: 1 | 2 | 3 | 4 | 5 | 6;
  imageUrl: string;
  prompt: string;
  model: string;
  resolution?: '1K' | '2K' | '4K' | '8K';
  createdAt: string;
  updatedAt: string;
}

const DB_NAME = 'scholaros_tree_art_db';
const DB_VERSION = 1;
const STORE_NAME = 'tree_art';

const memoryFallback = new Map<string, SavedTreeArtRecord>();

export function getTreeArtKey(stageNumber: 1 | 2 | 3 | 4 | 5 | 6): string {
  return `stage_${stageNumber}`;
}

function openTreeArtDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function getTreeArt(
  stageNumber: 1 | 2 | 3 | 4 | 5 | 6
): Promise<SavedTreeArtRecord | null> {
  const key = getTreeArtKey(stageNumber);
  const db = await openTreeArtDb();
  if (!db) {
    return memoryFallback.get(key) ?? null;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        const rec = req.result as SavedTreeArtRecord | undefined;
        resolve(rec ?? memoryFallback.get(key) ?? null);
      };
      req.onerror = () => resolve(memoryFallback.get(key) ?? null);
    } catch {
      resolve(memoryFallback.get(key) ?? null);
    }
  });
}

export async function listAllTreeArt(): Promise<Record<number, SavedTreeArtRecord>> {
  const out: Record<number, SavedTreeArtRecord> = {};
  for (const rec of memoryFallback.values()) {
    out[rec.stageNumber] = rec;
  }
  const db = await openTreeArtDb();
  if (!db) return out;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = (req.result as SavedTreeArtRecord[] | undefined) || [];
        for (const rec of rows) {
          if (rec && rec.stageNumber >= 1 && rec.stageNumber <= 6 && rec.imageUrl) {
            out[rec.stageNumber] = rec;
            memoryFallback.set(rec.key, rec);
          }
        }
        resolve(out);
      };
      req.onerror = () => resolve(out);
    } catch {
      resolve(out);
    }
  });
}

export async function saveTreeArt(
  stageNumber: 1 | 2 | 3 | 4 | 5 | 6,
  imageUrl: string,
  prompt: string,
  model = 'gemini-nano-banana-3',
  resolution?: '1K' | '2K' | '4K' | '8K'
): Promise<SavedTreeArtRecord> {
  const now = new Date().toISOString();
  const key = getTreeArtKey(stageNumber);
  const existing = memoryFallback.get(key);
  const record: SavedTreeArtRecord = {
    key,
    stageNumber,
    imageUrl,
    prompt,
    model,
    resolution,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
  memoryFallback.set(key, record);

  const db = await openTreeArtDb();
  if (!db) return record;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(record);
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => resolve(record);
    } catch {
      resolve(record);
    }
  });
}

export async function deleteTreeArt(stageNumber: 1 | 2 | 3 | 4 | 5 | 6): Promise<void> {
  const key = getTreeArtKey(stageNumber);
  memoryFallback.delete(key);
  const db = await openTreeArtDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function buildKnowledgeTree8KPrompt(stageNumber: 1 | 2 | 3 | 4 | 5 | 6): string {
  const sharedVista =
    'overlooking a vast breathtaking alpine valley far below filled with a slow-drifting sea of white clouds, winding sunlit rivers reflecting warm golden-amber light, and towering snow-capped alpine mountain peaks on the distant horizon, golden hour sunset dramatic cinematic lighting, volumetric sunbeams, ultra-realistic 8K landscape photography, crisp natural detail, no text, no watermark, no frame';

  switch (stageNumber) {
    case 1:
      return `Wide low-angle photorealistic cinematic photograph of a rugged dramatic mountain cliff peak at golden hour: nestled in a mossy dark-earth crevice between weathered angular cliff boulders covered in lush emerald moss sits a single glossy oak acorn sprouting its first tender green oak shoot with a glistening morning dewdrop catching golden sunbeams, ${sharedVista}.`;
    case 2:
      return `Wide low-angle photorealistic cinematic photograph on a dramatic rugged mountain cliff peak at golden hour: a resilient young oak sapling with fresh lobed emerald-green oak leaves rising gracefully out of a crevice between weathered cliff boulders draped in emerald moss, swaying gently in mountain air, ${sharedVista}.`;
    case 3:
      return `Wide low-angle photorealistic cinematic photograph on a rugged mountain cliff edge at golden hour: a sturdy young cliffside oak tree with woody bark and first exposed roots gripping weathered mossy boulders, layered rich green oak foliage catching warm golden sunset rays, ${sharedVista}.`;
    case 4:
      return `Wide low-angle photorealistic cinematic photograph looking up at a stately mature oak tree standing proudly on the edge of a steep rugged mountain cliff, strong gnarled roots clasping weathered boulders covered in emerald moss, wide dense oak canopy pierced by diagonal golden sunset rays, ${sharedVista}.`;
    case 5:
      return `Wide low-angle photorealistic cinematic photograph looking up at a grand towering oak tree standing majestically atop a sheer mountain cliff peak, thick furrowed moss-covered bark and powerful weathered roots anchoring into emerald-moss cliff boulders, expansive lush oak crown with subtle pale blossoms glowing in golden hour sunbeams, ${sharedVista}.`;
    case 6:
    default:
      return `Dramatic wide low-angle photograph looking up from below at a colossal monumental thousand-year-old ancient oak tree standing majestically atop a steep rugged mountain cliff peak, massive gnarled twisted roots gripping tightly over weathered layered cliff boulders, thick deeply fissured ancient bark blanketed in vibrant emerald green moss, sprawling dense oak canopy pierced by radiant golden-hour sunset volumetric god-rays, ${sharedVista}.`;
  }
}

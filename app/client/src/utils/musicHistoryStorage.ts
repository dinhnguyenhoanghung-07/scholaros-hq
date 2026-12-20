export type MusicTrackMode = 'full' | 'clip';

export interface MusicTrackRecord {
  id: string;
  title: string;
  prompt: string;
  mode: MusicTrackMode;
  model: string;
  instrumentalOnly: boolean;
  audioBase64: string;
  mimeType: string;
  description?: string;
  interactionId?: string;
  source?: 'focus' | 'tutor';
  createdAt: number;
}

export type SaveMusicTrackInput = Omit<MusicTrackRecord, 'id' | 'createdAt'> & {
  id?: string;
  createdAt?: number;
};

const DB_NAME = 'scholaros_music_db';
const DB_VERSION = 1;
const STORE_NAME = 'tracks';

export const MUSIC_LIBRARY_UPDATED_EVENT = 'scholaros:music-updated';
export const OPEN_FOCUS_MUSIC_EVENT = 'scholaros:open-focus-music';

// Fallback in-memory storage ONLY when browser IndexedDB is unavailable (never uses localStorage).
let memoryFallbackTracks: MusicTrackRecord[] = [];
let dbPromise: Promise<IDBDatabase | null> | null = null;

function isIndexedDBAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function dispatchMusicUpdated(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(MUSIC_LIBRARY_UPDATED_EVENT));
  } catch {
    // ignore dispatch failure
  }
}

function openMusicDB(): Promise<IDBDatabase | null> {
  if (!isIndexedDBAvailable()) {
    return Promise.resolve(null);
  }
  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('createdAt', 'createdAt', { unique: false });
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };

      request.onerror = () => {
        dbPromise = null;
        resolve(null);
      };

      request.onblocked = () => {
        dbPromise = null;
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

function generateTrackId(): string {
  return `lyria_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function saveMusicTrack(input: SaveMusicTrackInput): Promise<MusicTrackRecord> {
  const cleanTitle = (input.title || '').trim() || 'Bản nhạc học tập Lyria 4';
  const record: MusicTrackRecord = {
    id: input.id || generateTrackId(),
    title: cleanTitle.slice(0, 120),
    prompt: (input.prompt || '').trim(),
    mode: input.mode === 'clip' ? 'clip' : 'full',
    model: input.model || (input.mode === 'clip' ? 'lyria-3-clip-preview' : 'lyria-4'),
    instrumentalOnly: input.instrumentalOnly !== false,
    audioBase64: input.audioBase64,
    mimeType: input.mimeType || 'audio/mpeg',
    description: input.description?.trim() || undefined,
    interactionId: input.interactionId,
    source: input.source,
    createdAt: typeof input.createdAt === 'number' ? input.createdAt : Date.now(),
  };

  const db = await openMusicDB();
  if (!db) {
    memoryFallbackTracks = [record, ...memoryFallbackTracks.filter((t) => t.id !== record.id)];
    dispatchMusicUpdated();
    return record;
  }

  await new Promise<void>((resolve, reject) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Không thể lưu bản nhạc vào IndexedDB'));
      tx.onabort = () => reject(tx.error || new Error('Giao dịch lưu nhạc bị hủy'));
    } catch (err) {
      reject(err);
    }
  });

  dispatchMusicUpdated();
  return record;
}

export async function listMusicTracks(): Promise<MusicTrackRecord[]> {
  const db = await openMusicDB();
  if (!db) {
    return [...memoryFallbackTracks].sort((a, b) => b.createdAt - a.createdAt);
  }

  return new Promise<MusicTrackRecord[]>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? (req.result as MusicTrackRecord[]) : [];
        rows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        resolve(rows);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function deleteMusicTrack(id: string): Promise<void> {
  if (!id) return;
  const db = await openMusicDB();
  if (!db) {
    memoryFallbackTracks = memoryFallbackTracks.filter((t) => t.id !== id);
    dispatchMusicUpdated();
    return;
  }

  await new Promise<void>((resolve, reject) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Không thể xóa bản nhạc khỏi IndexedDB'));
      tx.onabort = () => reject(tx.error || new Error('Giao dịch xóa nhạc bị hủy'));
    } catch (err) {
      reject(err);
    }
  });

  dispatchMusicUpdated();
}

export function subscribeMusicLibrary(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => listener();
  window.addEventListener(MUSIC_LIBRARY_UPDATED_EVENT, handler);
  return () => window.removeEventListener(MUSIC_LIBRARY_UPDATED_EVENT, handler);
}

export function requestOpenFocusMusic(trackId?: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(
      new CustomEvent(OPEN_FOCUS_MUSIC_EVENT, {
        detail: { trackId },
      })
    );
  } catch {
    // ignore
  }
}

export function audioBase64ToBlob(audioBase64: string, mimeType = 'audio/mpeg'): Blob {
  const cleanB64 = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
  const byteChars = atob(cleanB64);
  const byteNumbers = new Uint8Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i += 1) {
    byteNumbers[i] = byteChars.charCodeAt(i);
  }
  return new Blob([byteNumbers], { type: mimeType || 'audio/mpeg' });
}

export function createAudioBlobUrl(audioBase64: string, mimeType = 'audio/mpeg'): string {
  try {
    const blob = audioBase64ToBlob(audioBase64, mimeType);
    return URL.createObjectURL(blob);
  } catch {
    const cleanB64 = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
    return `data:${mimeType || 'audio/mpeg'};base64,${cleanB64}`;
  }
}

export function estimateAudioSizeLabel(audioBase64: string): string {
  if (!audioBase64) return '';
  const bytes = Math.floor((audioBase64.length * 3) / 4);
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function downloadMusicTrack(
  track: Pick<MusicTrackRecord, 'title' | 'audioBase64' | 'mimeType' | 'mode'> & { model?: string }
): void {
  if (typeof window === 'undefined' || !track.audioBase64) return;
  const mime = track.mimeType || 'audio/mpeg';
  const ext = mime.includes('wav') ? 'wav' : mime.includes('ogg') ? 'ogg' : 'mp3';
  const slug = (track.title || 'lyria-study-music')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const fileName = `${slug || 'lyria-study-music'}-${track.mode === 'clip' ? '30s' : track.model === 'lyria-3.5' ? 'lyria35' : 'lyria4'}.${ext}`;

  const blob = audioBase64ToBlob(track.audioBase64, mime);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

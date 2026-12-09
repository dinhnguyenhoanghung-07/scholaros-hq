const DB_NAME = 'scholaros_voice_audio_db';
const DB_VERSION = 1;
const STORE_NAME = 'recordings';
export const MAX_STORED_VOICE_CLIPS = 10;

export interface StoredVoiceAudioRecord {
  turnId: string;
  sessionId: string;
  blob: Blob;
  mimeType: string;
  durationSeconds: number;
  createdAt: number;
}

function isIndexedDbSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openVoiceAudioDb(): Promise<IDBDatabase | null> {
  if (!isIndexedDbSupported()) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'turnId' });
          store.createIndex('createdAt', 'createdAt', { unique: false });
          store.createIndex('sessionId', 'sessionId', { unique: false });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
    tx.onabort = () => resolve();
  });
}

/**
 * Persists a user's voice recording Blob in IndexedDB (`scholaros_voice_audio_db`)
 * and automatically prunes older recordings to keep at most the 10 most recent turns.
 */
export async function saveVoiceTurnAudio(
  turnId: string,
  sessionId: string,
  blob: Blob,
  durationSeconds: number
): Promise<boolean> {
  const db = await openVoiceAudioDb();
  if (!db) return false;

  try {
    const record: StoredVoiceAudioRecord = {
      turnId,
      sessionId,
      blob,
      mimeType: blob.type || 'audio/webm',
      durationSeconds: Math.max(1, Math.round(durationSeconds || 1)),
      createdAt: Date.now(),
    };

    const writeTx = db.transaction(STORE_NAME, 'readwrite');
    writeTx.objectStore(STORE_NAME).put(record);
    await txDone(writeTx);

    // Prune oldest records if exceeding MAX_STORED_VOICE_CLIPS (10)
    await pruneExcessVoiceAudios(db, MAX_STORED_VOICE_CLIPS);
    return true;
  } catch {
    return false;
  } finally {
    db.close();
  }
}

async function pruneExcessVoiceAudios(db: IDBDatabase, maxCount: number): Promise<void> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const all = (req.result || []) as StoredVoiceAudioRecord[];
        if (all.length > maxCount) {
          all.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
          const toDelete = all.slice(maxCount);
          for (const item of toDelete) {
            store.delete(item.turnId);
          }
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * Loads a recorded audio Blob for a specific voice turn from IndexedDB.
 */
export async function getVoiceTurnAudio(turnId: string): Promise<Blob | null> {
  if (!turnId) return null;
  const db = await openVoiceAudioDb();
  if (!db) return null;

  try {
    return await new Promise<Blob | null>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(turnId);
      req.onsuccess = () => {
        const rec = req.result as StoredVoiceAudioRecord | undefined;
        resolve(rec && rec.blob instanceof Blob ? rec.blob : null);
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  } finally {
    db.close();
  }
}

/**
 * Returns the list of turn IDs that currently have an audio clip persisted in IndexedDB.
 */
export async function listStoredVoiceTurnIds(): Promise<string[]> {
  const db = await openVoiceAudioDb();
  if (!db) return [];

  try {
    return await new Promise<string[]>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAllKeys();
      req.onsuccess = () => {
        const keys = Array.isArray(req.result)
          ? req.result.filter((k): k is string => typeof k === 'string')
          : [];
        resolve(keys);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  } finally {
    db.close();
  }
}

/**
 * Deletes all stored audio clips belonging to a deleted voice practice session.
 */
export async function deleteVoiceSessionAudios(sessionId: string): Promise<void> {
  if (!sessionId) return;
  const db = await openVoiceAudioDb();
  if (!db) return;

  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const all = (req.result || []) as StoredVoiceAudioRecord[];
        for (const item of all) {
          if (item.sessionId === sessionId) {
            store.delete(item.turnId);
          }
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    });
  } catch {
    // Ignore cleanup errors
  } finally {
    db.close();
  }
}

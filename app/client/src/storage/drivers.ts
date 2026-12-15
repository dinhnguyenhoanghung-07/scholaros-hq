import {
  CORE_DB_NAME,
  CORE_DB_VERSION,
  CORE_STORE_NAMES,
  CoreDomainStoreName,
  CoreStoreName,
  GenerationMeta,
  MediaBlobRecord,
  QuarantineRecord,
  STORAGE_SCHEMA_VERSION,
  StorageDriver,
} from './contracts';

function cloneValue<T>(v: T): T {
  if (v === undefined || v === null) return v;
  try {
    return structuredClone(v);
  } catch {
    return JSON.parse(JSON.stringify(v)) as T;
  }
}

export async function sha256Hex(text: string): Promise<string> {
  if (typeof globalThis.crypto?.subtle !== 'undefined') {
    const enc = new TextEncoder().encode(text);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback hash when subtle crypto is absent in test environment
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export class MemoryStorageDriver implements StorageDriver {
  readonly kind = 'memory' as const;
  private stores = new Map<CoreStoreName, Map<string, unknown>>();
  failNextAtomicSwitch = false;

  constructor() {
    for (const s of CORE_STORE_NAMES) {
      this.stores.set(s, new Map());
    }
  }

  private bucket(store: CoreStoreName): Map<string, unknown> {
    let m = this.stores.get(store);
    if (!m) {
      m = new Map();
      this.stores.set(store, m);
    }
    return m;
  }

  async get<T = unknown>(store: CoreStoreName, key: string): Promise<T | null> {
    const m = this.bucket(store);
    return m.has(key) ? cloneValue(m.get(key) as T) : null;
  }

  async put(store: CoreStoreName, key: string, value: unknown): Promise<void> {
    this.bucket(store).set(key, cloneValue(value));
  }

  async delete(store: CoreStoreName, key: string): Promise<void> {
    this.bucket(store).delete(key);
  }

  async getAllByPrefix<T = unknown>(
    store: CoreStoreName,
    prefix: string
  ): Promise<Array<{ key: string; value: T }>> {
    const m = this.bucket(store);
    const out: Array<{ key: string; value: T }> = [];
    for (const [k, v] of m.entries()) {
      if (k.startsWith(prefix)) {
        out.push({ key: k, value: cloneValue(v as T) });
      }
    }
    return out;
  }

  async putMediaBySha256(record: MediaBlobRecord): Promise<void> {
    this.bucket('media').set(record.sha256, cloneValue(record));
  }

  async getMediaBySha256(sha256: string): Promise<MediaBlobRecord | null> {
    return this.get<MediaBlobRecord>('media', sha256);
  }

  async switchGenerationAtomic(params: {
    expectedActiveGeneration?: string;
    expectedRevision?: number;
    expectedJournalOwnerTabId?: string;
    nextGeneration: string;
    records: Array<{ store: CoreDomainStoreName; key: string; value: unknown }>;
    quarantineRecords?: QuarantineRecord[];
  }): Promise<GenerationMeta> {
    const currentMeta = (await this.get<GenerationMeta>('meta', 'generations')) || {
      id: 'generations' as const,
      activeGeneration: 'G0',
      revision: 0,
      updatedAt: new Date().toISOString(),
      schemaVersion: STORAGE_SCHEMA_VERSION,
    };

    if (
      params.expectedActiveGeneration !== undefined &&
      currentMeta.activeGeneration !== params.expectedActiveGeneration
    ) {
      throw new Error(
        `Stale generation fence: expected ${params.expectedActiveGeneration}, current ${currentMeta.activeGeneration}`
      );
    }
    if (
      params.expectedRevision !== undefined &&
      currentMeta.revision !== params.expectedRevision
    ) {
      throw new Error(
        `Stale revision fence: expected ${params.expectedRevision}, current ${currentMeta.revision}`
      );
    }
    if (params.expectedJournalOwnerTabId !== undefined) {
      const pending = this.bucket('journal').get('pending_restore') as
        | { status?: string; ownerTabId?: string }
        | undefined;
      if (
        !pending ||
        pending.status !== 'in_progress' ||
        pending.ownerTabId !== params.expectedJournalOwnerTabId
      ) {
        throw new Error(
          `Stale restore journal ownership fence: expected ${params.expectedJournalOwnerTabId}`
        );
      }
    }

    if (this.failNextAtomicSwitch) {
      this.failNextAtomicSwitch = false;
      throw new Error('Simulated atomic generation write failure (staging aborted)');
    }

    // Write staged generation keys first; active pointer untouched until complete
    for (const rec of params.records) {
      const scopedKey = `${params.nextGeneration}::${rec.key}`;
      this.bucket(rec.store).set(scopedKey, cloneValue(rec.value));
    }

    if (params.quarantineRecords && params.quarantineRecords.length > 0) {
      for (const q of params.quarantineRecords) {
        this.bucket('quarantine').set(q.id, cloneValue(q));
      }
    }

    const nextMeta: GenerationMeta = {
      id: 'generations',
      activeGeneration: params.nextGeneration,
      previousGeneration: currentMeta.activeGeneration,
      revision: currentMeta.revision + 1,
      updatedAt: new Date().toISOString(),
      schemaVersion: STORAGE_SCHEMA_VERSION,
    };
    this.bucket('meta').set('generations', cloneValue(nextMeta));
    return nextMeta;
  }
}

export class IndexedDbStorageDriver implements StorageDriver {
  readonly kind = 'indexeddb' as const;
  private dbPromise: Promise<IDBDatabase> | null = null;

  private open(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      return Promise.reject(new Error('IndexedDB không khả dụng trong môi trường hiện tại.'));
    }

    this.dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      try {
        const req = window.indexedDB.open(CORE_DB_NAME, CORE_DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          for (const storeName of CORE_STORE_NAMES) {
            if (!db.objectStoreNames.contains(storeName)) {
              db.createObjectStore(storeName);
            }
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => {
          this.dbPromise = null;
          reject(req.error || new Error('Không thể mở ScholarOSCore IndexedDB.'));
        };
        req.onblocked = () => {
          reject(new Error('ScholarOSCore IndexedDB đang bị khóa bởi một tab khác.'));
        };
      } catch (err) {
        this.dbPromise = null;
        reject(err instanceof Error ? err : new Error('Lỗi khởi tạo IndexedDB.'));
      }
    });
    return this.dbPromise;
  }

  async get<T = unknown>(store: CoreStoreName, key: string): Promise<T | null> {
    const db = await this.open();
    return new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => reject(req.error || new Error(`IDB get failed on ${store}:${key}`));
      tx.onabort = () => reject(tx.error || new Error(`IDB get aborted on ${store}:${key}`));
    });
  }

  async put(store: CoreStoreName, key: string, value: unknown): Promise<void> {
    const db = await this.open();
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error(`IDB put failed on ${store}:${key}`));
      tx.onabort = () => reject(tx.error || new Error(`IDB put aborted on ${store}:${key}`));
    });
  }

  async delete(store: CoreStoreName, key: string): Promise<void> {
    const db = await this.open();
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error(`IDB delete failed on ${store}:${key}`));
      tx.onabort = () => reject(tx.error || new Error(`IDB delete aborted on ${store}:${key}`));
    });
  }

  async getAllByPrefix<T = unknown>(
    store: CoreStoreName,
    prefix: string
  ): Promise<Array<{ key: string; value: T }>> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readonly');
      const range = IDBKeyRange.bound(prefix, `${prefix}\uffff`);
      const req = tx.objectStore(store).openCursor(range);
      const out: Array<{ key: string; value: T }> = [];
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) {
          resolve(out);
          return;
        }
        out.push({ key: String(cursor.key), value: cursor.value as T });
        cursor.continue();
      };
      req.onerror = () => reject(req.error || new Error(`IDB prefix scan failed on ${store}`));
      tx.onabort = () => reject(tx.error || new Error(`IDB prefix scan aborted on ${store}`));
    });
  }

  async putMediaBySha256(record: MediaBlobRecord): Promise<void> {
    await this.put('media', record.sha256, record);
  }

  async getMediaBySha256(sha256: string): Promise<MediaBlobRecord | null> {
    return this.get<MediaBlobRecord>('media', sha256);
  }

  async switchGenerationAtomic(params: {
    expectedActiveGeneration?: string;
    expectedRevision?: number;
    expectedJournalOwnerTabId?: string;
    nextGeneration: string;
    records: Array<{ store: CoreDomainStoreName; key: string; value: unknown }>;
    quarantineRecords?: QuarantineRecord[];
  }): Promise<GenerationMeta> {
    const db = await this.open();
    const storeSet = new Set<CoreStoreName>(['meta', 'quarantine']);
    if (params.expectedJournalOwnerTabId !== undefined) {
      storeSet.add('journal');
    }
    for (const r of params.records) storeSet.add(r.store);

    return new Promise<GenerationMeta>((resolve, reject) => {
      const tx = db.transaction(Array.from(storeSet), 'readwrite');
      let resolvedMeta: GenerationMeta | null = null;

      tx.oncomplete = () => {
        if (resolvedMeta) resolve(resolvedMeta);
        else reject(new Error('Generation switch transaction completed without metadata.'));
      };
      tx.onerror = () => reject(tx.error || new Error('Generation switch transaction failed.'));
      tx.onabort = () => reject(tx.error || new Error('Generation switch transaction aborted.'));

      const metaStore = tx.objectStore('meta');
      const getReq = metaStore.get('generations');
      getReq.onerror = () => {
        tx.abort();
      };
      getReq.onsuccess = () => {
        const currentMeta = (getReq.result as GenerationMeta | undefined) || {
          id: 'generations' as const,
          activeGeneration: 'G0',
          revision: 0,
          updatedAt: new Date().toISOString(),
          schemaVersion: STORAGE_SCHEMA_VERSION,
        };

        if (
          params.expectedActiveGeneration !== undefined &&
          currentMeta.activeGeneration !== params.expectedActiveGeneration
        ) {
          tx.abort();
          return;
        }
        if (
          params.expectedRevision !== undefined &&
          currentMeta.revision !== params.expectedRevision
        ) {
          tx.abort();
          return;
        }

        const commitRecordsAndMeta = () => {
          for (const rec of params.records) {
            tx.objectStore(rec.store).put(rec.value, `${params.nextGeneration}::${rec.key}`);
          }
          if (params.quarantineRecords) {
            const qStore = tx.objectStore('quarantine');
            for (const q of params.quarantineRecords) {
              qStore.put(q, q.id);
            }
          }

          const nextMeta: GenerationMeta = {
            id: 'generations',
            activeGeneration: params.nextGeneration,
            previousGeneration: currentMeta.activeGeneration,
            revision: currentMeta.revision + 1,
            updatedAt: new Date().toISOString(),
            schemaVersion: STORAGE_SCHEMA_VERSION,
          };
          resolvedMeta = nextMeta;
          metaStore.put(nextMeta, 'generations');
        };

        if (params.expectedJournalOwnerTabId !== undefined) {
          const jReq = tx.objectStore('journal').get('pending_restore');
          jReq.onerror = () => {
            tx.abort();
          };
          jReq.onsuccess = () => {
            const pending = jReq.result as { status?: string; ownerTabId?: string } | undefined;
            if (
              !pending ||
              pending.status !== 'in_progress' ||
              pending.ownerTabId !== params.expectedJournalOwnerTabId
            ) {
              tx.abort();
              return;
            }
            commitRecordsAndMeta();
          };
          return;
        }

        commitRecordsAndMeta();
      };
    });
  }
}

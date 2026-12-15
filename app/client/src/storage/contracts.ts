export const STORAGE_SCHEMA_VERSION = 4;
export const CORE_DB_NAME = 'ScholarOSCore';
export const CORE_DB_VERSION = 1;

export const CORE_DOMAIN_STORES = [
  'profile',
  'learning',
  'review',
  'planner',
  'library',
  'activity',
] as const;

export const CORE_TECH_STORES = [
  'media',
  'meta',
  'journal',
  'quarantine',
] as const;

export const CORE_STORE_NAMES = [
  ...CORE_DOMAIN_STORES,
  ...CORE_TECH_STORES,
] as const;

export type CoreDomainStoreName = (typeof CORE_DOMAIN_STORES)[number];
export type CoreStoreName = (typeof CORE_STORE_NAMES)[number];

export type BootState =
  | 'cold'
  | 'booting'
  | 'ready'
  | 'degraded'
  | 'recovery';

export interface QuarantineRecord {
  id: string;
  source: string;
  reason: string;
  quarantinedAt: string;
  rawPreview: string;
}

export interface GenerationMeta {
  id: 'generations';
  activeGeneration: string;
  previousGeneration?: string;
  revision: number;
  updatedAt: string;
  schemaVersion: number;
}

export interface MediaBlobRecord {
  sha256: string;
  mimeType: string;
  bytes: number;
  createdAt: string;
  dataUrl: string;
}

export interface CommitResult {
  ok: boolean;
  generationId: string;
  revision: number;
  error?: string;
}

export interface StorageDriver {
  readonly kind: 'indexeddb' | 'memory';
  get<T = unknown>(store: CoreStoreName, key: string): Promise<T | null>;
  put(store: CoreStoreName, key: string, value: unknown): Promise<void>;
  delete(store: CoreStoreName, key: string): Promise<void>;
  getAllByPrefix<T = unknown>(
    store: CoreStoreName,
    prefix: string
  ): Promise<Array<{ key: string; value: T }>>;
  putMediaBySha256(record: MediaBlobRecord): Promise<void>;
  getMediaBySha256(sha256: string): Promise<MediaBlobRecord | null>;
  switchGenerationAtomic(params: {
    expectedActiveGeneration?: string;
    expectedRevision?: number;
    expectedJournalOwnerTabId?: string;
    nextGeneration: string;
    records: Array<{ store: CoreDomainStoreName; key: string; value: unknown }>;
    quarantineRecords?: QuarantineRecord[];
  }): Promise<GenerationMeta>;
}

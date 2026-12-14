import { ChatThread, ScholarData, normalizeGeminiModelId } from '../types';
import {
  LS_KEY,
  loadFromIndexedDBStrict,
  restoreLegacyIdbSnapshot,
  saveLocalDataStrict,
} from './storage';
import { createSeedData } from '../data/seedData';
import {
  commitGenerationSnapshot,
  getActiveDriver,
  getGenerationState,
  setRestoreInProgress,
} from '../storage/bootstrap';
import {
  PENDING_RESTORE_JOURNAL_KEY,
  captureLocalStorageSnapshotStrict,
  rollbackLocalStorageSnapshotStrict,
  type PendingRestoreJournal,
} from '../storage/restoreJournal';
import type { CoreDomainStoreName, QuarantineRecord } from '../storage/contracts';
import { sha256Hex } from '../storage/drivers';
import { sanitizeProgressV3State, sanitizeScholarData } from '../storage/sanitize';
import { createDefaultProgressV3State } from './progressV3Storage';
import { COMPANION_STORAGE_KEY, COMPANION_UPDATED_EVENT } from './companionStorage';
import { CUSTOM_LESSONS_STORAGE_KEY, CUSTOM_LESSONS_UPDATED_EVENT } from './customStudyPackStorage';
import { CURRICULUM_DONE_DATES_LS_KEY, LESSON_PROGRESS_LS_KEY } from './subjectsStorage';
import { GPA_UPDATED_EVENT } from './plannerToolsStorage';
import {
  ACTIVE_THREAD_ID_KEY,
  CHAT_THREADS_KEY,
  hydrateChatThreadsFromIDBStrict,
  readRawChatThreadsFromIDBStrict,
  restoreChatThreadsIdbSnapshot,
  saveChatThreadsDurable,
} from './chatStorage';
import {
  OverlayMap,
  TUTOR_OVERLAY_STORAGE_KEY,
  readOverlayFromIDBStrict,
  replaceTutorOverlaySnapshotDurable,
  restoreOverlayIdbSnapshot,
} from './tutorOverlayStore';

export const LAST_BACKUP_AT_KEY = 'scholaros_last_backup_at_v1';

export const BACKUP_STORAGE_KEYS = [
  LS_KEY, // 'scholaros_state_v1'
  'scholaros_subjects_v1',
  'scholaros_curriculum_done_v1',
  CURRICULUM_DONE_DATES_LS_KEY, // 'scholaros_curriculum_done_dates_v1'
  LESSON_PROGRESS_LS_KEY, // 'scholaros_lesson_progress_v1'
  'scholaros_cpp_arena_v1',
  CUSTOM_LESSONS_STORAGE_KEY, // 'scholaros_custom_lessons_v1'
  COMPANION_STORAGE_KEY, // 'scholaros_companion_v1'
  'scholaros_exams_v1',
  'scholaros_gpa_v1',
  'scholaros_deep_research_v1',
  'scholaros_google_links_v1',
  'scholaros_google_app_custom_links_v1',
  'scholaros_google_defaults_dismissed_v1',
  'scholaros_mindmaps_v1',
  'scholaros_tutor_memory_v1',
  'scholaros_skills_hub_v1',
  'scholaros_development_progress_v1',
  'scholaros_math3d_saved_v1',
  'scholaros_voice_practice_v1',
  'scholaros_pending_studypack_notes_v1',
  'scholaros_progress_v3_state_v1',
  'scholaros_toeic_minitest_01_v3',
  'scholaros_toeic_test_draft_toeic-mt-b1-01_v3',
  'scholaros_toeic_test_draft_toeic-mt-b1-02_v3',
  'scholaros_toeic_test_draft_toeic-cp-b1-01_v3',
  CHAT_THREADS_KEY,
  TUTOR_OVERLAY_STORAGE_KEY,
  ACTIVE_THREAD_ID_KEY,
] as const;

const ALLOWED_RESTORE_KEY_SET = new Set<string>(BACKUP_STORAGE_KEYS);

const SENSITIVE_KEY_PATTERN =
  /(apikey|api_key|geminiapikey|customapikey|supabaseanonkey|privacylock|pinhash|access_token|refresh_token|secretkey|secret_key)/i;

export interface BackupSummaryCounts {
  notesCount: number;
  decksCount: number;
  cardsCount: number;
  quizzesCount: number;
  mistakesCount: number;
  sessionsCount: number;
  subjectsCount: number;
  completedLessonsCount: number;
  importedLessonsCount: number;
  cppSolvedCount: number;
  cppAiProblemsCount: number;
  examsCount: number;
  deepResearchCount: number;
  googleLinksCount: number;
  treePoints: number;
  chatThreadsCount: number;
  storageKeyCount: number;
}

export type BackupMode = 'quick' | 'full';

export interface BackupMediaManifestEntry {
  mediaId: string;
  mimeType: string;
  sizeBytes: number;
  updatedAt: string;
  sha256?: string;
  omitted?: boolean;
}

export interface BackupMediaPayloadEntry {
  sha256: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
}

export interface ScholarOSBackupFile {
  format: 'scholaros-backup';
  schemaVersion: 1 | 2 | 3;
  backupMode?: BackupMode;
  appName: 'ScholarOS';
  exportedAt: string;
  updatedAt?: string;
  storage: Record<string, unknown>;
  mediaManifest?: BackupMediaManifestEntry[];
  omittedMediaCount?: number;
  mediaPayloads?: Record<string, BackupMediaPayloadEntry>;
  integrityChecksum?: string;
  summary: BackupSummaryCounts;
}

const HEAVY_MEDIA_THRESHOLD_BYTES = 50_000;
const FULL_MEDIA_THRESHOLD_BYTES = 256;

export function computeBackupStorageChecksum(storageMap: Record<string, unknown>): string {
  return sha256Sync(JSON.stringify(storageMap));
}

export function computeBackupMediaSha256(dataUrl: string): string {
  return sha256Sync(dataUrl);
}

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256Sync(text: string): string {
  const bytes = new TextEncoder().encode(text);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);
  const rotr = (n: number, c: number) => (n >>> c) | (n << (32 - c));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    h[0] = (h[0] + a) >>> 0;
    h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0;
    h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0;
    h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0;
    h[7] = (h[7] + hh) >>> 0;
  }

  return Array.from(h)
    .map((x) => x.toString(16).padStart(8, '0'))
    .join('');
}

export function resolveMediaRefUrl(
  value: string | null | undefined,
  payloadMedia?: Record<string, BackupMediaPayloadEntry>
): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!trimmed.startsWith('media-ref://')) {
    return trimmed;
  }
  const mediaId = trimmed.slice('media-ref://'.length).trim();
  if (!mediaId) return null;
  const resolved = payloadMedia?.[mediaId]?.dataUrl;
  return typeof resolved === 'string' && resolved.trim() ? resolved : null;
}

const DATA_URL_REGEX =
  /^data:([a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*)(;[a-z0-9_.+-]+=[^;,]+)*(;base64)?,([\s\S]*)$/i;

function isValidMediaDataUrl(dataUrl: string): boolean {
  const trimmed = dataUrl.trim();
  const match = DATA_URL_REGEX.exec(trimmed);
  if (!match) return false;
  const isBase64 = Boolean(match[3]);
  const payload = match[4] ?? '';
  if (!isBase64) {
    return payload.trim().length > 0;
  }
  const clean = payload.replace(/\s+/g, '');
  if (clean.length === 0 || clean.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(clean)) {
    return false;
  }
  try {
    if (typeof globalThis.atob === 'function') {
      globalThis.atob(clean);
      return true;
    }
    Buffer.from(clean, 'base64');
    return true;
  } catch {
    return false;
  }
}

function scanMediaRefs(
  value: unknown,
  out: { validIds: Set<string>; hasEmptyRef: boolean } = { validIds: new Set<string>(), hasEmptyRef: false },
  depth = 0
): { validIds: Set<string>; hasEmptyRef: boolean } {
  if (depth > 25 || value === null || value === undefined) return out;
  if (typeof value === 'string') {
    if (value.startsWith('media-ref://')) {
      const id = value.slice('media-ref://'.length).trim();
      if (!id) {
        out.hasEmptyRef = true;
      } else {
        out.validIds.add(id);
      }
    }
    return out;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      scanMediaRefs(item, out, depth + 1);
    }
    return out;
  }
  if (typeof value === 'object') {
    for (const v of Object.values(value as Record<string, unknown>)) {
      scanMediaRefs(v, out, depth + 1);
    }
  }
  return out;
}

function rehydrateMediaRefs<T>(
  value: T,
  mediaPayloads?: Record<string, BackupMediaPayloadEntry>,
  depth = 0
): T {
  if (!mediaPayloads || depth > 25 || value === null || value === undefined) return value;
  if (typeof value === 'string') {
    if (value.startsWith('media-ref://')) {
      const resolved = resolveMediaRefUrl(value, mediaPayloads);
      return (resolved ?? value) as unknown as T;
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => rehydrateMediaRefs(item, mediaPayloads, depth + 1)) as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = rehydrateMediaRefs(v, mediaPayloads, depth + 1);
    }
    return out as T;
  }
  return value;
}

function offloadHeavyDataUrls<T>(
  value: T,
  nowIso: string,
  manifest: BackupMediaManifestEntry[] = [],
  capturedPayloads?: Record<string, BackupMediaPayloadEntry>,
  depth = 0,
  thresholdBytes = HEAVY_MEDIA_THRESHOLD_BYTES
): T {
  if (depth > 25 || value === null || value === undefined) return value;
  if (typeof value === 'string') {
    const match = /^data:([^;,]+)(?:;base64)?,/i.exec(value);
    if (match) {
      const payload = value.slice(match[0].length);
      const isBase64 = /;base64,/i.test(match[0]);
      const sizeBytes = isBase64 ? Math.floor((payload.length * 3) / 4) : payload.length;
      if (sizeBytes > thresholdBytes) {
        const mediaId = `med_bkp_${String(manifest.length + 1).padStart(3, '0')}`;
        const mimeType = match[1].toLowerCase();
        const sha256 = sha256Sync(value);
        manifest.push({
          mediaId,
          mimeType,
          sizeBytes,
          updatedAt: nowIso,
          sha256,
          omitted: !capturedPayloads,
        });
        if (capturedPayloads) {
          capturedPayloads[mediaId] = {
            sha256,
            mimeType,
            sizeBytes,
            dataUrl: value,
          };
        }
        return `media-ref://${mediaId}` as unknown as T;
      }
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) =>
      offloadHeavyDataUrls(item, nowIso, manifest, capturedPayloads, depth + 1, thresholdBytes)
    ) as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = offloadHeavyDataUrls(v, nowIso, manifest, capturedPayloads, depth + 1, thresholdBytes);
    }
    return out as T;
  }
  return value;
}

export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  formatKind?: 'full_profile' | 'legacy_scholar_data';
  exportedAt?: string;
  omittedMediaCount?: number;
  hasEmbeddedMedia?: boolean;
  summary?: BackupSummaryCounts;
  parsedBackup?: ScholarOSBackupFile;
  legacyData?: Partial<ScholarData>;
}

export interface ExportBackupResult {
  fileName: string;
  exportedAt: string;
  mode: BackupMode;
  omittedMediaCount: number;
  summary: BackupSummaryCounts;
}

export interface RestoreBackupResult {
  restoredScholarData: ScholarData;
  restoredChatThreads?: ChatThread[];
  restoredKeys: string[];
  quarantineCount?: number;
  summary: BackupSummaryCounts;
}

/**
 * Recursively strips all API keys, secrets, privacy lock hashes, and Supabase credentials
 * so sensitive secrets can NEVER be exported or leaked into backup files.
 */
export function stripSensitiveKeys<T>(value: T): T {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => stripSensitiveKeys(item)) as unknown as T;
  }

  const input = value as Record<string, unknown>;
  const output: Record<string, unknown> = {};

  for (const [key, val] of Object.entries(input)) {
    const lower = key.toLowerCase();

    // Never export any API key / secret / privacy PIN fields
    if (
      lower === 'apikey' ||
      lower === 'geminiapikey' ||
      lower === 'customapikey' ||
      lower === 'privacylock' ||
      SENSITIVE_KEY_PATTERN.test(key)
    ) {
      continue;
    }

    // Scrub cloudSync secrets while preserving non-sensitive autoSync preference
    if (lower === 'cloudsync' && val && typeof val === 'object' && !Array.isArray(val)) {
      const cs = val as Record<string, unknown>;
      output[key] = {
        supabaseUrl: '',
        supabaseAnonKey: '',
        syncKey: '',
        autoSync: Boolean(cs.autoSync),
      };
      continue;
    }

    output[key] = stripSensitiveKeys(val);
  }

  return output as T;
}

function safeParseJson(raw: string | null): unknown {
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

function asArrayLength(val: unknown): number {
  return Array.isArray(val) ? val.length : 0;
}

export function computeSummaryFromStorage(
  storageMap: Record<string, unknown>
): BackupSummaryCounts {
  const mainState =
    storageMap[LS_KEY] && typeof storageMap[LS_KEY] === 'object'
      ? (storageMap[LS_KEY] as Partial<ScholarData>)
      : {};

  const cppArena =
    storageMap['scholaros_cpp_arena_v1'] &&
    typeof storageMap['scholaros_cpp_arena_v1'] === 'object'
      ? (storageMap['scholaros_cpp_arena_v1'] as {
          solvedIds?: unknown;
          aiProblems?: unknown;
        })
      : {};

  const companion =
    storageMap[COMPANION_STORAGE_KEY] &&
    typeof storageMap[COMPANION_STORAGE_KEY] === 'object'
      ? (storageMap[COMPANION_STORAGE_KEY] as { treePoints?: unknown })
      : {};

  const importedLessons = Array.isArray(storageMap[CUSTOM_LESSONS_STORAGE_KEY])
    ? (storageMap[CUSTOM_LESSONS_STORAGE_KEY] as Array<{ completed?: boolean }>)
    : [];

  const doneCurriculumCount = asArrayLength(storageMap['scholaros_curriculum_done_v1']);
  const doneImportedCount = importedLessons.filter((l) => Boolean(l?.completed)).length;

  const googleLinksDirect = asArrayLength(storageMap['scholaros_google_links_v1']);
  const googleAppLinksMap =
    storageMap['scholaros_google_app_custom_links_v1'] &&
    typeof storageMap['scholaros_google_app_custom_links_v1'] === 'object' &&
    !Array.isArray(storageMap['scholaros_google_app_custom_links_v1'])
      ? Object.keys(storageMap['scholaros_google_app_custom_links_v1'] as Record<string, unknown>)
          .length
      : 0;

  return {
    notesCount: asArrayLength(mainState.notes),
    decksCount: asArrayLength(mainState.decks),
    cardsCount: asArrayLength(mainState.cards),
    quizzesCount: asArrayLength(mainState.quizzes),
    mistakesCount: asArrayLength(mainState.mistakes),
    sessionsCount: asArrayLength(mainState.sessions),
    subjectsCount: asArrayLength(storageMap['scholaros_subjects_v1']),
    completedLessonsCount: doneCurriculumCount + doneImportedCount,
    importedLessonsCount: importedLessons.length,
    cppSolvedCount: asArrayLength(cppArena.solvedIds),
    cppAiProblemsCount: asArrayLength(cppArena.aiProblems),
    examsCount: asArrayLength(storageMap['scholaros_exams_v1']),
    deepResearchCount: asArrayLength(storageMap['scholaros_deep_research_v1']),
    googleLinksCount: googleLinksDirect + googleAppLinksMap,
    treePoints:
      typeof companion.treePoints === 'number' && Number.isFinite(companion.treePoints)
        ? Math.max(0, Math.round(companion.treePoints))
        : 0,
    chatThreadsCount: asArrayLength(storageMap['chatThreads']),
    storageKeyCount: Object.keys(storageMap).length,
  };
}

export function getLastBackupAt(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(LAST_BACKUP_AT_KEY);
    return val && val.trim() ? val.trim() : null;
  } catch {
    return null;
  }
}

function collectLocalStorageBackupMap(liveData?: ScholarData): Record<string, unknown> {
  const storageMap: Record<string, unknown> = {};

  if (typeof window !== 'undefined') {
    for (const key of BACKUP_STORAGE_KEYS) {
      if (key === LS_KEY && liveData) {
        storageMap[key] = stripSensitiveKeys(liveData);
        continue;
      }
      const rawVal = window.localStorage.getItem(key);
      if (key === ACTIVE_THREAD_ID_KEY && rawVal && rawVal.trim()) {
        storageMap[key] = rawVal.trim();
        continue;
      }
      const parsed = safeParseJson(rawVal);
      if (parsed !== undefined) {
        storageMap[key] = stripSensitiveKeys(parsed);
      }
    }
  } else if (liveData) {
    storageMap[LS_KEY] = stripSensitiveKeys(liveData);
  }

  return storageMap;
}

function assembleScholarOSBackupPayload(
  storageMap: Record<string, unknown>,
  mode: BackupMode
): ScholarOSBackupFile {
  const exportedAt = new Date().toISOString();
  const mediaManifest: BackupMediaManifestEntry[] = [];
  const mediaPayloads: Record<string, BackupMediaPayloadEntry> | undefined =
    mode === 'full' ? {} : undefined;
  const sanitizedStorage = offloadHeavyDataUrls(
    stripSensitiveKeys(storageMap),
    exportedAt,
    mediaManifest,
    mediaPayloads,
    0,
    mode === 'full' ? FULL_MEDIA_THRESHOLD_BYTES : HEAVY_MEDIA_THRESHOLD_BYTES
  );
  const summary = computeSummaryFromStorage(sanitizedStorage);
  const omittedMediaCount = mode === 'quick' ? mediaManifest.length : 0;
  const integrityChecksum = sha256Sync(JSON.stringify(sanitizedStorage));

  return {
    format: 'scholaros-backup',
    schemaVersion: 3,
    backupMode: mode,
    appName: 'ScholarOS',
    exportedAt,
    updatedAt: exportedAt,
    storage: sanitizedStorage,
    ...(mediaManifest.length > 0 ? { mediaManifest } : {}),
    omittedMediaCount,
    ...(mediaPayloads && Object.keys(mediaPayloads).length > 0 ? { mediaPayloads } : {}),
    integrityChecksum,
    summary,
  };
}

export function buildScholarOSBackupPayload(
  liveData?: ScholarData,
  options?: { mode?: BackupMode }
): ScholarOSBackupFile {
  const mode: BackupMode = options?.mode === 'full' ? 'full' : 'quick';
  const storageMap = collectLocalStorageBackupMap(liveData);
  return assembleScholarOSBackupPayload(storageMap, mode);
}

export async function buildFullScholarOSBackupPayloadAsync(
  liveData?: ScholarData
): Promise<ScholarOSBackupFile> {
  const storageMap = collectLocalStorageBackupMap(liveData);
  const [chatSnap, overlaySnap] = await Promise.all([
    hydrateChatThreadsFromIDBStrict(),
    readOverlayFromIDBStrict(),
  ]);
  if (!chatSnap.ok || !overlaySnap.ok) {
    const readErrors = [chatSnap.error, overlaySnap.error].filter(Boolean).join('; ');
    throw new Error(
      `Không thể đọc đầy đủ dữ liệu trò chuyện/media từ IndexedDB để tạo bản sao lưu đầy đủ (${readErrors || 'lỗi đọc'}).`
    );
  }
  if (chatSnap.threads && chatSnap.threads.length > 0) {
    storageMap[CHAT_THREADS_KEY] = stripSensitiveKeys(chatSnap.threads);
  }
  if (overlaySnap.data && Object.keys(overlaySnap.data).length > 0) {
    storageMap[TUTOR_OVERLAY_STORAGE_KEY] = stripSensitiveKeys(overlaySnap.data);
  }

  const payload = assembleScholarOSBackupPayload(storageMap, 'full');
  if (payload.mediaPayloads) {
    for (const [mediaId, entry] of Object.entries(payload.mediaPayloads)) {
      const digest =
        typeof globalThis.crypto?.subtle !== 'undefined'
          ? await sha256Hex(entry.dataUrl)
          : sha256Sync(entry.dataUrl);
      entry.sha256 = digest;
      const manifestEntry = payload.mediaManifest?.find((m) => m.mediaId === mediaId);
      if (manifestEntry) {
        manifestEntry.sha256 = digest;
        manifestEntry.omitted = false;
      }
    }
  }
  payload.integrityChecksum =
    typeof globalThis.crypto?.subtle !== 'undefined'
      ? await sha256Hex(JSON.stringify(payload.storage))
      : sha256Sync(JSON.stringify(payload.storage));
  return payload;
}

function triggerBackupDownload(payload: ScholarOSBackupFile, fileName: string): void {
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    try {
      window.localStorage.setItem(LAST_BACKUP_AT_KEY, payload.exportedAt);
    } catch {
      // Ignore storage quota errors
    }
  }
}

/**
 * Exports ScholarOS learning data into `.scholaros.json` (quick metadata/text mode by default, or full media mode).
 * Automatically strips all API keys (`apiKey`, `geminiApiKey`, `customApiKey`), PIN hashes, and Supabase secrets.
 */
export function exportScholarOSBackup(
  liveData?: ScholarData,
  options?: { mode?: BackupMode }
): ExportBackupResult {
  const mode: BackupMode = options?.mode === 'full' ? 'full' : 'quick';
  const payload = buildScholarOSBackupPayload(liveData, { mode });
  const datePart = new Date().toISOString().slice(0, 10);
  const fileName =
    mode === 'full'
      ? `scholaros-backup-${datePart}.scholaros-full.json`
      : `scholaros-backup-${datePart}.scholaros.json`;

  triggerBackupDownload(payload, fileName);

  return {
    fileName,
    exportedAt: payload.exportedAt,
    mode,
    omittedMediaCount: payload.omittedMediaCount ?? 0,
    summary: payload.summary,
  };
}

export async function exportFullScholarOSBackupAsync(
  liveData?: ScholarData
): Promise<ExportBackupResult> {
  const payload = await buildFullScholarOSBackupPayloadAsync(liveData);
  const datePart = new Date().toISOString().slice(0, 10);
  const fileName = `scholaros-backup-${datePart}.scholaros-full.json`;
  triggerBackupDownload(payload, fileName);
  return {
    fileName,
    exportedAt: payload.exportedAt,
    mode: 'full',
    omittedMediaCount: 0,
    summary: payload.summary,
  };
}

/**
 * Validates an uploaded backup file (supports `.scholaros.json` v1 full profile & legacy `.json` ScholarData).
 * Returns a full item count summary for user confirmation before restoring.
 */
export function validateBackupFile(rawText: string): BackupValidationResult {
  if (!rawText || !rawText.trim()) {
    return { valid: false, error: 'Tệp sao lưu trống, không có dữ liệu để khôi phục.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      valid: false,
      error: 'Tệp không phải định dạng JSON hợp lệ. Vui lòng chọn đúng tệp .scholaros.json hoặc .json.',
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { valid: false, error: 'Cấu trúc tệp sao lưu không hợp lệ.' };
  }

  const obj = parsed as Record<string, unknown>;

  // Case 1: Full ScholarOS Backup v1 format
  if (
    obj.format === 'scholaros-backup' &&
    obj.storage &&
    typeof obj.storage === 'object' &&
    !Array.isArray(obj.storage)
  ) {
    const rawStorage = obj.storage as Record<string, unknown>;
    const filteredStorage: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(rawStorage)) {
      if (ALLOWED_RESTORE_KEY_SET.has(key) && val !== undefined) {
        filteredStorage[key] = stripSensitiveKeys(val);
      }
    }

    if (Object.keys(filteredStorage).length === 0) {
      return {
        valid: false,
        error: 'Tệp sao lưu không chứa khóa dữ liệu học tập nào của ScholarOS.',
      };
    }

    if (
      obj.schemaVersion !== undefined &&
      (typeof obj.schemaVersion !== 'number' ||
        (obj.schemaVersion !== 1 && obj.schemaVersion !== 2 && obj.schemaVersion !== 3))
    ) {
      return {
        valid: false,
        error: 'Phiên bản schemaVersion của tệp sao lưu không hợp lệ.',
      };
    }

    const hasUnexpectedKeys = Object.keys(rawStorage).some((k) => !ALLOWED_RESTORE_KEY_SET.has(k));
    const hasIntegrityChecksum =
      typeof obj.integrityChecksum === 'string' && obj.integrityChecksum.trim().length > 0;
    if (obj.schemaVersion === 3 && !hasIntegrityChecksum) {
      return {
        valid: false,
        error: 'Tệp sao lưu thiếu mã kiểm tra checksum toàn vẹn (integrityChecksum).',
      };
    }
    if (hasIntegrityChecksum) {
      const expectedChecksum = (obj.integrityChecksum as string).trim();
      const computedChecksum = sha256Sync(JSON.stringify(filteredStorage));
      if (hasUnexpectedKeys || computedChecksum !== expectedChecksum) {
        return {
          valid: false,
          error: 'Lỗi kiểm tra checksum dữ liệu (integrityChecksum): tệp sao lưu đã bị sửa hoặc hỏng.',
        };
      }
    }

    const rawMediaPayloads =
      obj.mediaPayloads && typeof obj.mediaPayloads === 'object' && !Array.isArray(obj.mediaPayloads)
        ? (obj.mediaPayloads as Record<string, BackupMediaPayloadEntry>)
        : undefined;

    if (rawMediaPayloads) {
      for (const [mediaId, entry] of Object.entries(rawMediaPayloads)) {
        if (
          !entry ||
          typeof entry !== 'object' ||
          typeof entry.dataUrl !== 'string' ||
          !isValidMediaDataUrl(entry.dataUrl) ||
          typeof entry.sha256 !== 'string'
        ) {
          return {
            valid: false,
            error: `Tệp sao lưu có tệp đính kèm (${mediaId}) bị hỏng định dạng Data URL hoặc cấu trúc.`,
          };
        }
        const computed = sha256Sync(entry.dataUrl);
        if (computed !== entry.sha256) {
          return {
            valid: false,
            error: `Lỗi kiểm tra checksum media (${mediaId}): dữ liệu tệp sao lưu đã bị sửa hoặc hỏng.`,
          };
        }
      }
    }

    const mediaRefScan = scanMediaRefs(filteredStorage);
    if (mediaRefScan.hasEmptyRef) {
      return {
        valid: false,
        error: 'Tệp sao lưu chứa tham chiếu media rỗng (media-ref://). Đã chặn khôi phục để bảo vệ dữ liệu.',
      };
    }

    const manifestList: BackupMediaManifestEntry[] = Array.isArray(obj.mediaManifest)
      ? (obj.mediaManifest as BackupMediaManifestEntry[])
      : [];
    const unresolvedMediaIds: string[] = [];
    for (const mediaId of mediaRefScan.validIds) {
      if (!rawMediaPayloads?.[mediaId]?.dataUrl) {
        unresolvedMediaIds.push(mediaId);
      }
    }
    if (unresolvedMediaIds.length > 0) {
      const validQuickOmission =
        obj.backupMode === 'quick' &&
        typeof obj.omittedMediaCount === 'number' &&
        obj.omittedMediaCount >= unresolvedMediaIds.length &&
        unresolvedMediaIds.every((id) =>
          manifestList.some((m) => m && m.mediaId === id && m.omitted === true)
        );
      if (!validQuickOmission) {
        return {
          valid: false,
          error: `Tệp sao lưu bị thiếu dữ liệu media đính kèm (${unresolvedMediaIds[0]}). Đã chặn khôi phục để tránh hỏng media.`,
        };
      }
    }

    const summary = computeSummaryFromStorage(filteredStorage);
    const exportedAt =
      typeof obj.exportedAt === 'string' && obj.exportedAt.trim() ? obj.exportedAt : undefined;
    const nowIso = exportedAt || new Date().toISOString();
    const migratedManifest: BackupMediaManifestEntry[] = Array.isArray(obj.mediaManifest)
      ? (obj.mediaManifest as BackupMediaManifestEntry[])
      : [];
    const normalizedStorage = rawMediaPayloads
      ? filteredStorage
      : offloadHeavyDataUrls(filteredStorage, nowIso, migratedManifest);
    const backupMode: BackupMode =
      obj.backupMode === 'full' || Boolean(rawMediaPayloads) ? 'full' : 'quick';
    const omittedMediaCount =
      typeof obj.omittedMediaCount === 'number'
        ? obj.omittedMediaCount
        : backupMode === 'quick'
          ? migratedManifest.length
          : 0;

    const normalizedBackup: ScholarOSBackupFile = {
      format: 'scholaros-backup',
      schemaVersion: obj.schemaVersion === 3 ? 3 : 2,
      backupMode,
      appName: 'ScholarOS',
      exportedAt: nowIso,
      updatedAt: typeof obj.updatedAt === 'string' && obj.updatedAt.trim() ? obj.updatedAt : nowIso,
      storage: normalizedStorage,
      ...(migratedManifest.length > 0 ? { mediaManifest: migratedManifest } : {}),
      omittedMediaCount,
      ...(rawMediaPayloads ? { mediaPayloads: rawMediaPayloads } : {}),
      ...(typeof obj.integrityChecksum === 'string'
        ? { integrityChecksum: obj.integrityChecksum }
        : {}),
      summary,
    };

    return {
      valid: true,
      formatKind: 'full_profile',
      exportedAt,
      omittedMediaCount,
      hasEmbeddedMedia: Boolean(rawMediaPayloads && Object.keys(rawMediaPayloads).length > 0),
      summary,
      parsedBackup: normalizedBackup,
    };
  }

  // Case 2: Legacy ScholarData JSON export
  const legacy = obj as Partial<ScholarData>;
  if (
    Array.isArray(legacy.notes) &&
    Array.isArray(legacy.decks) &&
    Array.isArray(legacy.cards)
  ) {
    const cleanLegacy = stripSensitiveKeys(legacy);
    const summary = computeSummaryFromStorage({ [LS_KEY]: cleanLegacy });
    return {
      valid: true,
      formatKind: 'legacy_scholar_data',
      exportedAt: typeof legacy.updatedAt === 'string' ? legacy.updatedAt : undefined,
      summary,
      legacyData: cleanLegacy,
    };
  }

  return {
    valid: false,
    error: 'Tệp JSON này không phải bản sao lưu hợp lệ của ScholarOS.',
  };
}

function mergeRestoredScholarData(
  incoming: Partial<ScholarData> | undefined,
  currentData: ScholarData
): ScholarData {
  // Always preserve the device's local Gemini API Key, Privacy Lock, and Cloud Sync credentials
  const preservedApiKey = currentData.settings.geminiApiKey || '';
  const preservedPrivacyLock = currentData.settings.privacyLock;
  const preservedCloudSync = currentData.settings.cloudSync;

  const cleanIncoming = incoming ? stripSensitiveKeys(incoming) : {};
  const incomingSettings = cleanIncoming.settings || ({} as Partial<ScholarData['settings']>);

  return {
    ...currentData,
    ...cleanIncoming,
    version: Math.max(2, cleanIncoming.version || currentData.version || 2),
    notes: Array.isArray(cleanIncoming.notes) ? cleanIncoming.notes : currentData.notes,
    library: Array.isArray(cleanIncoming.library) ? cleanIncoming.library : currentData.library,
    decks: Array.isArray(cleanIncoming.decks) ? cleanIncoming.decks : currentData.decks,
    cards: Array.isArray(cleanIncoming.cards) ? cleanIncoming.cards : currentData.cards,
    quizzes: Array.isArray(cleanIncoming.quizzes) ? cleanIncoming.quizzes : currentData.quizzes,
    mistakes: Array.isArray(cleanIncoming.mistakes) ? cleanIncoming.mistakes : currentData.mistakes,
    tasks: Array.isArray(cleanIncoming.tasks) ? cleanIncoming.tasks : currentData.tasks,
    goals: Array.isArray(cleanIncoming.goals) ? cleanIncoming.goals : currentData.goals,
    schedule: Array.isArray(cleanIncoming.schedule) ? cleanIncoming.schedule : currentData.schedule,
    sessions: Array.isArray(cleanIncoming.sessions) ? cleanIncoming.sessions : currentData.sessions,
    reflections: Array.isArray(cleanIncoming.reflections)
      ? cleanIncoming.reflections
      : currentData.reflections,
    scratchpad:
      typeof cleanIncoming.scratchpad === 'string'
        ? cleanIncoming.scratchpad
        : currentData.scratchpad,
    settings: {
      ...currentData.settings,
      ...incomingSettings,
      companionName: incomingSettings.companionName || currentData.settings.companionName || 'Em',
      aiModel: normalizeGeminiModelId(incomingSettings.aiModel || currentData.settings.aiModel),
      geminiApiKey: preservedApiKey,
      privacyLock: preservedPrivacyLock,
      cloudSync: preservedCloudSync,
    },
    updatedAt: new Date().toISOString(),
  };
}

function mapStorageKeyToDomainStore(key: string): CoreDomainStoreName {
  if (key === LS_KEY) return 'profile';
  if (key.includes('exam') || key.includes('gpa')) return 'planner';
  if (key.includes('progress_v3') || key.includes('mistake')) return 'review';
  if (key.includes('chat') || key.includes('companion') || key.includes('tutor')) return 'activity';
  if (key.includes('mindmap') || key.includes('research') || key.includes('google') || key.includes('math3d')) {
    return 'library';
  }
  return 'learning';
}

/**
 * Safely restores a validated ScholarOS backup into localStorage + IndexedDB + ScholarOSCore while strictly
 * preserving the locally configured Gemini API Key, Privacy PIN, and Supabase credentials.
 */
export async function restoreScholarOSBackup(
  validation: BackupValidationResult,
  currentData: ScholarData
): Promise<RestoreBackupResult> {
  if (!validation.valid) {
    throw new Error(validation.error || 'Bản sao lưu không hợp lệ.');
  }

  const restoredKeys: string[] = [];
  const quarantineRecords: QuarantineRecord[] = [];
  let nextScholarData = currentData;
  let restoredChatThreads: ChatThread[] | undefined;

  setRestoreInProgress(true);
  try {
    if (validation.formatKind === 'full_profile' && validation.parsedBackup) {
      const mediaPayloads = validation.parsedBackup.mediaPayloads;
      if (mediaPayloads) {
        for (const [mediaId, entry] of Object.entries(mediaPayloads)) {
          if (sha256Sync(entry.dataUrl) !== entry.sha256) {
            throw new Error(
              `Lỗi kiểm tra checksum media (${mediaId}). Đã hủy khôi phục để bảo vệ dữ liệu hiện tại.`
            );
          }
        }
      }

      const storageMap = rehydrateMediaRefs(validation.parsedBackup.storage, mediaPayloads);
      const seed = createSeedData();

      const incomingMain =
        storageMap[LS_KEY] && typeof storageMap[LS_KEY] === 'object'
          ? (storageMap[LS_KEY] as Partial<ScholarData>)
          : undefined;
      const mergedMain = mergeRestoredScholarData(incomingMain, currentData);
      const sanitizedMain = sanitizeScholarData(mergedMain, seed);
      nextScholarData = sanitizedMain.data;
      quarantineRecords.push(...sanitizedMain.quarantined);

      if (storageMap['scholaros_progress_v3_state_v1'] !== undefined) {
        const sanitizedV3 = sanitizeProgressV3State(
          storageMap['scholaros_progress_v3_state_v1'],
          createDefaultProgressV3State()
        );
        storageMap['scholaros_progress_v3_state_v1'] = sanitizedV3.state;
        quarantineRecords.push(...sanitizedV3.quarantined);
      }

      const preRestoreSnapshot = captureLocalStorageSnapshotStrict(BACKUP_STORAGE_KEYS);
      const [legacySnap, chatSnap, overlaySnap] = await Promise.all([
        loadFromIndexedDBStrict(),
        readRawChatThreadsFromIDBStrict(),
        readOverlayFromIDBStrict(),
      ]);
      if (!legacySnap.ok || !chatSnap.ok || !overlaySnap.ok) {
        const readErrors = [legacySnap.error, chatSnap.error, overlaySnap.error]
          .filter(Boolean)
          .join('; ');
        throw new Error(
          `Không thể sao chụp trạng thái IndexedDB trước khi khôi phục (${readErrors || 'lỗi đọc'}). Đã hủy khôi phục để bảo toàn dữ liệu hiện tại.`
        );
      }

      const driver = getActiveDriver();
      const genState = getGenerationState();
      const journal: PendingRestoreJournal = {
        status: 'in_progress',
        startedAt: new Date().toISOString(),
        expectedGeneration: genState.activeGeneration,
        expectedRevision: genState.activeRevision,
        localStorageSnapshot: Array.from(preRestoreSnapshot.entries()),
        legacyIdbSnapshot: legacySnap.data,
        chatThreadsSnapshot: chatSnap.raw,
        overlaySnapshot: overlaySnap.data,
      };
      await driver.put('journal', PENDING_RESTORE_JOURNAL_KEY, journal);

      const rollbackAll = async (): Promise<string[]> => {
        const rollbackFailures: string[] = [];
        const lsFailed = rollbackLocalStorageSnapshotStrict(preRestoreSnapshot);
        for (const failedKey of lsFailed) {
          rollbackFailures.push(`localStorage:${failedKey}`);
        }
        const [legacyOk, overlayOk, chatOk] = await Promise.all([
          restoreLegacyIdbSnapshot(legacySnap.data),
          restoreOverlayIdbSnapshot(overlaySnap.data),
          restoreChatThreadsIdbSnapshot(chatSnap.raw),
        ]);
        if (!legacyOk) rollbackFailures.push('ScholarOSDB');
        if (!overlayOk) rollbackFailures.push('TutorOverlayIDB');
        if (!chatOk) rollbackFailures.push('ChatThreadsIDB');
        return rollbackFailures;
      };

      const throwWithRollback = async (baseMessage: string): Promise<never> => {
        const rollbackFailures = await rollbackAll();
        if (rollbackFailures.length === 0) {
          await driver.delete('journal', PENDING_RESTORE_JOURNAL_KEY).catch(() => undefined);
          throw new Error(`${baseMessage} Đã hoàn tác toàn bộ về trạng thái cũ.`);
        }
        throw new Error(
          `${baseMessage} Cảnh báo: hoàn tác gặp lỗi ở [${rollbackFailures.join(', ')}] (đã giữ nhật ký phục hồi để tự sửa khi tải lại).`
        );
      };

      const coreRecords: Array<{ store: CoreDomainStoreName; key: string; value: unknown }> = [
        { store: 'profile', key: LS_KEY, value: nextScholarData },
      ];
      for (const [key, val] of Object.entries(storageMap)) {
        if (key === LS_KEY || !ALLOWED_RESTORE_KEY_SET.has(key)) continue;
        coreRecords.push({
          store: mapStorageKeyToDomainStore(key),
          key,
          value: stripSensitiveKeys(val),
        });
      }

      if (typeof window !== 'undefined') {
        const writeFailures: string[] = [];
        for (const [key, val] of Object.entries(storageMap)) {
          if (!ALLOWED_RESTORE_KEY_SET.has(key)) continue;
          if (key === LS_KEY || key === CHAT_THREADS_KEY || key === TUTOR_OVERLAY_STORAGE_KEY) {
            continue;
          }
          try {
            const serialized =
              key === ACTIVE_THREAD_ID_KEY && typeof val === 'string'
                ? val
                : JSON.stringify(stripSensitiveKeys(val));
            window.localStorage.setItem(key, serialized);
            if (window.localStorage.getItem(key) !== serialized) {
              writeFailures.push(key);
            } else {
              restoredKeys.push(key);
            }
          } catch {
            writeFailures.push(key);
          }
        }

        if (writeFailures.length > 0) {
          await throwWithRollback(
            `Không thể ghi đầy đủ dữ liệu khôi phục (${writeFailures.length} khóa bị lỗi/đầy bộ nhớ).`
          );
        }
      }

      const hasLocalStorage = typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
      const hasIdb = typeof window !== 'undefined' && 'indexedDB' in window;
      const saveRes = await saveLocalDataStrict(nextScholarData);
      if (
        !saveRes.ok ||
        (hasLocalStorage && !saveRes.savedLocal) ||
        (hasIdb && !saveRes.savedIdb)
      ) {
        await throwWithRollback(
          saveRes.error ||
            'Không thể lưu đồng bộ hồ sơ chính vào localStorage/IndexedDB.'
        );
      }

      if (saveRes.savedLocal && typeof window !== 'undefined') {
        try {
          const readBackRaw = window.localStorage.getItem(LS_KEY);
          const readBackParsed = readBackRaw ? (JSON.parse(readBackRaw) as Partial<ScholarData>) : null;
          if (!readBackParsed || readBackParsed.updatedAt !== nextScholarData.updatedAt) {
            throw new Error('localStorage read-back mismatch');
          }
        } catch {
          await throwWithRollback('Xác thực đọc lại hồ sơ chính sau khôi phục thất bại.');
        }
      }
      restoredKeys.push(LS_KEY);

      try {
        if (storageMap[TUTOR_OVERLAY_STORAGE_KEY] && typeof storageMap[TUTOR_OVERLAY_STORAGE_KEY] === 'object') {
          await replaceTutorOverlaySnapshotDurable(
            stripSensitiveKeys(storageMap[TUTOR_OVERLAY_STORAGE_KEY]) as OverlayMap
          );
          restoredKeys.push(TUTOR_OVERLAY_STORAGE_KEY);
        }
        if (Array.isArray(storageMap[CHAT_THREADS_KEY])) {
          const cleanThreads = stripSensitiveKeys(
            storageMap[CHAT_THREADS_KEY]
          ) as ChatThread[];
          await saveChatThreadsDurable(cleanThreads);
          restoredChatThreads = cleanThreads;
          restoredKeys.push(CHAT_THREADS_KEY);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Lỗi ghi lịch sử chat/media vào IndexedDB.';
        await throwWithRollback(`Không thể ghi dữ liệu trò chuyện vào IndexedDB (${msg}).`);
      }

      try {
        await commitGenerationSnapshot({
          records: coreRecords,
          quarantineRecords: quarantineRecords.length > 0 ? quarantineRecords : undefined,
        });
        await driver.delete('journal', PENDING_RESTORE_JOURNAL_KEY).catch(() => undefined);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'lỗi giao dịch ScholarOSCore';
        await throwWithRollback(`Không thể hoàn tất giao dịch khôi phục nguyên tử: ${msg}.`);
      }
    } else if (validation.formatKind === 'legacy_scholar_data' && validation.legacyData) {
      const preRestoreSnapshot = captureLocalStorageSnapshotStrict(BACKUP_STORAGE_KEYS);
      const legacySnap = await loadFromIndexedDBStrict();
      if (!legacySnap.ok) {
        throw new Error(
          `Không thể sao chụp ScholarOSDB trước khi khôi phục tệp cũ (${legacySnap.error || 'lỗi đọc'}). Đã hủy khôi phục.`
        );
      }

      const driver = getActiveDriver();
      const genState = getGenerationState();
      const journal: PendingRestoreJournal = {
        status: 'in_progress',
        startedAt: new Date().toISOString(),
        expectedGeneration: genState.activeGeneration,
        expectedRevision: genState.activeRevision,
        localStorageSnapshot: Array.from(preRestoreSnapshot.entries()),
        legacyIdbSnapshot: legacySnap.data,
        chatThreadsSnapshot: undefined,
        overlaySnapshot: undefined,
      };
      await driver.put('journal', PENDING_RESTORE_JOURNAL_KEY, journal);

      const rollbackLegacyAll = async (): Promise<string[]> => {
        const failures: string[] = [];
        for (const k of rollbackLocalStorageSnapshotStrict(preRestoreSnapshot)) {
          failures.push(`localStorage:${k}`);
        }
        const ok = await restoreLegacyIdbSnapshot(legacySnap.data);
        if (!ok) failures.push('ScholarOSDB');
        if (failures.length === 0) {
          await driver.delete('journal', PENDING_RESTORE_JOURNAL_KEY).catch(() => undefined);
        }
        return failures;
      };

      const seed = createSeedData();
      const merged = mergeRestoredScholarData(validation.legacyData, currentData);
      const sanitized = sanitizeScholarData(merged, seed);
      nextScholarData = sanitized.data;
      quarantineRecords.push(...sanitized.quarantined);

      const hasLocalStorage = typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
      const hasIdb = typeof window !== 'undefined' && 'indexedDB' in window;
      const saveRes = await saveLocalDataStrict(nextScholarData);
      if (
        !saveRes.ok ||
        (hasLocalStorage && !saveRes.savedLocal) ||
        (hasIdb && !saveRes.savedIdb)
      ) {
        const rollbackFailures = await rollbackLegacyAll();
        throw new Error(
          `${saveRes.error || 'Không thể lưu hồ sơ khi khôi phục tệp sao lưu cũ.'}${rollbackFailures.length === 0 ? ' Đã hoàn tác về trạng thái cũ.' : ` Cảnh báo: hoàn tác gặp lỗi ở [${rollbackFailures.join(', ')}].`}`
        );
      }
      restoredKeys.push(LS_KEY);

      try {
        await commitGenerationSnapshot({
          records: [{ store: 'profile', key: LS_KEY, value: nextScholarData }],
          quarantineRecords: quarantineRecords.length > 0 ? quarantineRecords : undefined,
        });
        await driver.delete('journal', PENDING_RESTORE_JOURNAL_KEY).catch(() => undefined);
      } catch (err) {
        const rollbackFailures = await rollbackLegacyAll();
        throw new Error(
          `${err instanceof Error ? `Không thể hoàn tất giao dịch khôi phục nguyên tử: ${err.message}` : 'Không thể hoàn tất giao dịch khôi phục nguyên tử.'}${rollbackFailures.length === 0 ? ' Đã hoàn tác về trạng thái cũ.' : ` Cảnh báo: hoàn tác gặp lỗi ở [${rollbackFailures.join(', ')}].`}`
        );
      }
    } else {
      throw new Error('Không tìm thấy dữ liệu hợp lệ để khôi phục.');
    }

    if (typeof window !== 'undefined') {
      try {
        window.dispatchEvent(new CustomEvent(COMPANION_UPDATED_EVENT));
        window.dispatchEvent(new CustomEvent(CUSTOM_LESSONS_UPDATED_EVENT));
        window.dispatchEvent(new CustomEvent(GPA_UPDATED_EVENT));
        window.dispatchEvent(new CustomEvent('scholaros:cpp-arena-updated'));
      } catch {
        // Ignore event dispatch restrictions
      }
    }

    return {
      restoredScholarData: nextScholarData,
      restoredChatThreads,
      restoredKeys,
      quarantineCount: quarantineRecords.length,
      summary: validation.summary || computeSummaryFromStorage({ [LS_KEY]: nextScholarData }),
    };
  } finally {
    setRestoreInProgress(false);
  }
}

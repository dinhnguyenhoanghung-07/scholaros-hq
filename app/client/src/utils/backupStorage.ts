import { ChatThread, ScholarData, normalizeGeminiModelId } from '../types';
import {
  LS_KEY,
  loadFromIndexedDBStrict,
  resetDurableProfileWriteRevisionForGeneration,
  restoreLegacyIdbSnapshot,
  saveLocalDataStrict,
} from './storage';
import { createSeedData } from '../data/seedData';
import {
  broadcastRestoreLeaseState,
  commitGenerationSnapshot,
  getActiveDriver,
  getBootState,
  getGenerationState,
  isInjectedTestDriver,
  isStaleGenerationFenced,
  markRecoveryRequired,
  setRestoreInProgress,
  syncGenerationState,
} from '../storage/bootstrap';
import {
  getSharedMediaCommittedRevision,
  inspectSharedMediaPendingForExport,
  resetSharedMediaSyncStateForGeneration,
  withFullExportMediaBarrier,
} from '../storage/mediaSyncState';
import {
  PENDING_RESTORE_JOURNAL_KEY,
  captureLocalStorageSnapshotStrict,
  deletePendingRestoreJournalStrict,
  getCurrentTabId,
  rollbackLocalStorageSnapshotStrict,
  startRestoreLeaseHeartbeat,
  withRestoreExclusiveLock,
  type PendingRestoreJournal,
} from '../storage/restoreJournal';
import type { CoreDomainStoreName, GenerationMeta, QuarantineRecord } from '../storage/contracts';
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
  flushPendingChatThreadsPersist,
  getChatThreadsPersistVersionToken,
  hasPendingChatThreadsPersist,
  hydrateChatThreadsFromIDBStrict,
  readRawChatThreadsFromIDBStrict,
  restoreChatThreadsIdbSnapshot,
  saveChatThreadsDurable,
} from './chatStorage';
import {
  OverlayMap,
  TUTOR_OVERLAY_STORAGE_KEY,
  flushPendingTutorOverlayPersist,
  getTutorOverlayPersistVersionToken,
  hasPendingTutorOverlayPersist,
  readOverlayFromIDBStrict,
  replaceTutorOverlaySnapshotDurable,
  restoreOverlayIdbSnapshot,
} from './tutorOverlayStore';
import { clearChatTombstonesForRestore } from './chatTombstones';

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

const SUPPORTED_BINARY_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/gif',
  'image/webp',
]);

const SUPPORTED_VECTOR_IMAGE_MIMES = new Set(['image/svg+xml']);

const SUPPORTED_AUDIO_MIMES = new Set([
  'audio/wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/ogg',
  'audio/webm',
  'audio/mp4',
]);

const URL_FIELD_KEYS = new Set([
  'attachmentPreviewUrl',
  'illustrationUrl',
  'videoUrl',
  'imageUrl',
  'imageDataUrl',
  'dataUrl',
  'url',
]);

const OMITTED_QUICK_MEDIA_PLACEHOLDER = '[Media đã lược bỏ trong bản sao lưu nhanh]';

function decodeBase64ToBytes(cleanBase64: string): Uint8Array | null {
  try {
    if (typeof globalThis.atob === 'function') {
      const bin = globalThis.atob(cleanBase64);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        out[i] = bin.charCodeAt(i);
      }
      return out;
    }
    const buf = Buffer.from(cleanBase64, 'base64');
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  } catch {
    return null;
  }
}

function readAscii(bytes: Uint8Array, start: number, len: number): string {
  let out = '';
  for (let i = 0; i < len && start + i < bytes.length; i++) {
    out += String.fromCharCode(bytes[start + i]);
  }
  return out;
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  );
}

const PNG_CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function computePngCrc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = PNG_CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

const VALID_PNG_COLOR_BIT_DEPTHS: Record<number, readonly number[]> = {
  0: [1, 2, 4, 8, 16],
  2: [8, 16],
  3: [1, 2, 4, 8],
  4: [8, 16],
  6: [8, 16],
};

function validatePngBinary(bytes: Uint8Array): boolean {
  if (bytes.length < 33) return false;
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < 8; i++) {
    if (bytes[i] !== sig[i]) return false;
  }
  let offset = 8;
  let sawIhdr = false;
  let colorType = -1;
  let sawPlte = false;
  let sawIdat = false;
  let sawIend = false;
  while (offset + 12 <= bytes.length) {
    const chunkLen = readUint32BE(bytes, offset);
    const chunkType = readAscii(bytes, offset + 4, 4);
    const nextOffset = offset + 12 + chunkLen;
    if (nextOffset > bytes.length) return false;

    const expectedCrc = readUint32BE(bytes, offset + 8 + chunkLen);
    const actualCrc = computePngCrc32(bytes.subarray(offset + 4, offset + 8 + chunkLen));
    if (actualCrc !== expectedCrc) return false;

    if (!sawIhdr) {
      if (chunkType !== 'IHDR' || chunkLen !== 13) return false;
      const width = readUint32BE(bytes, offset + 8);
      const height = readUint32BE(bytes, offset + 12);
      const bitDepth = bytes[offset + 16];
      colorType = bytes[offset + 17];
      const compression = bytes[offset + 18];
      const filter = bytes[offset + 19];
      const interlace = bytes[offset + 20];
      const allowedDepths = VALID_PNG_COLOR_BIT_DEPTHS[colorType];
      if (
        width === 0 ||
        height === 0 ||
        !allowedDepths ||
        !allowedDepths.includes(bitDepth) ||
        compression !== 0 ||
        filter !== 0 ||
        (interlace !== 0 && interlace !== 1)
      ) {
        return false;
      }
      sawIhdr = true;
    } else if (chunkType === 'PLTE') {
      if (chunkLen === 0 || chunkLen % 3 !== 0) return false;
      sawPlte = true;
    } else if (chunkType === 'IDAT') {
      sawIdat = true;
    } else if (chunkType === 'IEND') {
      if (chunkLen !== 0) return false;
      sawIend = true;
      break;
    }
    offset = nextOffset;
  }
  if (colorType === 3 && !sawPlte) return false;
  return sawIhdr && sawIdat && sawIend;
}

function validateJpegBinary(bytes: Uint8Array): boolean {
  if (bytes.length < 16) return false;
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return false;

  let end = bytes.length;
  while (end > 4 && bytes[end - 1] === 0x00) end -= 1;
  if (end < 16 || bytes[end - 2] !== 0xff || bytes[end - 1] !== 0xd9) return false;

  let pos = 2;
  let sawSof = false;
  let sawSos = false;
  while (pos + 1 < end) {
    if (bytes[pos] !== 0xff) {
      pos += 1;
      continue;
    }
    while (pos < end && bytes[pos] === 0xff) pos += 1;
    if (pos >= end) break;
    const marker = bytes[pos++];
    if (marker === 0x00) continue;
    if (marker === 0xd9) {
      return sawSof && sawSos;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      continue;
    }
    if (pos + 2 > end) return false;
    const segLen = (bytes[pos] << 8) | bytes[pos + 1];
    if (segLen < 2 || pos + segLen > end) return false;

    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isSof) {
      if (segLen < 8) return false;
      const h = (bytes[pos + 3] << 8) | bytes[pos + 4];
      const w = (bytes[pos + 5] << 8) | bytes[pos + 6];
      if (h === 0 || w === 0) return false;
      sawSof = true;
    } else if (marker === 0xda) {
      sawSos = true;
      return sawSof && sawSos;
    }
    pos += segLen;
  }
  return false;
}

const VOID_SVG_ELEMENTS = new Set([
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'stop',
  'use',
  'image',
  'animate',
  'animatetransform',
  'set',
  'feoffset',
  'fegaussianblur',
  'feblend',
  'fecolormatrix',
  'fefuncr',
  'fefuncg',
  'fefuncb',
  'fefunca',
  'fecomposite',
  'femerge',
  'femergenode',
]);

function validateSvgXmlContent(text: string): boolean {
  if (!/<svg(?:\s|>)/i.test(text) || !/<\/svg\s*>/i.test(text)) return false;
  if (/<script\b|javascript:/i.test(text)) return false;

  if (typeof DOMParser === 'function') {
    try {
      const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
      if (doc.querySelector('parsererror')) return false;
      if (doc.documentElement?.localName?.toLowerCase() !== 'svg') return false;
    } catch {
      return false;
    }
  }

  // Strip XML declarations, comments, and DOCTYPE sections before structural tag-balance scan
  const cleaned = text
    .replace(/<\?[\s\S]*?\?>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '');

  const stack: string[] = [];
  let rootName: string | null = null;
  let i = 0;
  while (i < cleaned.length) {
    const openIdx = cleaned.indexOf('<', i);
    if (openIdx === -1) break;
    let closeIdx = openIdx + 1;
    let quote: string | null = null;
    while (closeIdx < cleaned.length) {
      const ch = cleaned[closeIdx];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '>') {
        break;
      }
      closeIdx += 1;
    }
    if (closeIdx >= cleaned.length || quote !== null) return false;

    const rawTag = cleaned.slice(openIdx + 1, closeIdx).trim();
    i = closeIdx + 1;
    if (!rawTag) return false;

    if (rawTag.startsWith('/')) {
      const tagName = rawTag.slice(1).trim().toLowerCase();
      if (!tagName || stack.length === 0) return false;
      const top = stack.pop();
      if (top !== tagName) return false;
    } else {
      const selfClosing = rawTag.endsWith('/');
      const nameMatch = /^([a-zA-Z_][\w:.-]*)/.exec(rawTag);
      if (!nameMatch) return false;
      const tagName = nameMatch[1].toLowerCase();
      if (!rootName) {
        rootName = tagName;
        if (rootName !== 'svg') return false;
      }
      if (!selfClosing && !VOID_SVG_ELEMENTS.has(tagName)) {
        stack.push(tagName);
      } else if (!selfClosing && VOID_SVG_ELEMENTS.has(tagName)) {
        // Explicit check below handles explicit closing tags for non-self-closed void elements
        stack.push(tagName);
      }
    }
  }
  return rootName === 'svg' && stack.length === 0;
}

function validateImageAudioBytes(mimeType: string, bytes: Uint8Array): boolean {
  if (mimeType === 'image/png') {
    return validatePngBinary(bytes);
  }
  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') {
    return validateJpegBinary(bytes);
  }
  if (mimeType === 'image/gif') {
    if (bytes.length < 14) return false;
    const hdr = readAscii(bytes, 0, 6);
    if (hdr !== 'GIF87a' && hdr !== 'GIF89a') return false;
    const w = bytes[6] | (bytes[7] << 8);
    const h = bytes[8] | (bytes[9] << 8);
    return w > 0 && h > 0 && bytes[bytes.length - 1] === 0x3b;
  }
  if (mimeType === 'image/webp') {
    if (bytes.length < 16) return false;
    if (readAscii(bytes, 0, 4) !== 'RIFF' || readAscii(bytes, 8, 4) !== 'WEBP') return false;
    const vp8 = readAscii(bytes, 12, 4);
    return vp8 === 'VP8 ' || vp8 === 'VP8L' || vp8 === 'VP8X';
  }
  if (mimeType === 'audio/wav') {
    return bytes.length >= 12 && readAscii(bytes, 0, 4) === 'RIFF' && readAscii(bytes, 8, 4) === 'WAVE';
  }
  if (mimeType === 'audio/ogg') {
    return bytes.length >= 4 && readAscii(bytes, 0, 4) === 'OggS';
  }
  if (mimeType === 'audio/mpeg' || mimeType === 'audio/mp3') {
    if (bytes.length < 3) return false;
    return readAscii(bytes, 0, 3) === 'ID3' || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
  }
  if (mimeType === 'audio/webm') {
    return (
      bytes.length >= 4 &&
      bytes[0] === 0x1a &&
      bytes[1] === 0x45 &&
      bytes[2] === 0xdf &&
      bytes[3] === 0xa3
    );
  }
  if (mimeType === 'audio/mp4') {
    return bytes.length >= 12 && readAscii(bytes, 4, 4) === 'ftyp';
  }
  return false;
}

export function parseAndValidateMediaDataUrl(dataUrl: string): {
  ok: boolean;
  mimeType?: string;
  decodedBytes?: number;
  error?: string;
} {
  const trimmed = dataUrl.trim();
  const match = DATA_URL_REGEX.exec(trimmed);
  if (!match) return { ok: false, error: 'Không đúng cú pháp data URL.' };

  const mimeType = match[1].toLowerCase();
  const isBase64 = Boolean(match[3]);
  const payload = match[4] ?? '';

  if (SUPPORTED_VECTOR_IMAGE_MIMES.has(mimeType)) {
    let text = payload;
    if (isBase64) {
      const clean = payload.replace(/\s+/g, '');
      if (clean.length === 0 || clean.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(clean)) {
        return { ok: false, error: 'Base64 SVG không hợp lệ.' };
      }
      const bytes = decodeBase64ToBytes(clean);
      if (!bytes || bytes.length === 0) return { ok: false, error: 'Giải mã SVG Base64 thất bại.' };
      const text = new TextDecoder().decode(bytes);
      return validateSvgXmlContent(text)
        ? { ok: true, mimeType, decodedBytes: bytes.length }
        : { ok: false, error: 'Nội dung SVG không hợp lệ.' };
    }
    try {
      text = decodeURIComponent(payload);
    } catch {
      text = payload;
    }
    return validateSvgXmlContent(text)
      ? { ok: true, mimeType, decodedBytes: payload.length }
      : { ok: false, error: 'Nội dung SVG không hợp lệ.' };
  }

  const isBinarySupported =
    SUPPORTED_BINARY_IMAGE_MIMES.has(mimeType) || SUPPORTED_AUDIO_MIMES.has(mimeType);
  if (!isBinarySupported) {
    return { ok: false, error: `MIME type không được hỗ trợ (${mimeType}).` };
  }
  if (!isBase64) {
    return { ok: false, error: `Media nhị phân (${mimeType}) bắt buộc dùng mã hóa Base64.` };
  }

  const clean = payload.replace(/\s+/g, '');
  if (clean.length === 0 || clean.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(clean)) {
    return { ok: false, error: 'Chuỗi Base64 không hợp lệ.' };
  }
  const bytes = decodeBase64ToBytes(clean);
  if (!bytes || bytes.length === 0 || !validateImageAudioBytes(mimeType, bytes)) {
    return { ok: false, error: `Nội dung nhị phân không khớp chuẩn ${mimeType}.` };
  }

  return { ok: true, mimeType, decodedBytes: bytes.length };
}

const STRICT_DATA_URI_PREFIX =
  /^\s*data:[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*(?:;[a-z0-9_.+-]+=[^;,]+)*(?:;base64)?,/i;

const MEDIA_CONTAINER_KEYS = new Set([
  'attachmentPreviewUrl',
  'illustrationUrl',
  'videoUrl',
  'imageUrl',
  'imageDataUrl',
  'dataUrl',
  'pastedImages',
  'attachments',
]);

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

function scanInlineMedia(
  value: unknown,
  parentKey?: string,
  depth = 0
): { valid: boolean; error?: string; imageUrls: string[] } {
  const emptyRes = { valid: true, imageUrls: [] as string[] };
  if (depth > 25 || value === null || value === undefined) return emptyRes;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return emptyRes;

    const isExplicitDataUri = STRICT_DATA_URI_PREFIX.test(trimmed);
    const inMediaField = Boolean(parentKey && MEDIA_CONTAINER_KEYS.has(parentKey));
    const looksLikeProtocolUrl =
      /^(https?:\/\/|media-ref:\/\/|blob:|\/)/i.test(trimmed);

    if (isExplicitDataUri || (inMediaField && !looksLikeProtocolUrl)) {
      const parsed = parseAndValidateMediaDataUrl(trimmed);
      if (!parsed.ok) {
        return {
          valid: false,
          error: `Tệp sao lưu chứa dữ liệu media nhúng không hợp lệ (${parsed.error || 'lỗi định dạng'}).`,
          imageUrls: [],
        };
      }
      return {
        valid: true,
        imageUrls: parsed.mimeType?.startsWith('image/') ? [trimmed] : [],
      };
    }
    return emptyRes;
  }

  if (Array.isArray(value)) {
    const collected: string[] = [];
    for (const item of value) {
      const res = scanInlineMedia(item, parentKey, depth + 1);
      if (!res.valid) return res;
      collected.push(...res.imageUrls);
    }
    return { valid: true, imageUrls: collected };
  }

  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const collected: string[] = [];

    if (typeof obj.mimeType === 'string' && typeof obj.data === 'string') {
      const mime = obj.mimeType.trim().toLowerCase();
      if (mime.startsWith('image/') || mime.startsWith('audio/')) {
        const constructedUrl = `data:${mime};base64,${obj.data.trim()}`;
        const parsed = parseAndValidateMediaDataUrl(constructedUrl);
        if (!parsed.ok) {
          return {
            valid: false,
            error: `Tệp đính kèm media nhúng không hợp lệ (${parsed.error || 'lỗi dữ liệu'}).`,
            imageUrls: [],
          };
        }
        if (mime.startsWith('image/')) {
          collected.push(constructedUrl);
        }
      }
    }

    for (const [k, v] of Object.entries(obj)) {
      const res = scanInlineMedia(v, k, depth + 1);
      if (!res.valid) return res;
      collected.push(...res.imageUrls);
    }
    return { valid: true, imageUrls: collected };
  }

  return emptyRes;
}

export async function verifyBrowserMediaDecodable(
  urls: readonly string[]
): Promise<{ ok: boolean; error?: string }> {
  if (typeof window === 'undefined' || typeof Image !== 'function') {
    return { ok: true };
  }
  const uniqueImages = Array.from(
    new Set(urls.filter((u) => typeof u === 'string' && /^\s*data:image\//i.test(u)))
  );
  for (const url of uniqueImages) {
    const ok = await new Promise<boolean>((resolve) => {
      try {
        const img = new Image();
        let settled = false;
        let decodeTimer: ReturnType<typeof setTimeout> | null = null;
        const outerTimer = setTimeout(() => done(false), 5000);
        const done = (val: boolean) => {
          if (settled) return;
          settled = true;
          clearTimeout(outerTimer);
          if (decodeTimer !== null) {
            clearTimeout(decodeTimer);
            decodeTimer = null;
          }
          resolve(val);
        };
        img.onload = () => {
          if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
            done(false);
            return;
          }
          if (typeof img.decode === 'function') {
            // In hidden/background tabs Chromium may stall img.decode() waiting for a compositor frame;
            // fall back off-compositor to createImageBitmap(img) while staying strictly fail-closed on errors.
            decodeTimer = setTimeout(() => {
              if (settled) return;
              if (typeof createImageBitmap === 'function') {
                createImageBitmap(img)
                  .then((bmp) => {
                    const valid = bmp.width > 0 && bmp.height > 0;
                    if (typeof bmp.close === 'function') bmp.close();
                    done(valid);
                  })
                  .catch(() => done(false));
              } else {
                done(Boolean(img.complete && img.naturalWidth > 0 && img.naturalHeight > 0));
              }
            }, 1000);
            img
              .decode()
              .then(() => done(img.naturalWidth > 0 && img.naturalHeight > 0))
              .catch(() => done(false));
          } else {
            done(true);
          }
        };
        img.onerror = () => done(false);
        img.src = url;
      } catch {
        resolve(false);
      }
    });
    if (!ok) {
      return {
        ok: false,
        error: 'Ảnh đính kèm trong bản sao lưu bị hỏng cấu trúc và không thể giải mã bằng trình duyệt.',
      };
    }
  }
  return { ok: true };
}

function collectLocalMediaBySha256(
  sources: unknown[],
  out: Map<string, string> = new Map(),
  depth = 0
): Map<string, string> {
  if (depth > 25) return out;
  for (const val of sources) {
    if (typeof val === 'string') {
      if (STRICT_DATA_URI_PREFIX.test(val) && parseAndValidateMediaDataUrl(val).ok) {
        out.set(sha256Sync(val), val);
      }
    } else if (Array.isArray(val)) {
      collectLocalMediaBySha256(val, out, depth + 1);
    } else if (val && typeof val === 'object') {
      collectLocalMediaBySha256(Object.values(val as Record<string, unknown>), out, depth + 1);
    }
  }
  return out;
}

function scrubStrandedMediaRefs<T>(value: T, depth = 0): T {
  if (depth > 25 || value === null || value === undefined) return value;
  if (typeof value === 'string') {
    return (value.startsWith('media-ref://') ? OMITTED_QUICK_MEDIA_PLACEHOLDER : value) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value
      .filter((item) => !(typeof item === 'string' && item.startsWith('media-ref://')))
      .map((item) => scrubStrandedMediaRefs(item, depth + 1)) as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (typeof v === 'string' && v.startsWith('media-ref://')) {
        if (URL_FIELD_KEYS.has(k)) {
          continue;
        }
        out[k] = OMITTED_QUICK_MEDIA_PLACEHOLDER;
      } else {
        out[k] = scrubStrandedMediaRefs(v, depth + 1);
      }
    }
    return out as T;
  }
  return value;
}

function rehydrateOrSanitizeMediaRefs<T>(
  value: T,
  mediaPayloads?: Record<string, BackupMediaPayloadEntry>,
  manifestById?: Map<string, BackupMediaManifestEntry>,
  localBySha256?: Map<string, string>,
  depth = 0
): T {
  if (depth > 25 || value === null || value === undefined) return value;
  if (typeof value === 'string') {
    if (value.startsWith('media-ref://')) {
      const id = value.slice('media-ref://'.length).trim();
      const resolved = resolveMediaRefUrl(value, mediaPayloads);
      if (resolved) return resolved as unknown as T;
      const manifestSha = manifestById?.get(id)?.sha256;
      if (manifestSha && localBySha256?.has(manifestSha)) {
        return localBySha256.get(manifestSha)! as unknown as T;
      }
      return OMITTED_QUICK_MEDIA_PLACEHOLDER as unknown as T;
    }
    return value;
  }
  if (Array.isArray(value)) {
    const next: unknown[] = [];
    for (const item of value) {
      if (typeof item === 'string' && item.startsWith('media-ref://')) {
        const id = item.slice('media-ref://'.length).trim();
        const resolved = resolveMediaRefUrl(item, mediaPayloads);
        if (resolved) {
          next.push(resolved);
          continue;
        }
        const manifestSha = manifestById?.get(id)?.sha256;
        if (manifestSha && localBySha256?.has(manifestSha)) {
          next.push(localBySha256.get(manifestSha)!);
        }
        // Drop omitted media-ref:// items inside arrays (e.g. pastedImages)
        continue;
      }
      next.push(rehydrateOrSanitizeMediaRefs(item, mediaPayloads, manifestById, localBySha256, depth + 1));
    }
    return next as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (typeof v === 'string' && v.startsWith('media-ref://')) {
        const id = v.slice('media-ref://'.length).trim();
        const resolved = resolveMediaRefUrl(v, mediaPayloads);
        if (resolved) {
          out[k] = resolved;
          continue;
        }
        const manifestSha = manifestById?.get(id)?.sha256;
        if (manifestSha && localBySha256?.has(manifestSha)) {
          out[k] = localBySha256.get(manifestSha)!;
          continue;
        }
        if (URL_FIELD_KEYS.has(k)) {
          continue;
        }
        out[k] = OMITTED_QUICK_MEDIA_PLACEHOLDER;
        continue;
      }
      out[k] = rehydrateOrSanitizeMediaRefs(v, mediaPayloads, manifestById, localBySha256, depth + 1);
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
      const clean = isBase64 ? payload.replace(/\s+/g, '') : payload;
      const pad = isBase64 ? (clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0) : 0;
      const sizeBytes = isBase64
        ? Math.max(0, Math.floor((clean.length * 3) / 4) - pad)
        : payload.length;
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
  const cleanedInput = scrubStrandedMediaRefs(stripSensitiveKeys(storageMap));
  const sanitizedStorage = offloadHeavyDataUrls(
    cleanedInput,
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

const UPGRADE_BLOCKED_MEDIA_ERROR =
  'Có một tab ScholarOS phiên bản cũ đang chặn nâng cấp cơ sở dữ liệu đồng bộ media (v1 -> v2). Vui lòng đóng hoặc tải lại các tab ScholarOS cũ rồi thử sao lưu lại.';

const CRASHED_MEDIA_WRITER_ERROR =
  'Phát hiện một tab ScholarOS trước đó đã đóng đột ngột khi dữ liệu trò chuyện hoặc media chưa kịp lưu hoàn tất xuống IndexedDB. Đã chặn tải bản sao lưu đầy đủ để tránh xuất tệp thiếu media.';

const COORDINATION_UNAVAILABLE_ERROR =
  'Không thể xác minh trạng thái đồng bộ dữ liệu media giữa các tab (bộ nhớ localStorage đầy hoặc Web Locks không khả dụng). Đã chặn tải bản sao lưu đầy đủ để tránh xuất tệp thiếu media.';

const PENDING_MEDIA_EXPORT_ERROR =
  'Dữ liệu trò chuyện hoặc media (từ tab này hoặc một tab ScholarOS khác) chưa lưu hoàn tất xuống bộ nhớ bền vững. Vui lòng thử sao lưu lại sau giây lát.';

function readCurrentGenerationKeyForExport(): string {
  const { activeGeneration, activeRevision } = getGenerationState();
  return `${activeGeneration}:${activeRevision}`;
}

async function ensureMediaQueuesFlushedForFullExport(
  maxAttempts = 4,
  retryDelayMs = 120
): Promise<string> {
  if (isStaleGenerationFenced()) {
    throw new Error(
      'Phiên hiện tại đã cũ so với thế hệ dữ liệu mới nhất. Vui lòng tải lại trang trước khi sao lưu đầy đủ.'
    );
  }
  const deadline = Date.now() + 4500;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const [chatFlushed, overlayFlushed] = await Promise.all([
      flushPendingChatThreadsPersist(),
      flushPendingTutorOverlayPersist(),
    ]);
    if (isStaleGenerationFenced()) {
      throw new Error(
        'Phiên hiện tại đã cũ so với thế hệ dữ liệu mới nhất. Vui lòng tải lại trang trước khi sao lưu đầy đủ.'
      );
    }
    const genKey = readCurrentGenerationKeyForExport();
    const shared = await inspectSharedMediaPendingForExport(genKey);
    if (shared.status === 'upgrade_blocked') {
      throw new Error(UPGRADE_BLOCKED_MEDIA_ERROR);
    }
    if (shared.status === 'crashed_pending') {
      throw new Error(CRASHED_MEDIA_WRITER_ERROR);
    }
    if (shared.status === 'coordination_unavailable') {
      throw new Error(COORDINATION_UNAVAILABLE_ERROR);
    }
    if (
      chatFlushed &&
      overlayFlushed &&
      !hasPendingChatThreadsPersist() &&
      !hasPendingTutorOverlayPersist() &&
      shared.status === 'clean'
    ) {
      return genKey;
    }
    if (attempt < maxAttempts - 1 && Date.now() + retryDelayMs < deadline) {
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    } else {
      break;
    }
  }
  throw new Error(PENDING_MEDIA_EXPORT_ERROR);
}

export async function buildFullScholarOSBackupPayloadAsync(
  liveData?: ScholarData
): Promise<ScholarOSBackupFile> {
  for (let consistencyAttempt = 0; consistencyAttempt < 2; consistencyAttempt++) {
    const genKey = await ensureMediaQueuesFlushedForFullExport();
    const chatTokenBefore = getChatThreadsPersistVersionToken();
    const overlayTokenBefore = getTutorOverlayPersistVersionToken();

    const barrierResult = await withFullExportMediaBarrier(
      genKey,
      async ({ snapshotRevBefore }) => {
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

        const sharedAfterRead = await inspectSharedMediaPendingForExport(genKey, {
          skipOriginLockProbe: true,
        });
        if (sharedAfterRead.status === 'upgrade_blocked') {
          throw new Error(UPGRADE_BLOCKED_MEDIA_ERROR);
        }
        if (sharedAfterRead.status === 'crashed_pending') {
          throw new Error(CRASHED_MEDIA_WRITER_ERROR);
        }
        if (sharedAfterRead.status === 'coordination_unavailable') {
          throw new Error(COORDINATION_UNAVAILABLE_ERROR);
        }

        const mutatedDuringRead =
          isStaleGenerationFenced() ||
          readCurrentGenerationKeyForExport() !== genKey ||
          hasPendingChatThreadsPersist() ||
          hasPendingTutorOverlayPersist() ||
          getChatThreadsPersistVersionToken() !== chatTokenBefore ||
          getTutorOverlayPersistVersionToken() !== overlayTokenBefore ||
          sharedAfterRead.status !== 'clean' ||
          getSharedMediaCommittedRevision(genKey) !== snapshotRevBefore;

        if (mutatedDuringRead) {
          return { mutated: true as const, sharedRevBefore: snapshotRevBefore };
        }
        return {
          mutated: false as const,
          sharedRevBefore: snapshotRevBefore,
          storageMap,
          chatSnap,
          overlaySnap,
        };
      }
    );

    if (!barrierResult.ok) {
      if (barrierResult.status === 'upgrade_blocked') {
        throw new Error(UPGRADE_BLOCKED_MEDIA_ERROR);
      }
      if (barrierResult.status === 'crashed_pending') {
        throw new Error(CRASHED_MEDIA_WRITER_ERROR);
      }
      if (barrierResult.status === 'coordination_unavailable') {
        throw new Error(COORDINATION_UNAVAILABLE_ERROR);
      }
      if (consistencyAttempt === 0 && !isStaleGenerationFenced()) {
        continue;
      }
      throw new Error(PENDING_MEDIA_EXPORT_ERROR);
    }

    if (barrierResult.value.mutated) {
      if (consistencyAttempt === 0 && !isStaleGenerationFenced()) {
        continue;
      }
      throw new Error(
        'Dữ liệu trò chuyện hoặc media đang thay đổi và chưa lưu hoàn tất. Vui lòng thử sao lưu lại sau giây lát.'
      );
    }

    const { sharedRevBefore, storageMap, chatSnap, overlaySnap } = barrierResult.value;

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
    const selfValidation = await validateBackupFileAsync(JSON.stringify(payload));
    if (!selfValidation.valid) {
      throw new Error(
        `Bản sao lưu đầy đủ không đạt kiểm tra toàn vẹn tự thân (${selfValidation.error || 'không hợp lệ'}).`
      );
    }

    const sharedFinal = await inspectSharedMediaPendingForExport(genKey);
    if (sharedFinal.status === 'upgrade_blocked') {
      throw new Error(UPGRADE_BLOCKED_MEDIA_ERROR);
    }
    if (sharedFinal.status === 'crashed_pending') {
      throw new Error(CRASHED_MEDIA_WRITER_ERROR);
    }
    if (sharedFinal.status === 'coordination_unavailable') {
      throw new Error(COORDINATION_UNAVAILABLE_ERROR);
    }
    if (
      isStaleGenerationFenced() ||
      readCurrentGenerationKeyForExport() !== genKey ||
      hasPendingChatThreadsPersist() ||
      hasPendingTutorOverlayPersist() ||
      getChatThreadsPersistVersionToken() !== chatTokenBefore ||
      getTutorOverlayPersistVersionToken() !== overlayTokenBefore ||
      sharedFinal.status !== 'clean' ||
      getSharedMediaCommittedRevision(genKey) !== sharedRevBefore
    ) {
      throw new Error(
        'Dữ liệu trò chuyện hoặc media vừa có cập nhật mới chưa kịp đưa vào bản sao lưu. Vui lòng thử sao lưu lại sau giây lát.'
      );
    }
    return payload;
  }

  throw new Error(
    'Dữ liệu trò chuyện hoặc media chưa lưu hoàn tất xuống bộ nhớ bền vững. Vui lòng thử sao lưu lại sau giây lát.'
  );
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
  const selfValidation = validateBackupFile(JSON.stringify(payload));
  if (!selfValidation.valid) {
    throw new Error(
      `Bản sao lưu nhanh không đạt kiểm tra toàn vẹn tự thân (${selfValidation.error || 'không hợp lệ'}).`
    );
  }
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
 * Asynchronous export enforcing full browser `Image.decode()` + sync integrity checks before downloading
 * either quick or full backup files (export/import parity).
 */
export async function exportScholarOSBackupAsync(
  liveData?: ScholarData,
  options?: { mode?: BackupMode }
): Promise<ExportBackupResult> {
  const mode: BackupMode = options?.mode === 'full' ? 'full' : 'quick';
  if (mode === 'full') {
    return exportFullScholarOSBackupAsync(liveData);
  }
  const payload = buildScholarOSBackupPayload(liveData, { mode: 'quick' });
  const selfValidation = await validateBackupFileAsync(JSON.stringify(payload));
  if (!selfValidation.valid) {
    throw new Error(
      `Bản sao lưu nhanh không đạt kiểm tra toàn vẹn tự thân (${selfValidation.error || 'không hợp lệ'}).`
    );
  }
  const datePart = new Date().toISOString().slice(0, 10);
  const fileName = `scholaros-backup-${datePart}.scholaros.json`;
  triggerBackupDownload(payload, fileName);
  return {
    fileName,
    exportedAt: payload.exportedAt,
    mode: 'quick',
    omittedMediaCount: payload.omittedMediaCount ?? 0,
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

    const manifestList: BackupMediaManifestEntry[] = Array.isArray(obj.mediaManifest)
      ? (obj.mediaManifest as BackupMediaManifestEntry[])
      : [];
    const manifestById = new Map<string, BackupMediaManifestEntry>();
    for (const item of manifestList) {
      if (item && typeof item.mediaId === 'string' && item.mediaId.trim()) {
        manifestById.set(item.mediaId.trim(), item);
      }
    }

    const isV3 = obj.schemaVersion === 3;
    const sizeTolerance = isV3 ? 0 : 2;

    if (rawMediaPayloads) {
      for (const [mediaId, entry] of Object.entries(rawMediaPayloads)) {
        const parsedMedia =
          entry && typeof entry === 'object' && typeof entry.dataUrl === 'string'
            ? parseAndValidateMediaDataUrl(entry.dataUrl)
            : { ok: false, error: 'Cấu trúc mediaPayload không hợp lệ.' };

        if (
          !entry ||
          typeof entry !== 'object' ||
          typeof entry.dataUrl !== 'string' ||
          !parsedMedia.ok ||
          typeof entry.sha256 !== 'string' ||
          typeof entry.mimeType !== 'string' ||
          entry.mimeType.trim().toLowerCase() !== parsedMedia.mimeType ||
          typeof entry.sizeBytes !== 'number' ||
          !Number.isFinite(entry.sizeBytes) ||
          entry.sizeBytes <= 0 ||
          Math.abs(entry.sizeBytes - (parsedMedia.decodedBytes ?? 0)) > sizeTolerance
        ) {
          return {
            valid: false,
            error: `Tệp sao lưu có tệp đính kèm (${mediaId}) bị hỏng định dạng Data URL, MIME type hoặc dung lượng (${parsedMedia.error || 'không khớp'}).`,
          };
        }
        const computed = sha256Sync(entry.dataUrl);
        if (computed !== entry.sha256) {
          return {
            valid: false,
            error: `Lỗi kiểm tra checksum media (${mediaId}): dữ liệu tệp sao lưu đã bị sửa hoặc hỏng.`,
          };
        }
        const manifestEntry = manifestById.get(mediaId);
        if (isV3) {
          if (
            !manifestEntry ||
            manifestEntry.omitted !== false ||
            typeof manifestEntry.mimeType !== 'string' ||
            manifestEntry.mimeType.trim().toLowerCase() !== parsedMedia.mimeType ||
            typeof manifestEntry.sizeBytes !== 'number' ||
            manifestEntry.sizeBytes !== entry.sizeBytes ||
            typeof manifestEntry.sha256 !== 'string' ||
            manifestEntry.sha256 !== entry.sha256
          ) {
            return {
              valid: false,
              error: `Thông tin mediaManifest (${mediaId}) thiếu hoặc không nhất quán với dữ liệu media đính kèm.`,
            };
          }
        } else if (manifestEntry) {
          if (
            manifestEntry.omitted === true ||
            (typeof manifestEntry.mimeType === 'string' &&
              manifestEntry.mimeType.trim().toLowerCase() !== parsedMedia.mimeType) ||
            (typeof manifestEntry.sha256 === 'string' &&
              manifestEntry.sha256 !== entry.sha256)
          ) {
            return {
              valid: false,
              error: `Thông tin mediaManifest (${mediaId}) không nhất quán với dữ liệu media đính kèm.`,
            };
          }
        }
      }
    }

    const inlineMediaScan = scanInlineMedia(filteredStorage);
    if (!inlineMediaScan.valid) {
      return {
        valid: false,
        error: inlineMediaScan.error,
      };
    }

    const mediaRefScan = scanMediaRefs(filteredStorage);
    if (mediaRefScan.hasEmptyRef) {
      return {
        valid: false,
        error: 'Tệp sao lưu chứa tham chiếu media rỗng (media-ref://). Đã chặn khôi phục để bảo vệ dữ liệu.',
      };
    }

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
    const legacyMediaScan = scanInlineMedia(cleanLegacy);
    if (!legacyMediaScan.valid) {
      return {
        valid: false,
        error: legacyMediaScan.error,
      };
    }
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

export function collectValidationImageUrls(validation: BackupValidationResult): string[] {
  const urls: string[] = [];
  if (validation.parsedBackup?.mediaPayloads) {
    for (const entry of Object.values(validation.parsedBackup.mediaPayloads)) {
      if (entry && typeof entry.dataUrl === 'string' && /^\s*data:image\//i.test(entry.dataUrl)) {
        urls.push(entry.dataUrl);
      }
    }
  }
  if (validation.parsedBackup?.storage) {
    const inlineRes = scanInlineMedia(validation.parsedBackup.storage);
    if (inlineRes.valid) {
      urls.push(...inlineRes.imageUrls);
    }
  }
  if (validation.legacyData) {
    const legacyRes = scanInlineMedia(validation.legacyData);
    if (legacyRes.valid) {
      urls.push(...legacyRes.imageUrls);
    }
  }
  return Array.from(new Set(urls));
}

export async function validateBackupFileAsync(rawText: string): Promise<BackupValidationResult> {
  const syncRes = validateBackupFile(rawText);
  if (!syncRes.valid) return syncRes;

  const decodeRes = await verifyBrowserMediaDecodable(collectValidationImageUrls(syncRes));
  if (!decodeRes.ok) {
    return {
      valid: false,
      error: decodeRes.error,
    };
  }
  return syncRes;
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

  return withRestoreExclusiveLock(async () => {
    const driver = getActiveDriver();
    const browserMissingIdb =
      typeof window !== 'undefined' &&
      (!('indexedDB' in window) || !window.indexedDB);
    if (
      typeof window !== 'undefined' &&
      !isInjectedTestDriver() &&
      (browserMissingIdb || driver.kind !== 'indexeddb' || getBootState() === 'degraded')
    ) {
      throw new Error(
        'Trình duyệt hiện không có bộ nhớ bền vững IndexedDB (ScholarOSCore). Đã chặn khôi phục để tránh mất dữ liệu khi tải lại trang.'
      );
    }

    const decodeCheck = await verifyBrowserMediaDecodable(collectValidationImageUrls(validation));
    if (!decodeCheck.ok) {
      throw new Error(
        decodeCheck.error || 'Ảnh đính kèm trong bản sao lưu bị hỏng, không thể khôi phục.'
      );
    }

    let liveMeta: GenerationMeta | null = null;
    let existingJournal: PendingRestoreJournal | null = null;
    try {
      [liveMeta, existingJournal] = await Promise.all([
        driver.get<GenerationMeta>('meta', 'generations'),
        driver.get<PendingRestoreJournal>('journal', PENDING_RESTORE_JOURNAL_KEY),
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'lỗi đọc bộ nhớ lõi';
      const errMsg = `Không thể kiểm tra nhật ký phục hồi (pending_restore): ${msg}. Đã chặn khôi phục.`;
      markRecoveryRequired(errMsg);
      throw new Error(errMsg);
    }

    if (liveMeta) {
      syncGenerationState(liveMeta);
    }

    if (existingJournal && existingJournal.status === 'in_progress') {
      const genMatches =
        !liveMeta ||
        (liveMeta.activeGeneration === existingJournal.expectedGeneration &&
          liveMeta.revision === existingJournal.expectedRevision);
      if (genMatches) {
        const msg =
          'Phát hiện nhật ký phục hồi (pending_restore) chưa được giải quyết từ lần khôi phục lỗi trước đó. Đã chặn ghi đè — vui lòng tải lại trang để hoàn tất phục hồi trạng thái cũ trước khi khôi phục mới.';
        markRecoveryRequired(msg);
        throw new Error(msg);
      }
      const staleDeleteErr = await deletePendingRestoreJournalStrict(driver);
      if (staleDeleteErr) {
        markRecoveryRequired(staleDeleteErr);
        throw new Error(staleDeleteErr);
      }
    }

    const ownerTabId = getCurrentTabId();
    const restoredKeys: string[] = [];
    const quarantineRecords: QuarantineRecord[] = [];
    let nextScholarData = currentData;
    let restoredChatThreads: ChatThread[] | undefined;

    setRestoreInProgress(true);
    broadcastRestoreLeaseState(true);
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

        const manifestById = new Map<string, BackupMediaManifestEntry>();
        for (const item of validation.parsedBackup.mediaManifest || []) {
          if (item && typeof item.mediaId === 'string' && item.mediaId.trim()) {
            manifestById.set(item.mediaId.trim(), item);
          }
        }
        const localBySha256 = collectLocalMediaBySha256([
          currentData,
          legacySnap.data,
          chatSnap.raw,
          overlaySnap.data,
          Array.from(preRestoreSnapshot.values()),
        ]);

        const storageMap = rehydrateOrSanitizeMediaRefs(
          validation.parsedBackup.storage,
          mediaPayloads,
          manifestById,
          localBySha256
        );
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

        const willMutateOverlay = Boolean(
          storageMap[TUTOR_OVERLAY_STORAGE_KEY] &&
            typeof storageMap[TUTOR_OVERLAY_STORAGE_KEY] === 'object'
        );
        const willMutateChat = Array.isArray(storageMap[CHAT_THREADS_KEY]);

        const genState = getGenerationState();
        const journal: PendingRestoreJournal = {
          status: 'in_progress',
          startedAt: new Date().toISOString(),
          expectedGeneration: genState.activeGeneration,
          expectedRevision: genState.activeRevision,
          restoreScope: 'full_profile',
          ownerTabId,
          heartbeatAt: Date.now(),
          localStorageSnapshot: Array.from(preRestoreSnapshot.entries()),
          storeSnapshots: {
            legacyIdb: {
              captured: true,
              present: legacySnap.data !== null && legacySnap.data !== undefined,
              value: legacySnap.data ?? null,
            },
            chatThreads: willMutateChat
              ? {
                  captured: true,
                  present: chatSnap.raw !== null && chatSnap.raw !== undefined,
                  value: chatSnap.raw ?? null,
                }
              : { captured: false },
            overlay: willMutateOverlay
              ? {
                  captured: true,
                  present: overlaySnap.data !== null && overlaySnap.data !== undefined,
                  value: overlaySnap.data ?? null,
                }
              : { captured: false },
          },
          legacyIdbSnapshot: legacySnap.data ?? null,
          ...(willMutateChat ? { chatThreadsSnapshot: chatSnap.raw ?? null } : {}),
          ...(willMutateOverlay ? { overlaySnapshot: overlaySnap.data ?? null } : {}),
        };
        await driver.put('journal', PENDING_RESTORE_JOURNAL_KEY, journal);
        const stopFullLease = startRestoreLeaseHeartbeat(driver, journal, ownerTabId);

        const rollbackAll = async (): Promise<string[]> => {
          const rollbackFailures: string[] = [];
          const lsFailed = rollbackLocalStorageSnapshotStrict(preRestoreSnapshot);
          for (const failedKey of lsFailed) {
            rollbackFailures.push(`localStorage:${failedKey}`);
          }
          const [legacyOk, overlayOk, chatOk] = await Promise.all([
            restoreLegacyIdbSnapshot(legacySnap.data),
            willMutateOverlay ? restoreOverlayIdbSnapshot(overlaySnap.data) : Promise.resolve(true),
            willMutateChat ? restoreChatThreadsIdbSnapshot(chatSnap.raw) : Promise.resolve(true),
          ]);
          if (!legacyOk) rollbackFailures.push('ScholarOSDB');
          if (!overlayOk) rollbackFailures.push('TutorOverlayIDB');
          if (!chatOk) rollbackFailures.push('ChatThreadsIDB');
          return rollbackFailures;
        };

        const throwWithRollback = async (baseMessage: string): Promise<never> => {
          const rollbackFailures = await rollbackAll();
          if (rollbackFailures.length === 0) {
            const deleteErr = await deletePendingRestoreJournalStrict(driver);
            if (deleteErr) {
              markRecoveryRequired(deleteErr);
              throw new Error(`${baseMessage} Đã hoàn tác dữ liệu nhưng ${deleteErr}`);
            }
            throw new Error(`${baseMessage} Đã hoàn tác toàn bộ về trạng thái cũ.`);
          }
          const warnMsg = `${baseMessage} Cảnh báo: hoàn tác gặp lỗi ở [${rollbackFailures.join(', ')}] (đã giữ nhật ký phục hồi để tự sửa khi tải lại).`;
          markRecoveryRequired(warnMsg);
          throw new Error(warnMsg);
        };

        try {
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

          const hasLocalStorage =
            typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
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
              const readBackParsed = readBackRaw
                ? (JSON.parse(readBackRaw) as Partial<ScholarData>)
                : null;
              if (!readBackParsed || readBackParsed.updatedAt !== nextScholarData.updatedAt) {
                throw new Error('localStorage read-back mismatch');
              }
            } catch {
              await throwWithRollback('Xác thực đọc lại hồ sơ chính sau khôi phục thất bại.');
            }
          }
          restoredKeys.push(LS_KEY);

          try {
            if (willMutateOverlay) {
              await replaceTutorOverlaySnapshotDurable(
                stripSensitiveKeys(storageMap[TUTOR_OVERLAY_STORAGE_KEY]) as OverlayMap
              );
              restoredKeys.push(TUTOR_OVERLAY_STORAGE_KEY);
            }
            if (willMutateChat) {
              const cleanThreads = stripSensitiveKeys(
                storageMap[CHAT_THREADS_KEY]
              ) as ChatThread[];
              await saveChatThreadsDurable(cleanThreads);
              restoredChatThreads = cleanThreads;
              restoredKeys.push(CHAT_THREADS_KEY);
            }
          } catch (err) {
            const msg =
              err instanceof Error ? err.message : 'Lỗi ghi lịch sử chat/media vào IndexedDB.';
            await throwWithRollback(`Không thể ghi dữ liệu trò chuyện vào IndexedDB (${msg}).`);
          }

          const verifyOwnedJournal = await driver
            .get<PendingRestoreJournal>('journal', PENDING_RESTORE_JOURNAL_KEY)
            .catch(() => null);
          if (!verifyOwnedJournal || verifyOwnedJournal.ownerTabId !== ownerTabId) {
            await throwWithRollback('Phát hiện xung đột khôi phục từ tab khác.');
          }

          try {
            const committedMeta = await commitGenerationSnapshot({
              expectedJournalOwnerTabId: ownerTabId,
              records: coreRecords,
              quarantineRecords: quarantineRecords.length > 0 ? quarantineRecords : undefined,
            });
            const nextGenKey = `${committedMeta.activeGeneration}:${committedMeta.revision}`;
            await clearChatTombstonesForRestore(nextGenKey);
            await resetDurableProfileWriteRevisionForGeneration(nextGenKey);
            resetSharedMediaSyncStateForGeneration(nextGenKey);
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'lỗi giao dịch ScholarOSCore';
            await throwWithRollback(`Không thể hoàn tất giao dịch khôi phục nguyên tử: ${msg}.`);
          }

          const postCommitCleanupErr = await deletePendingRestoreJournalStrict(driver);
          if (postCommitCleanupErr) {
            markRecoveryRequired(postCommitCleanupErr);
            throw new Error(
              `Đã khôi phục dữ liệu nhưng ${postCommitCleanupErr} Vui lòng tải lại trang.`
            );
          }
        } finally {
          stopFullLease();
        }
      } else if (validation.formatKind === 'legacy_scholar_data' && validation.legacyData) {
        const preRestoreSnapshot = captureLocalStorageSnapshotStrict([LS_KEY]);
        const legacySnap = await loadFromIndexedDBStrict();
        if (!legacySnap.ok) {
          throw new Error(
            `Không thể sao chụp ScholarOSDB trước khi khôi phục tệp cũ (${legacySnap.error || 'lỗi đọc'}). Đã hủy khôi phục.`
          );
        }

        const genState = getGenerationState();
        const journal: PendingRestoreJournal = {
          status: 'in_progress',
          startedAt: new Date().toISOString(),
          expectedGeneration: genState.activeGeneration,
          expectedRevision: genState.activeRevision,
          restoreScope: 'legacy_scholar_data',
          ownerTabId,
          heartbeatAt: Date.now(),
          localStorageSnapshot: Array.from(preRestoreSnapshot.entries()),
          storeSnapshots: {
            legacyIdb: {
              captured: true,
              present: legacySnap.data !== null && legacySnap.data !== undefined,
              value: legacySnap.data ?? null,
            },
            chatThreads: { captured: false },
            overlay: { captured: false },
          },
          legacyIdbSnapshot: legacySnap.data ?? null,
        };
        await driver.put('journal', PENDING_RESTORE_JOURNAL_KEY, journal);
        const stopLegacyLease = startRestoreLeaseHeartbeat(driver, journal, ownerTabId);

        const rollbackLegacyAll = async (): Promise<string[]> => {
          const failures: string[] = [];
          for (const k of rollbackLocalStorageSnapshotStrict(preRestoreSnapshot)) {
            failures.push(`localStorage:${k}`);
          }
          const ok = await restoreLegacyIdbSnapshot(legacySnap.data);
          if (!ok) failures.push('ScholarOSDB');
          if (failures.length === 0) {
            const delErr = await deletePendingRestoreJournalStrict(driver);
            if (delErr) {
              failures.push('journal_cleanup');
            }
          }
          if (failures.length > 0) {
            markRecoveryRequired(
              `Hoàn tác tệp sao lưu cũ gặp lỗi ở [${failures.join(', ')}].`
            );
          }
          return failures;
        };

        try {
          const seed = createSeedData();
          const merged = mergeRestoredScholarData(validation.legacyData, currentData);
          const sanitized = sanitizeScholarData(merged, seed);
          nextScholarData = sanitized.data;
          quarantineRecords.push(...sanitized.quarantined);

          const hasLocalStorage =
            typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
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

          const verifyOwnedJournal = await driver
            .get<PendingRestoreJournal>('journal', PENDING_RESTORE_JOURNAL_KEY)
            .catch(() => null);
          if (!verifyOwnedJournal || verifyOwnedJournal.ownerTabId !== ownerTabId) {
            const rollbackFailures = await rollbackLegacyAll();
            throw new Error(
              `Phát hiện xung đột khôi phục từ tab khác.${rollbackFailures.length === 0 ? ' Đã hoàn tác về trạng thái cũ.' : ` Cảnh báo: hoàn tác gặp lỗi ở [${rollbackFailures.join(', ')}].`}`
            );
          }

          try {
            const committedMeta = await commitGenerationSnapshot({
              expectedJournalOwnerTabId: ownerTabId,
              records: [{ store: 'profile', key: LS_KEY, value: nextScholarData }],
              quarantineRecords: quarantineRecords.length > 0 ? quarantineRecords : undefined,
            });
            const nextGenKey = `${committedMeta.activeGeneration}:${committedMeta.revision}`;
            await clearChatTombstonesForRestore(nextGenKey);
            await resetDurableProfileWriteRevisionForGeneration(nextGenKey);
            resetSharedMediaSyncStateForGeneration(nextGenKey);
          } catch (err) {
            const rollbackFailures = await rollbackLegacyAll();
            throw new Error(
              `${err instanceof Error ? `Không thể hoàn tất giao dịch khôi phục nguyên tử: ${err.message}` : 'Không thể hoàn tất giao dịch khôi phục nguyên tử.'}${rollbackFailures.length === 0 ? ' Đã hoàn tác về trạng thái cũ.' : ` Cảnh báo: hoàn tác gặp lỗi ở [${rollbackFailures.join(', ')}].`}`
            );
          }

          const postCommitCleanupErr = await deletePendingRestoreJournalStrict(driver);
          if (postCommitCleanupErr) {
            markRecoveryRequired(postCommitCleanupErr);
            throw new Error(
              `Đã khôi phục dữ liệu cũ nhưng ${postCommitCleanupErr} Vui lòng tải lại trang.`
            );
          }
        } finally {
          stopLegacyLease();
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
      broadcastRestoreLeaseState(false);
      setRestoreInProgress(false);
    }
  });
}

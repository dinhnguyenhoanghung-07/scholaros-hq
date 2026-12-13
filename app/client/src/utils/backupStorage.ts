import { ScholarData, normalizeGeminiModelId } from '../types';
import { LS_KEY, saveLocalData } from './storage';
import { COMPANION_STORAGE_KEY, COMPANION_UPDATED_EVENT } from './companionStorage';
import { CUSTOM_LESSONS_STORAGE_KEY, CUSTOM_LESSONS_UPDATED_EVENT } from './customStudyPackStorage';
import { CURRICULUM_DONE_DATES_LS_KEY, LESSON_PROGRESS_LS_KEY } from './subjectsStorage';
import { GPA_UPDATED_EVENT } from './plannerToolsStorage';
import {
  ACTIVE_THREAD_ID_KEY,
  CHAT_THREADS_KEY,
  loadChatThreads,
  saveChatThreads,
} from './chatStorage';
import {
  OverlayMap,
  TUTOR_OVERLAY_STORAGE_KEY,
  replaceTutorOverlaySnapshot,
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

export interface BackupMediaManifestEntry {
  mediaId: string;
  mimeType: string;
  sizeBytes: number;
  updatedAt: string;
}

export interface ScholarOSBackupFile {
  format: 'scholaros-backup';
  schemaVersion: 1 | 2 | 3;
  appName: 'ScholarOS';
  exportedAt: string;
  updatedAt?: string;
  storage: Record<string, unknown>;
  mediaManifest?: BackupMediaManifestEntry[];
  summary: BackupSummaryCounts;
}

const HEAVY_MEDIA_THRESHOLD_BYTES = 50_000;

function offloadHeavyDataUrls<T>(
  value: T,
  nowIso: string,
  manifest: BackupMediaManifestEntry[] = [],
  depth = 0
): T {
  if (depth > 25 || value === null || value === undefined) return value;
  if (typeof value === 'string') {
    const match = /^data:([^;,]+)(?:;base64)?,/i.exec(value);
    if (match) {
      const payload = value.slice(match[0].length);
      const isBase64 = /;base64,/i.test(match[0]);
      const sizeBytes = isBase64 ? Math.floor((payload.length * 3) / 4) : payload.length;
      if (sizeBytes > HEAVY_MEDIA_THRESHOLD_BYTES) {
        const mediaId = `med_bkp_${String(manifest.length + 1).padStart(3, '0')}`;
        manifest.push({
          mediaId,
          mimeType: match[1].toLowerCase(),
          sizeBytes,
          updatedAt: nowIso,
        });
        return `media-ref://${mediaId}` as unknown as T;
      }
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => offloadHeavyDataUrls(item, nowIso, manifest, depth + 1)) as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = offloadHeavyDataUrls(v, nowIso, manifest, depth + 1);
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
  summary?: BackupSummaryCounts;
  parsedBackup?: ScholarOSBackupFile;
  legacyData?: Partial<ScholarData>;
}

export interface ExportBackupResult {
  fileName: string;
  exportedAt: string;
  summary: BackupSummaryCounts;
}

export interface RestoreBackupResult {
  restoredScholarData: ScholarData;
  restoredKeys: string[];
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

export function buildScholarOSBackupPayload(liveData?: ScholarData): ScholarOSBackupFile {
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

  // Final defense-in-depth scrub pass across the entire payload & offload heavy base64 (>50KB)
  const exportedAt = new Date().toISOString();
  const mediaManifest: BackupMediaManifestEntry[] = [];
  const sanitizedStorage = offloadHeavyDataUrls(
    stripSensitiveKeys(storageMap),
    exportedAt,
    mediaManifest
  );
  const summary = computeSummaryFromStorage(sanitizedStorage);

  return {
    format: 'scholaros-backup',
    schemaVersion: 3,
    appName: 'ScholarOS',
    exportedAt,
    updatedAt: exportedAt,
    storage: sanitizedStorage,
    ...(mediaManifest.length > 0 ? { mediaManifest } : {}),
    summary,
  };
}

/**
 * Exports all ScholarOS localStorage learning data into `scholaros-backup-YYYY-MM-DD.scholaros.json`.
 * Automatically strips all API keys (`apiKey`, `geminiApiKey`, `customApiKey`), PIN hashes, and Supabase secrets.
 */
export function exportScholarOSBackup(liveData?: ScholarData): ExportBackupResult {
  const payload = buildScholarOSBackupPayload(liveData);
  const datePart = new Date().toISOString().slice(0, 10);
  const fileName = `scholaros-backup-${datePart}.scholaros.json`;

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

  return {
    fileName,
    exportedAt: payload.exportedAt,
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

    const summary = computeSummaryFromStorage(filteredStorage);
    const exportedAt =
      typeof obj.exportedAt === 'string' && obj.exportedAt.trim() ? obj.exportedAt : undefined;
    const nowIso = exportedAt || new Date().toISOString();
    const migratedManifest: BackupMediaManifestEntry[] = Array.isArray(obj.mediaManifest)
      ? (obj.mediaManifest as BackupMediaManifestEntry[])
      : [];
    const normalizedStorage = offloadHeavyDataUrls(filteredStorage, nowIso, migratedManifest);

    const normalizedBackup: ScholarOSBackupFile = {
      format: 'scholaros-backup',
      schemaVersion: obj.schemaVersion === 3 ? 3 : 2,
      appName: 'ScholarOS',
      exportedAt: nowIso,
      updatedAt: typeof obj.updatedAt === 'string' && obj.updatedAt.trim() ? obj.updatedAt : nowIso,
      storage: normalizedStorage,
      ...(migratedManifest.length > 0 ? { mediaManifest: migratedManifest } : {}),
      summary,
    };

    return {
      valid: true,
      formatKind: 'full_profile',
      exportedAt,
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

/**
 * Safely restores a validated ScholarOS backup into localStorage + IndexedDB while strictly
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
  let nextScholarData = currentData;

  if (validation.formatKind === 'full_profile' && validation.parsedBackup) {
    const storageMap = validation.parsedBackup.storage;

    const incomingMain =
      storageMap[LS_KEY] && typeof storageMap[LS_KEY] === 'object'
        ? (storageMap[LS_KEY] as Partial<ScholarData>)
        : undefined;
    nextScholarData = mergeRestoredScholarData(incomingMain, currentData);

    const preRestoreSnapshot = new Map<string, string | null>();
    if (typeof window !== 'undefined') {
      for (const key of BACKUP_STORAGE_KEYS) {
        try {
          preRestoreSnapshot.set(key, window.localStorage.getItem(key));
        } catch {
          preRestoreSnapshot.set(key, null);
        }
      }

      const writeFailures: string[] = [];
      for (const [key, val] of Object.entries(storageMap)) {
        if (!ALLOWED_RESTORE_KEY_SET.has(key)) continue;
        if (key === LS_KEY) continue; // Written via saveLocalData with preserved API key below
        try {
          const serialized =
            key === ACTIVE_THREAD_ID_KEY && typeof val === 'string'
              ? val
              : JSON.stringify(stripSensitiveKeys(val));
          window.localStorage.setItem(key, serialized);
          if (window.localStorage.getItem(key) === null) {
            writeFailures.push(key);
          } else {
            restoredKeys.push(key);
          }
        } catch {
          writeFailures.push(key);
        }
      }

      if (writeFailures.length > 0) {
        for (const [key, prevVal] of preRestoreSnapshot.entries()) {
          try {
            if (prevVal === null) window.localStorage.removeItem(key);
            else window.localStorage.setItem(key, prevVal);
          } catch {
            // Best-effort rollback
          }
        }
        throw new Error(
          `Không thể ghi đầy đủ dữ liệu khôi phục (${writeFailures.length} khóa bị lỗi/đầy bộ nhớ). Đã hoàn tác về trạng thái cũ để tránh mất dữ liệu.`
        );
      }
    }

    try {
      await saveLocalData(nextScholarData);
      if (typeof window !== 'undefined' && !window.localStorage.getItem(LS_KEY)) {
        throw new Error('localStorage verification failed for main profile');
      }
      restoredKeys.push(LS_KEY);
    } catch {
      for (const [key, prevVal] of preRestoreSnapshot.entries()) {
        try {
          if (prevVal === null) window.localStorage.removeItem(key);
          else window.localStorage.setItem(key, prevVal);
        } catch {
          // Best-effort rollback
        }
      }
      throw new Error(
        'Bộ nhớ trình duyệt bị đầy hoặc bị chặn khi khôi phục hồ sơ chính. Đã hoàn tác về trạng thái cũ.'
      );
    }

    if (storageMap[TUTOR_OVERLAY_STORAGE_KEY] && typeof storageMap[TUTOR_OVERLAY_STORAGE_KEY] === 'object') {
      replaceTutorOverlaySnapshot(
        stripSensitiveKeys(storageMap[TUTOR_OVERLAY_STORAGE_KEY]) as OverlayMap
      );
    }
    if (storageMap[CHAT_THREADS_KEY]) {
      saveChatThreads(loadChatThreads());
    }
  } else if (validation.formatKind === 'legacy_scholar_data' && validation.legacyData) {
    nextScholarData = mergeRestoredScholarData(validation.legacyData, currentData);
    await saveLocalData(nextScholarData);
    restoredKeys.push(LS_KEY);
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
    restoredKeys,
    summary: validation.summary || computeSummaryFromStorage({ [LS_KEY]: nextScholarData }),
  };
}

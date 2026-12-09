import type {
  CourseStateV2,
  ExtractedMediaBlob,
  MediaManifestEntry,
  MigrationResult,
  QuickImportSm2Card,
  ScholarOSBackupV2,
  Sm2CardV2,
} from './schema.v2.ts';

export const HEAVY_MEDIA_THRESHOLD_BYTES = 50_000;

const SENSITIVE_KEY_NAMES = new Set([
  'apikey',
  'apikeys',
  'geminiapikey',
  'customkeys',
  'customapikeys',
  'userapikey',
  'pin',
  'pinhash',
  'securitypin',
  'xscholartoken',
  'authsecret',
]);

const DEFAULT_GUIDE_DATA_VERSION = '2026.12.1';

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function estimateDataUrlBytes(value: string): { mimeType: string; sizeBytes: number } | null {
  const match = /^data:([^;,]+)(?:;base64)?,/i.exec(value);
  if (!match) return null;
  const mimeType = match[1].toLowerCase();
  const payload = value.slice(match[0].length);
  const isBase64 = /;base64,/i.test(match[0]);
  const sizeBytes = isBase64 ? Math.floor((payload.length * 3) / 4) : payload.length;
  return { mimeType, sizeBytes };
}

function inferMediaType(mimeType: string): MediaManifestEntry['type'] {
  if (mimeType.startsWith('image/')) return 'image_8k';
  if (mimeType === 'application/pdf') return 'pdf_syllabus';
  if (mimeType.startsWith('audio/')) return 'audio';
  return 'attachment';
}

interface SanitizeContext {
  nowIso: string;
  extractedBlobs: ExtractedMediaBlob[];
  manifestMap: Map<string, MediaManifestEntry>;
  strippedSensitiveKeys: number;
  mediaCounter: number;
}

function sanitizeAndOffloadValue(value: unknown, ctx: SanitizeContext, depth = 0): unknown {
  if (depth > 25) return value;

  if (typeof value === 'string') {
    const info = estimateDataUrlBytes(value);
    if (info && info.sizeBytes > HEAVY_MEDIA_THRESHOLD_BYTES) {
      ctx.mediaCounter += 1;
      const mediaId = `med_auto_${String(ctx.mediaCounter).padStart(3, '0')}`;
      const localBlobKey = `blob_${mediaId}`;
      ctx.extractedBlobs.push({
        mediaId,
        localBlobKey,
        mimeType: info.mimeType,
        sizeBytes: info.sizeBytes,
        dataUrl: value,
      });
      ctx.manifestMap.set(mediaId, {
        mediaId,
        type: inferMediaType(info.mimeType),
        mimeType: info.mimeType,
        sizeBytes: info.sizeBytes,
        storage: 'local',
        driveFileId: null,
        localBlobKey,
        updatedAt: ctx.nowIso,
      });
      return `media-ref://${mediaId}`;
    }
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeAndOffloadValue(item, ctx, depth + 1));
  }

  if (isPlainRecord(value)) {
    const clean: Record<string, unknown> = {};
    for (const [key, entryVal] of Object.entries(value)) {
      if (SENSITIVE_KEY_NAMES.has(key.toLowerCase())) {
        ctx.strippedSensitiveKeys += 1;
        continue;
      }
      clean[key] = sanitizeAndOffloadValue(entryVal, ctx, depth + 1);
    }
    return clean;
  }

  return value;
}

function normalizeSm2Cards(rawCards: unknown, nowIso: string): Sm2CardV2[] {
  if (!Array.isArray(rawCards)) return [];
  return rawCards
    .filter((card): card is Record<string, unknown> => isPlainRecord(card))
    .map((card, idx) => ({
      id: typeof card.id === 'string' && card.id ? card.id : `sm2_${idx + 1}`,
      tag: typeof card.tag === 'string' && card.tag ? card.tag : 'GENERAL',
      front: typeof card.front === 'string' ? card.front : '',
      back: typeof card.back === 'string' ? card.back : '',
      interval: typeof card.interval === 'number' ? card.interval : 1,
      repetition: typeof card.repetition === 'number' ? card.repetition : 0,
      efactor: typeof card.efactor === 'number' ? card.efactor : 2.5,
      nextReviewAt: typeof card.nextReviewAt === 'string' ? card.nextReviewAt : nowIso,
      updatedAt: typeof card.updatedAt === 'string' ? card.updatedAt : nowIso,
    }));
}

function normalizeCourses(rawCourses: unknown): Record<string, CourseStateV2> {
  if (!isPlainRecord(rawCourses)) return {};
  const result: Record<string, CourseStateV2> = {};
  for (const [code, val] of Object.entries(rawCourses)) {
    if (!isPlainRecord(val)) continue;
    const status = val.status === 'frozen' ? 'frozen' : 'active';
    result[code] = {
      status,
      ...(typeof val.currentLesson === 'number' ? { currentLesson: val.currentLesson } : {}),
      ...(typeof val.targetScore === 'number' ? { targetScore: val.targetScore } : {}),
      ...(typeof val.solvedCount === 'number' ? { solvedCount: val.solvedCount } : {}),
      ...(typeof val.syllabusMediaId === 'string' ? { syllabusMediaId: val.syllabusMediaId } : {}),
      completedIds: Array.isArray(val.completedIds)
        ? val.completedIds.filter((x): x is string => typeof x === 'string')
        : [],
    };
  }
  return result;
}

/**
 * Migrates a raw `.scholaros.json` export (v1/unversioned or v2) into sanitized Schema v2,
 * stripping sensitive keys/PINs and extracting heavy data URLs (> 50KB) into `extractedBlobs`.
 */
export function migrateV1ToV2(
  rawData: unknown,
  options: { nowIso?: string; deviceId?: string } = {}
): MigrationResult {
  const nowIso = options.nowIso ?? new Date().toISOString();
  const input = isPlainRecord(rawData) ? rawData : {};
  const sourceSchemaVersion =
    typeof input.schemaVersion === 'number' && Number.isFinite(input.schemaVersion)
      ? input.schemaVersion
      : 1;

  const ctx: SanitizeContext = {
    nowIso,
    extractedBlobs: [],
    manifestMap: new Map<string, MediaManifestEntry>(),
    strippedSensitiveKeys: 0,
    mediaCounter: 0,
  };

  if (Array.isArray(input.mediaManifest)) {
    for (const item of input.mediaManifest) {
      if (isPlainRecord(item) && typeof item.mediaId === 'string') {
        ctx.manifestMap.set(item.mediaId, {
          mediaId: item.mediaId,
          type:
            item.type === 'image_8k' ||
            item.type === 'pdf_syllabus' ||
            item.type === 'audio' ||
            item.type === 'attachment'
              ? item.type
              : 'attachment',
          mimeType: typeof item.mimeType === 'string' ? item.mimeType : 'application/octet-stream',
          sizeBytes: typeof item.sizeBytes === 'number' ? item.sizeBytes : 0,
          storage: item.storage === 'gdrive' ? 'gdrive' : 'local',
          driveFileId: typeof item.driveFileId === 'string' ? item.driveFileId : null,
          localBlobKey:
            typeof item.localBlobKey === 'string' ? item.localBlobKey : `blob_${item.mediaId}`,
          updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : nowIso,
        });
      }
    }
  }

  const sanitized = sanitizeAndOffloadValue(input, ctx);
  const root = isPlainRecord(sanitized) ? sanitized : {};

  const knownKeys = new Set([
    'schemaVersion',
    'updatedAt',
    'deviceId',
    'guideDataVersion',
    'profile',
    'courses',
    'sm2Cards',
    'cppArena',
    'notes',
    'heatmap365',
    'mediaManifest',
  ]);

  const legacyData: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(root)) {
    if (!knownKeys.has(k)) {
      legacyData[k] = v;
    }
  }

  const rawProfile = isPlainRecord(root.profile) ? root.profile : {};
  const rawPresets = isPlainRecord(rawProfile.focusPresets) ? rawProfile.focusPresets : {};
  const rawWarmup = isPlainRecord(rawPresets.warmup) ? rawPresets.warmup : {};
  const rawDeep = isPlainRecord(rawPresets.deep) ? rawPresets.deep : {};
  const rawExam = isPlainRecord(rawProfile.examMode) ? rawProfile.examMode : {};
  const rawArena = isPlainRecord(root.cppArena) ? root.cppArena : {};

  const rawSubmissions = Array.isArray(rawArena.submissions) ? rawArena.submissions : [];
  const rawNotes = Array.isArray(root.notes) ? root.notes : [];
  const rawHeatmap = isPlainRecord(root.heatmap365) ? root.heatmap365 : {};

  const backup: ScholarOSBackupV2 = {
    schemaVersion: 2,
    updatedAt: nowIso,
    deviceId:
      typeof root.deviceId === 'string' && root.deviceId
        ? root.deviceId
        : (options.deviceId ?? 'local-device'),
    guideDataVersion:
      typeof root.guideDataVersion === 'string' && root.guideDataVersion
        ? root.guideDataVersion
        : DEFAULT_GUIDE_DATA_VERSION,
    profile: {
      focusPresets: {
        warmup: {
          workMin: typeof rawWarmup.workMin === 'number' ? rawWarmup.workMin : 15,
          breakMin: typeof rawWarmup.breakMin === 'number' ? rawWarmup.breakMin : 2,
        },
        deep: {
          workMin: typeof rawDeep.workMin === 'number' ? rawDeep.workMin : 25,
          breakMin: typeof rawDeep.breakMin === 'number' ? rawDeep.breakMin : 5,
        },
      },
      examMode: {
        active: Boolean(rawExam.active),
        subject: typeof rawExam.subject === 'string' ? rawExam.subject : 'MATH101',
        until: typeof rawExam.until === 'string' ? rawExam.until : null,
      },
    },
    courses: normalizeCourses(root.courses ?? root.subjects),
    sm2Cards: normalizeSm2Cards(root.sm2Cards ?? root.flashcards, nowIso),
    cppArena: {
      submissions: rawSubmissions
        .filter((s): s is Record<string, unknown> => isPlainRecord(s))
        .map((s) => ({
          problemId: typeof s.problemId === 'string' ? s.problemId : 'unknown',
          status:
            s.status === 'AC' ||
            s.status === 'WA' ||
            s.status === 'TLE' ||
            s.status === 'CE' ||
            s.status === 'RE'
              ? s.status
              : 'RE',
          runtimeMs: typeof s.runtimeMs === 'number' ? s.runtimeMs : 0,
          code: typeof s.code === 'string' ? s.code : '',
          updatedAt: typeof s.updatedAt === 'string' ? s.updatedAt : nowIso,
        })),
      contestHistory: Array.isArray(rawArena.contestHistory) ? rawArena.contestHistory : [],
    },
    notes: rawNotes
      .filter((n): n is Record<string, unknown> => isPlainRecord(n))
      .map((n, idx) => ({
        id: typeof n.id === 'string' && n.id ? n.id : `note_${idx + 1}`,
        courseId: typeof n.courseId === 'string' ? n.courseId : 'GENERAL',
        title: typeof n.title === 'string' ? n.title : 'Ghi chú',
        markdown: typeof n.markdown === 'string' ? n.markdown : '',
        mediaRefs: Array.isArray(n.mediaRefs)
          ? n.mediaRefs.filter((r): r is string => typeof r === 'string')
          : [],
        updatedAt: typeof n.updatedAt === 'string' ? n.updatedAt : nowIso,
      })),
    heatmap365: Object.fromEntries(
      Object.entries(rawHeatmap)
        .filter(([, day]) => isPlainRecord(day))
        .map(([dateKey, day]) => {
          const d = day as Record<string, unknown>;
          return [
            dateKey,
            {
              focusMinutes: typeof d.focusMinutes === 'number' ? d.focusMinutes : 0,
              sm2Reviewed: typeof d.sm2Reviewed === 'number' ? d.sm2Reviewed : 0,
              cppSolved: typeof d.cppSolved === 'number' ? d.cppSolved : 0,
            },
          ];
        })
    ),
    mediaManifest: Array.from(ctx.manifestMap.values()),
    ...(Object.keys(legacyData).length > 0 ? { legacyData } : {}),
  };

  return {
    backup,
    extractedBlobs: ctx.extractedBlobs,
    sourceSchemaVersion,
    strippedSensitiveKeys: ctx.strippedSensitiveKeys,
  };
}

/**
 * Parses `[SM2-CARD] front | back | TAG` lines pasted from Grok Bots (`TOEIC 800+ Daily Drill`, `C++ Algo Coach`).
 */
export function parseQuickImportSm2Cards(input: string): QuickImportSm2Card[] {
  const cards: QuickImportSm2Card[] = [];
  for (const rawLine of input.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed.startsWith('[SM2-CARD]')) continue;
    const body = trimmed.slice('[SM2-CARD]'.length).trim();
    const parts = body.split('|').map((p) => p.trim());
    if (parts.length < 2 || !parts[0] || !parts[1]) continue;
    cards.push({
      front: parts[0],
      back: parts[1],
      tag: parts[2] || 'GENERAL',
    });
  }
  return cards;
}

/**
 * Schema v2 TypeScript contracts for `.scholaros.json` backups and Google Drive snapshots.
 * Aligned with `specs/SCHEMA_V2_AND_SPRINT1_SPEC.md` (Sprint 1).
 */

export type CourseStatus = 'active' | 'frozen';

export interface FocusPresetConfig {
  workMin: number;
  breakMin: number;
}

export interface ExamModeConfig {
  active: boolean;
  subject: string;
  until: string | null;
}

export interface CourseStateV2 {
  status: CourseStatus;
  currentLesson?: number;
  targetScore?: number;
  solvedCount?: number;
  syllabusMediaId?: string;
  completedIds: string[];
}

export interface Sm2CardV2 {
  id: string;
  tag: string;
  front: string;
  back: string;
  interval: number;
  repetition: number;
  efactor: number;
  nextReviewAt: string;
  updatedAt: string;
}

export interface CppSubmissionV2 {
  problemId: string;
  status: 'AC' | 'WA' | 'TLE' | 'CE' | 'RE';
  runtimeMs: number;
  code: string;
  updatedAt: string;
}

export interface NoteV2 {
  id: string;
  courseId: string;
  title: string;
  markdown: string;
  mediaRefs: string[];
  updatedAt: string;
}

export interface HeatmapDayV2 {
  focusMinutes: number;
  sm2Reviewed: number;
  cppSolved: number;
}

export interface MediaManifestEntry {
  mediaId: string;
  type: 'image_8k' | 'pdf_syllabus' | 'audio' | 'attachment';
  mimeType: string;
  sizeBytes: number;
  storage: 'local' | 'gdrive';
  driveFileId: string | null;
  localBlobKey: string;
  updatedAt: string;
}

export interface ExtractedMediaBlob {
  mediaId: string;
  localBlobKey: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
}

export interface ScholarOSBackupV2 {
  schemaVersion: 2;
  updatedAt: string;
  deviceId: string;
  guideDataVersion: string;
  profile: {
    focusPresets: {
      warmup: FocusPresetConfig;
      deep: FocusPresetConfig;
    };
    examMode: ExamModeConfig;
  };
  courses: Record<string, CourseStateV2>;
  sm2Cards: Sm2CardV2[];
  cppArena: {
    submissions: CppSubmissionV2[];
    contestHistory: unknown[];
  };
  notes: NoteV2[];
  heatmap365: Record<string, HeatmapDayV2>;
  mediaManifest: MediaManifestEntry[];
  /** Preserved extra sections from original ScholarOS backups after stripping secrets & heavy media */
  legacyData?: Record<string, unknown>;
}

export interface MigrationResult {
  backup: ScholarOSBackupV2;
  extractedBlobs: ExtractedMediaBlob[];
  sourceSchemaVersion: number;
  strippedSensitiveKeys: number;
}

export interface QuickImportSm2Card {
  front: string;
  back: string;
  tag: string;
}

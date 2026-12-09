import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookMarked,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  FileUp,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  Link2,
  Loader2,
  Plus,
  RotateCcw,
  Sigma,
  Sparkles,
  Target,
  Upload,
  X,
} from 'lucide-react';
import { SubjectItem } from '../types';
import {
  IngestStudyPackResult,
  StudyPackChapterBundle,
  StudyPackFileInput,
  StudyPackFlashcardDraft,
  StudyPackQuizQuestionDraft,
  StudyPackSplitMode,
  ingestStudyPackAI,
} from '../services/aiClient';
import {
  CustomImportedLesson,
  buildNoteFromImportedLesson,
  enqueuePendingStudyPackNotes,
  saveCustomLessonsBatch,
  updateCustomLesson,
} from '../utils/customStudyPackStorage';
import { createId } from '../utils/helpers';
import { getTodayDateStr } from '../utils/sm2';
import { MarkdownRenderer, InlineMathText } from './MarkdownRenderer';
import { playSoftTap, playSuccessChime } from '../utils/audio';

export interface SaveStudyPackPayload {
  subject: SubjectItem;
  result: IngestStudyPackResult;
  sourceFileName?: string;
}

export interface SaveStudyPackSummary {
  lessonId: string;
  subjectId: string;
  lessonTitle: string;
  savedCardsCount: number;
  skippedCardsCount: number;
  quizId: string;
  quizQuestionsCount: number;
  savedLessonsCount?: number;
  savedNotesCount?: number;
  scheduledReviewsCount?: number;
}

export interface SpacedReviewLessonInput {
  lessonId: string;
  lessonTitle: string;
  chapterLabel?: string;
  subject: SubjectItem;
}

interface StudyPackImporterModalProps {
  open: boolean;
  onClose: () => void;
  subjects: SubjectItem[];
  initialSubjectId?: string | null;
  userName: string;
  companionName: string;
  onSaveStudyPack: (payload: SaveStudyPackPayload) => SaveStudyPackSummary;
  onScheduleSpacedReviews?: (items: SpacedReviewLessonInput[]) => number;
  onOpenSavedLesson?: (subjectId: string, lessonId: string) => void;
}

type AttachedFileKind = 'pdf' | 'image' | 'text' | 'docx' | 'pptx';

interface AttachedDocument {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  base64: string;
  previewDataUrl?: string;
  kind: AttachedFileKind;
}

interface EditableFlashcard extends StudyPackFlashcardDraft {
  _id: string;
  _selected: boolean;
}

interface EditableQuizQuestion extends StudyPackQuizQuestionDraft {
  _id: string;
  _selected: boolean;
}

interface EditableChapterDraft {
  _id: string;
  _included: boolean;
  lesson: StudyPackChapterBundle['lesson'];
  flashcards: EditableFlashcard[];
  quizQuestions: EditableQuizQuestion[];
}

const MAX_FILES_COUNT = 6;
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const MAX_TOTAL_UPLOAD_BYTES = 32 * 1024 * 1024;

const DOCX_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const PPTX_MIME =
  'application/vnd.openxmlformats-officedocument.presentationml.presentation';

const PROGRESS_STEPS = [
  {
    id: 1,
    title: 'Đọc & giải mã tài liệu',
    detail: 'Giải mã PDF, ảnh chụp, Word/PPTX & lọc nội dung web',
  },
  {
    id: 2,
    title: 'Tách chương & công thức KaTeX',
    detail: 'Hệ thống hóa giáo trình, định lý & bảng công thức chuẩn LaTeX',
  },
  {
    id: 3,
    title: 'Tạo sơ đồ tư duy & bài tập',
    detail: 'Thiết kế nhánh tư duy, ví dụ mẫu & bài tập có lời giải chi tiết',
  },
  {
    id: 4,
    title: 'Sinh thẻ nhớ SM-2 & Quiz',
    detail: 'Hoàn thiện bộ thẻ ôn ngắt quãng, câu trắc nghiệm & tóm tắt Sổ tay',
  },
] as const;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Không đọc được nội dung tệp.'));
      }
    };
    reader.onerror = () => reject(new Error('Lỗi đọc tệp từ máy tính.'));
    reader.readAsDataURL(file);
  });
}

function detectSupportedKind(
  file: File
): { kind: AttachedFileKind; mimeType: string } | null {
  const mime = (file.type || '').toLowerCase();
  const name = file.name.toLowerCase();

  if (mime === 'application/pdf' || name.endsWith('.pdf')) {
    return { kind: 'pdf', mimeType: 'application/pdf' };
  }
  if (mime === DOCX_MIME || name.endsWith('.docx')) {
    return { kind: 'docx', mimeType: DOCX_MIME };
  }
  if (mime === PPTX_MIME || name.endsWith('.pptx')) {
    return { kind: 'pptx', mimeType: PPTX_MIME };
  }
  if (
    mime === 'image/png' ||
    mime === 'image/jpeg' ||
    mime === 'image/jpg' ||
    mime === 'image/webp' ||
    /\.(png|jpe?g|webp)$/i.test(name)
  ) {
    const normalizedMime =
      mime === 'image/jpg'
        ? 'image/jpeg'
        : mime && mime.startsWith('image/')
          ? mime
          : name.endsWith('.png')
            ? 'image/png'
            : name.endsWith('.webp')
              ? 'image/webp'
              : 'image/jpeg';
    return { kind: 'image', mimeType: normalizedMime };
  }
  if (
    mime === 'text/plain' ||
    mime === 'text/markdown' ||
    /\.(txt|md|markdown)$/i.test(name)
  ) {
    return {
      kind: 'text',
      mimeType:
        name.endsWith('.md') || name.endsWith('.markdown')
          ? 'text/markdown'
          : 'text/plain',
    };
  }
  return null;
}

function fileKindBadge(kind: AttachedFileKind): { label: string; cls: string } {
  switch (kind) {
    case 'pdf':
      return {
        label: 'PDF',
        cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60',
      };
    case 'docx':
      return {
        label: 'DOCX',
        cls: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60',
      };
    case 'pptx':
      return {
        label: 'PPTX',
        cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
      };
    case 'image':
      return {
        label: 'Ảnh',
        cls: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800/60',
      };
    case 'text':
      return {
        label: 'TXT/MD',
        cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
      };
  }
}

function estimateLessonMinutes(coreMarkdown: string): number {
  const wordCount = (coreMarkdown || '').split(/\s+/).filter(Boolean).length;
  return Math.min(50, Math.max(15, Math.round(wordCount / 30) + 10));
}

export const StudyPackImporterModal: React.FC<StudyPackImporterModalProps> = ({
  open,
  onClose,
  subjects,
  initialSubjectId,
  userName,
  companionName,
  onSaveStudyPack,
  onScheduleSpacedReviews,
  onOpenSavedLesson,
}) => {
  const anh = userName || 'Anh';
  const em = companionName || 'Em';
  const anhLower = anh.toLowerCase();

  const defaultSubjectId = useMemo(() => {
    if (initialSubjectId && subjects.some((s) => s.id === initialSubjectId)) {
      return initialSubjectId;
    }
    const mathSubj = subjects.find((s) => s.code.toUpperCase() === 'MATH101');
    return mathSubj?.id || subjects[0]?.id || '';
  }, [initialSubjectId, subjects]);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(defaultSubjectId);
  const [titleHint, setTitleHint] = useState('');
  const [textContent, setTextContent] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [attachedFiles, setAttachedFiles] = useState<AttachedDocument[]>([]);
  const [splitMode, setSplitMode] = useState<StudyPackSplitMode>('single');
  const [aiMode, setAiMode] = useState<'gemini-4-neon' | 'gemini-4-carbon'>('gemini-4-neon');
  const [flashcardCount, setFlashcardCount] = useState<number>(8);
  const [quizCount, setQuizCount] = useState<number>(6);
  const [saveToNotebook, setSaveToNotebook] = useState<boolean>(true);
  const [autoScheduleReviews, setAutoScheduleReviews] = useState<boolean>(true);
  const [isDragOver, setIsDragOver] = useState(false);

  const [loading, setLoading] = useState(false);
  const [progressStep, setProgressStep] = useState<number>(1);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Editable draft state for Preview & Edit BEFORE saving
  const [generatedMeta, setGeneratedMeta] = useState<{
    usedModel?: IngestStudyPackResult['usedModel'];
    splitMode: StudyPackSplitMode;
    sourceUrlTitle?: string;
    extractedFileCount?: number;
  } | null>(null);
  const [draftChapters, setDraftChapters] = useState<EditableChapterDraft[]>([]);
  const [activeChapterIdx, setActiveChapterIdx] = useState<number>(0);
  const [previewTab, setPreviewTab] = useState<
    'lesson' | 'mindmap_formulas' | 'flashcards' | 'quiz' | 'note'
  >('lesson');
  const [lessonEditMode, setLessonEditMode] = useState<boolean>(false);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [editingQuizId, setEditingQuizId] = useState<string | null>(null);
  const [savedSummary, setSavedSummary] = useState<SaveStudyPackSummary | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setSelectedSubjectId(defaultSubjectId);
  }, [open, defaultSubjectId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, loading, onClose]);

  // 4-step animated visual progression while Gemini 4 processes
  useEffect(() => {
    if (!loading) {
      setProgressStep(1);
      setElapsedSeconds(0);
      return;
    }
    setProgressStep(1);
    setElapsedSeconds(0);
    const startTs = Date.now();
    const timer = window.setInterval(() => {
      const sec = Math.floor((Date.now() - startTs) / 1000);
      setElapsedSeconds(sec);
      if (sec < 3) setProgressStep(1);
      else if (sec < 8) setProgressStep(2);
      else if (sec < 15) setProgressStep(3);
      else setProgressStep(4);
    }, 500);
    return () => window.clearInterval(timer);
  }, [loading]);

  const selectedSubject = useMemo(
    () => subjects.find((s) => s.id === selectedSubjectId) || subjects[0] || null,
    [subjects, selectedSubjectId]
  );

  const processFiles = useCallback(
    async (incoming: File[]) => {
      if (incoming.length === 0) return;
      setErrorMsg(null);

      const currentCount = attachedFiles.length;
      const availableSlots = MAX_FILES_COUNT - currentCount;
      if (availableSlots <= 0) {
        setErrorMsg(`Đã đạt tối đa ${MAX_FILES_COUNT} tệp cho một lần phân tích. Anh hãy gỡ bớt tệp cũ trước khi thêm mới nhé.`);
        return;
      }

      const filesToProcess = incoming.slice(0, availableSlots);
      const skippedDueToCount = incoming.length - filesToProcess.length;

      let runningBytes = attachedFiles.reduce((sum, f) => sum + f.sizeBytes, 0);
      const newlyAdded: AttachedDocument[] = [];
      const errors: string[] = [];

      for (const file of filesToProcess) {
        const detected = detectSupportedKind(file);
        if (!detected) {
          errors.push(
            `"${file.name}": chưa hỗ trợ (chỉ nhận PDF, ảnh PNG/JPG/WEBP, DOCX, PPTX, TXT, MD).`
          );
          continue;
        }
        if (file.size > MAX_UPLOAD_BYTES) {
          errors.push(
            `"${file.name}" (${formatFileSize(file.size)}) vượt quá giới hạn 15MB/tệp.`
          );
          continue;
        }
        if (runningBytes + file.size > MAX_TOTAL_UPLOAD_BYTES) {
          errors.push(
            `"${file.name}": tổng dung lượng vượt quá 32MB. Anh hãy tách làm 2 đợt nhé.`
          );
          continue;
        }

        try {
          const dataUrl = await readFileAsDataUrl(file);
          const commaIdx = dataUrl.indexOf(',');
          const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
          runningBytes += file.size;

          newlyAdded.push({
            id: createId('att'),
            name: file.name || `tai-lieu-${Date.now()}`,
            mimeType: detected.mimeType,
            sizeBytes: file.size,
            base64,
            previewDataUrl: detected.kind === 'image' ? dataUrl : undefined,
            kind: detected.kind,
          });
        } catch (err) {
          errors.push(
            `"${file.name}": ${err instanceof Error ? err.message : 'Không thể đọc tệp.'}`
          );
        }
      }

      if (newlyAdded.length > 0) {
        setAttachedFiles((prev) => [...prev, ...newlyAdded].slice(0, MAX_FILES_COUNT));
        if (!titleHint.trim()) {
          const firstNamed = newlyAdded.find(
            (f) => f.name && !f.name.startsWith('anh-dan-ctrl-v')
          );
          if (firstNamed) {
            const cleanName = firstNamed.name
              .replace(/\.(pdf|docx|pptx|png|jpe?g|webp|txt|md|markdown)$/i, '')
              .replace(/[_-]+/g, ' ')
              .trim();
            if (cleanName) setTitleHint(cleanName);
          }
        }
        playSoftTap();
      }

      if (skippedDueToCount > 0) {
        errors.push(`Đã giữ ${filesToProcess.length} tệp đầu (tối đa ${MAX_FILES_COUNT} tệp/lần).`);
      }
      if (errors.length > 0) {
        setErrorMsg(errors.join(' '));
      }
    },
    [attachedFiles, titleHint]
  );

  // Global Ctrl+V multi-image paste support inside the modal
  useEffect(() => {
    if (!open || loading || draftChapters.length > 0 || savedSummary) return;
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const imageFiles: File[] = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            const ext = (blob.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
            imageFiles.push(
              new File(
                [blob],
                `anh-dan-ctrl-v-${Date.now()}-${i + 1}.${ext}`,
                { type: blob.type || 'image/png' }
              )
            );
          }
        }
      }
      if (imageFiles.length > 0) {
        e.preventDefault();
        void processFiles(imageFiles);
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [open, loading, draftChapters.length, savedSummary, processFiles]);

  const handleRemoveFile = (fileId: string) => {
    playSoftTap();
    setAttachedFiles((prev) => prev.filter((f) => f.id !== fileId));
  };

  const handleResetAll = () => {
    playSoftTap();
    setTitleHint('');
    setTextContent('');
    setSourceUrl('');
    setAttachedFiles([]);
    setGeneratedMeta(null);
    setDraftChapters([]);
    setActiveChapterIdx(0);
    setSavedSummary(null);
    setErrorMsg(null);
    setPreviewTab('lesson');
    setLessonEditMode(false);
    setEditingCardId(null);
    setEditingQuizId(null);
  };

  const cleanSourceUrl = sourceUrl.trim();
  const isSourceUrlValidFormat =
    cleanSourceUrl.length === 0 || /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(cleanSourceUrl);

  const handleGenerate = async () => {
    if (!selectedSubject || loading) return;
    const cleanText = textContent.trim();

    if (cleanSourceUrl && !isSourceUrlValidFormat) {
      setErrorMsg(
        'Đường dẫn URL chưa đúng định dạng. Anh hãy dán link công khai bắt đầu bằng https:// hoặc http:// nhé.'
      );
      return;
    }

    if (!cleanText && attachedFiles.length === 0 && !cleanSourceUrl) {
      setErrorMsg(
        'Anh hãy kéo thả tệp (PDF / DOCX / PPTX / ảnh / TXT-MD), dán ảnh bằng Ctrl+V, dán link web/Google Docs công khai, hoặc nhập nội dung đề cương trước nhé.'
      );
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSavedSummary(null);
    playSoftTap();

    try {
      const filesPayload: StudyPackFileInput[] = attachedFiles.map((f) => ({
        base64: f.base64,
        mimeType: f.mimeType,
        fileName: f.name,
      }));

      const res = await ingestStudyPackAI({
        subjectId: selectedSubject.id,
        subjectName: `${selectedSubject.code} · ${selectedSubject.name}`,
        titleHint: titleHint.trim() || undefined,
        textContent: cleanText || undefined,
        sourceUrl: cleanSourceUrl || undefined,
        splitMode,
        files: filesPayload.length > 0 ? filesPayload : undefined,
        generateCount: {
          flashcards: flashcardCount,
          quiz: quizCount,
        },
        model: aiMode,
        deepAnalysis: aiMode === 'gemini-4-carbon',
      });

      const editableChapters: EditableChapterDraft[] = res.lessons.map((bundle, idx) => ({
        _id: createId(`chap${idx + 1}`),
        _included: true,
        lesson: {
          ...bundle.lesson,
          chapterLabel:
            bundle.lesson.chapterLabel ||
            (res.lessons.length > 1 ? `Chương ${idx + 1}` : 'Tài liệu AI'),
          formulaSheet: bundle.lesson.formulaSheet || [],
          practiceExercises: bundle.lesson.practiceExercises || [],
          noteSummaryMarkdown: bundle.lesson.noteSummaryMarkdown || '',
        },
        flashcards: bundle.flashcards.map((fc, fcIdx) => ({
          ...fc,
          _id: createId(`fc${idx}_${fcIdx}`),
          _selected: true,
        })),
        quizQuestions: bundle.quizQuestions.map((q, qIdx) => ({
          ...q,
          _id: createId(`qz${idx}_${qIdx}`),
          _selected: true,
        })),
      }));

      setProgressStep(4);
      setGeneratedMeta({
        usedModel: res.usedModel,
        splitMode: res.splitMode || splitMode,
        sourceUrlTitle: res.sourceUrlTitle,
        extractedFileCount: res.extractedFileCount,
      });
      setDraftChapters(editableChapters);
      setActiveChapterIdx(0);
      setPreviewTab('lesson');
      setLessonEditMode(false);
      setEditingCardId(null);
      setEditingQuizId(null);
      playSuccessChime();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : `${em} chưa phân tích được tài liệu này lúc này. ${anh} thử lại sau giây lát nhé.`
      );
    } finally {
      setLoading(false);
    }
  };

  // Update helpers for direct editing BEFORE saving
  const updateChapter = (
    chapterIdx: number,
    updater: (prev: EditableChapterDraft) => EditableChapterDraft
  ) => {
    setDraftChapters((prev) =>
      prev.map((ch, idx) => (idx === chapterIdx ? updater(ch) : ch))
    );
  };

  const activeChapter = draftChapters[activeChapterIdx] || draftChapters[0] || null;

  const totalsPreview = useMemo(() => {
    const includedChapters = draftChapters.filter((c) => c._included);
    const totalCards = includedChapters.reduce(
      (sum, ch) => sum + ch.flashcards.filter((c) => c._selected).length,
      0
    );
    const totalQuiz = includedChapters.reduce(
      (sum, ch) => sum + ch.quizQuestions.filter((q) => q._selected).length,
      0
    );
    const totalExercises = includedChapters.reduce(
      (sum, ch) => sum + (ch.lesson.practiceExercises?.length || 0),
      0
    );
    const totalFormulas = includedChapters.reduce(
      (sum, ch) => sum + (ch.lesson.formulaSheet?.length || 0),
      0
    );
    return {
      lessonsCount: includedChapters.length,
      cardsCount: totalCards,
      quizCount: totalQuiz,
      exercisesCount: totalExercises,
      formulasCount: totalFormulas,
    };
  }, [draftChapters]);

  const handleSaveAll = () => {
    if (!selectedSubject || draftChapters.length === 0) return;
    const included = draftChapters.filter((c) => c._included);
    if (included.length === 0) {
      setErrorMsg('Hãy chọn giữ lại ít nhất 1 bài học trước khi lưu.');
      return;
    }

    const today = getTodayDateStr();
    const sourceFiles = attachedFiles.map((f) => f.name);
    const sourceFileLabel =
      sourceFiles.length > 0
        ? sourceFiles.length === 1
          ? sourceFiles[0]
          : `${sourceFiles[0]} (+${sourceFiles.length - 1} tệp)`
        : cleanSourceUrl
          ? generatedMeta?.sourceUrlTitle || cleanSourceUrl
          : undefined;

    const cleanBundles: StudyPackChapterBundle[] = included.map((ch) => ({
      lesson: {
        ...ch.lesson,
        title: ch.lesson.title.trim() || `Bài học mới · ${selectedSubject.code}`,
        summary: ch.lesson.summary.trim(),
        coreMarkdown: ch.lesson.coreMarkdown.trim(),
      },
      flashcards: ch.flashcards
        .filter((c) => c._selected && c.front.trim() && c.back.trim())
        .map(({ _id: _omitId, _selected: _omitSel, ...rest }) => rest),
      quizQuestions: ch.quizQuestions
        .filter((q) => q._selected && q.prompt.trim() && q.options.length >= 2)
        .map(({ _id: _omitId, _selected: _omitSel, ...rest }) => rest),
    }));

    const combinedFlashcards = cleanBundles.flatMap((b) => b.flashcards);
    const combinedQuizQuestions = cleanBundles.flatMap((b) => b.quizQuestions);

    const payloadResult: IngestStudyPackResult = {
      splitMode: generatedMeta?.splitMode || splitMode,
      lessons: cleanBundles,
      lesson: cleanBundles[0].lesson,
      flashcards: combinedFlashcards,
      quizQuestions: combinedQuizQuestions,
      usedModel: generatedMeta?.usedModel,
      sourceUrlTitle: generatedMeta?.sourceUrlTitle,
      extractedFileCount: generatedMeta?.extractedFileCount,
    };

    // 1) Let App.tsx save Chapter 0 + all selected SM-2 Flashcards + Quiz into global state
    const baseSummary = onSaveStudyPack({
      subject: selectedSubject,
      result: payloadResult,
      sourceFileName: sourceFileLabel,
    });

    // 2) Enrich Chapter 0 with all Pro fields (formulaSheet, practiceExercises, chapterLabel, noteSummaryMarkdown, sourceFiles, sourceUrl)
    const firstBundle = cleanBundles[0];
    const firstExercises = (firstBundle.lesson.practiceExercises || []).map((ex, i) => ({
      id: ex.id || `${baseSummary.lessonId}-pe-${i + 1}`,
      title: ex.title || `Bài tập thực hành ${i + 1}`,
      difficulty: ex.difficulty,
      prompt: ex.prompt,
      hint: ex.hint,
      detailedSolution: ex.detailedSolution,
    }));

    updateCustomLesson(baseSummary.lessonId, {
      chapterLabel: firstBundle.lesson.chapterLabel,
      formulaSheet: firstBundle.lesson.formulaSheet || [],
      practiceExercises: firstExercises,
      noteSummaryMarkdown: firstBundle.lesson.noteSummaryMarkdown,
      sourceFileName: sourceFileLabel,
      sourceFiles: sourceFiles.length > 0 ? sourceFiles : undefined,
      sourceUrl: cleanSourceUrl || undefined,
      flashcardsCount: firstBundle.flashcards.length,
      quizCount: firstBundle.quizQuestions.length,
    });

    const allSavedLessons: CustomImportedLesson[] = [
      {
        id: baseSummary.lessonId,
        subjectId: selectedSubject.id,
        subjectName: selectedSubject.name,
        title: firstBundle.lesson.title,
        chapterLabel: firstBundle.lesson.chapterLabel,
        summary: firstBundle.lesson.summary,
        keyConcepts: firstBundle.lesson.keyConcepts,
        coreMarkdown: firstBundle.lesson.coreMarkdown,
        workedExamples: firstBundle.lesson.workedExamples,
        commonPitfalls: firstBundle.lesson.commonPitfalls,
        mindmapNodes: firstBundle.lesson.mindmapNodes,
        formulaSheet: firstBundle.lesson.formulaSheet || [],
        practiceExercises: firstExercises,
        noteSummaryMarkdown: firstBundle.lesson.noteSummaryMarkdown,
        sourceFileName: sourceFileLabel,
        sourceFiles: sourceFiles.length > 0 ? sourceFiles : undefined,
        sourceUrl: cleanSourceUrl || undefined,
        generatedModel: generatedMeta?.usedModel,
        estimatedMinutes: estimateLessonMinutes(firstBundle.lesson.coreMarkdown),
        completed: false,
        flashcardsCount: firstBundle.flashcards.length,
        quizCount: firstBundle.quizQuestions.length,
        createdAt: today,
      },
    ];

    // 3) Batch-save additional chapters (Chapters 2..N) when multi-chapter split produced >1 lesson
    if (cleanBundles.length > 1) {
      const extraLessons: CustomImportedLesson[] = cleanBundles.slice(1).map((bundle) => {
        const lid = createId('imp');
        return {
          id: lid,
          subjectId: selectedSubject.id,
          subjectName: selectedSubject.name,
          title: bundle.lesson.title,
          chapterLabel: bundle.lesson.chapterLabel,
          summary: bundle.lesson.summary,
          keyConcepts: bundle.lesson.keyConcepts || [],
          coreMarkdown: bundle.lesson.coreMarkdown,
          workedExamples: bundle.lesson.workedExamples || [],
          commonPitfalls: bundle.lesson.commonPitfalls || [],
          mindmapNodes: bundle.lesson.mindmapNodes || [],
          formulaSheet: bundle.lesson.formulaSheet || [],
          practiceExercises: (bundle.lesson.practiceExercises || []).map((ex, i) => ({
            id: ex.id || `${lid}-pe-${i + 1}`,
            title: ex.title || `Bài tập thực hành ${i + 1}`,
            difficulty: ex.difficulty,
            prompt: ex.prompt,
            hint: ex.hint,
            detailedSolution: ex.detailedSolution,
          })),
          noteSummaryMarkdown: bundle.lesson.noteSummaryMarkdown,
          sourceFileName: sourceFileLabel,
          sourceFiles: sourceFiles.length > 0 ? sourceFiles : undefined,
          sourceUrl: cleanSourceUrl || undefined,
          generatedModel: generatedMeta?.usedModel,
          estimatedMinutes: estimateLessonMinutes(bundle.lesson.coreMarkdown),
          completed: false,
          flashcardsCount: bundle.flashcards.length,
          quizCount: bundle.quizQuestions.length,
          createdAt: today,
        };
      });
      saveCustomLessonsBatch(extraLessons);
      allSavedLessons.push(...extraLessons);
    }

    // 4) Sync note summary to Sổ tay if checked
    let savedNotesCount = 0;
    if (saveToNotebook) {
      const notesToEnqueue = allSavedLessons.map((lesson) =>
        buildNoteFromImportedLesson(lesson, selectedSubject.domain, selectedSubject.code)
      );
      enqueuePendingStudyPackNotes(notesToEnqueue);
      savedNotesCount = notesToEnqueue.length;
    }

    // 5) Auto-schedule 1-3-7-14 spaced repetition review tasks per saved lesson/chapter into Kế hoạch
    let scheduledReviewsCount = 0;
    if (autoScheduleReviews && onScheduleSpacedReviews) {
      scheduledReviewsCount = onScheduleSpacedReviews(
        allSavedLessons.map((lesson) => ({
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          chapterLabel: lesson.chapterLabel,
          subject: selectedSubject,
        }))
      );
    }

    setSavedSummary({
      ...baseSummary,
      savedLessonsCount: allSavedLessons.length,
      savedNotesCount,
      scheduledReviewsCount,
    });
    playSuccessChime();
  };

  if (!open) return null;

  const canGenerate =
    Boolean(selectedSubject) &&
    isSourceUrlValidFormat &&
    (textContent.trim().length > 0 ||
      attachedFiles.length > 0 ||
      cleanSourceUrl.length > 0);

  const inPreviewState = draftChapters.length > 0 && !savedSummary;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4"
      onClick={() => {
        if (!loading) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Nhập tài liệu tạo bài học AI Pro"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl max-h-[92vh] rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Top Modal Header */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#181715] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-800/60 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                <Sparkles className="w-3 h-3" />
                <span>Gemini 4 Pro · Nhập đa tài liệu &amp; Tách chương</span>
              </span>
              {selectedSubject && (
                <span className="text-[11px] font-mono text-[#6B655E] dark:text-[#9B958C]">
                  {selectedSubject.icon} {selectedSubject.code} · {selectedSubject.name}
                </span>
              )}
            </div>
            <h2 className="text-sm sm:text-[15px] font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
              PDF · DOCX · PPTX · Ảnh chụp · Link Web → Bài học KaTeX + Công thức + Bài tập + Thẻ nhớ + Quiz
            </h2>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262420] disabled:opacity-40 cursor-pointer shrink-0"
            aria-label="Đóng cửa sổ nhập tài liệu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-3 sm:py-3.5 pb-4 space-y-3.5">
          {/* SAVED SUCCESS STATE */}
          {savedSummary ? (
            <div className="py-6 sm:py-8 px-4 text-center max-w-2xl mx-auto space-y-5">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 dark:bg-emerald-950/50 border border-emerald-300/80 dark:border-emerald-800/60 flex items-center justify-center text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-xl font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  Đã lưu trọn bộ &amp; đồng bộ hệ thống thành công!
                </h3>
                <p className="text-xs sm:text-sm text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
                  {em} đã lưu{' '}
                  <strong className="text-[#1C1917] dark:text-[#F2EFE9]">
                    {savedSummary.savedLessonsCount || 1} bài học KaTeX
                  </strong>{' '}
                  vào môn{' '}
                  <strong className="text-[#1C1917] dark:text-[#F2EFE9]">
                    {selectedSubject?.code} · {selectedSubject?.name}
                  </strong>
                  , đồng bộ thẻ nhớ SM-2, ngân hàng Quiz
                  {(savedSummary.savedNotesCount || 0) > 0
                    ? `, ${savedSummary.savedNotesCount} bản tóm tắt sang Sổ tay`
                    : ''}
                  {(savedSummary.scheduledReviewsCount || 0) > 0
                    ? ` và xếp ${savedSummary.scheduledReviewsCount} mốc ôn 1-3-7-14 (#on-ngat-quang) vào Kế hoạch`
                    : ''}{' '}
                  để {anhLower} học ngay ✨
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-left">
                <div className="p-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                  <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">Bài học KaTeX</p>
                  <p className="mt-1 text-base font-mono font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                    +{savedSummary.savedLessonsCount || 1} bài
                  </p>
                </div>
                <div className="p-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                  <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">Thẻ nhớ SM-2</p>
                  <p className="mt-1 text-base font-mono font-semibold tabular-nums text-indigo-700 dark:text-indigo-300">
                    +{savedSummary.savedCardsCount} thẻ
                  </p>
                  {savedSummary.skippedCardsCount > 0 && (
                    <p className="text-[10px] text-[#8A837A]">
                      (bỏ qua {savedSummary.skippedCardsCount} trùng)
                    </p>
                  )}
                </div>
                <div className="p-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                  <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">Ngân hàng Quiz</p>
                  <p className="mt-1 text-base font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                    +{savedSummary.quizQuestionsCount} câu
                  </p>
                </div>
                <div className="p-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                  <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">Sổ tay tóm tắt</p>
                  <p className="mt-1 text-base font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-300">
                    +{savedSummary.savedNotesCount || 0} ghi chú
                  </p>
                </div>
                <div className="p-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] col-span-2 sm:col-span-1">
                  <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">Lịch ôn 1-3-7-14</p>
                  <p className="mt-1 text-base font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-300">
                    +{savedSummary.scheduledReviewsCount || 0} mốc
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                {onOpenSavedLesson && (
                  <button
                    type="button"
                    onClick={() => {
                      const targetSubjId = savedSummary.subjectId;
                      const targetLessonId = savedSummary.lessonId;
                      handleResetAll();
                      onClose();
                      onOpenSavedLesson(targetSubjId, targetLessonId);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <span>Mở bài học vừa tạo ngay</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  <span>Nhập thêm tài liệu khác</span>
                </button>
              </div>
            </div>
          ) : inPreviewState && activeChapter ? (
            /* PREVIEW & DIRECT EDIT BEFORE SAVING */
            <div className="space-y-4">
              {/* Top Summary Banner */}
              <div className="p-4 rounded-xl border border-emerald-200/90 dark:border-emerald-800/60 bg-emerald-50/75 dark:bg-emerald-950/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                    <span>
                      ✨ Xử lý xong bằng{' '}
                      {generatedMeta?.usedModel === 'gemini-4-carbon'
                        ? 'Gemini 4 Carbon'
                        : 'Gemini 4 Neon'}
                    </span>
                    <span>·</span>
                    <span>{totalsPreview.lessonsCount} bài học</span>
                    <span>·</span>
                    <span>{totalsPreview.formulasCount} công thức</span>
                    <span>·</span>
                    <span>{totalsPreview.exercisesCount} bài tập</span>
                    <span>·</span>
                    <span>{totalsPreview.cardsCount} thẻ SM-2</span>
                    <span>·</span>
                    <span>{totalsPreview.quizCount} câu Quiz</span>
                  </div>
                  <p className="text-xs text-[#44403C] dark:text-[#D6D1C8]">
                    Xem trước và chỉnh sửa trực tiếp tiêu đề, nội dung, bỏ tick thẻ nhớ / câu Quiz trước khi lưu vào hệ thống.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    setDraftChapters([]);
                    setGeneratedMeta(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] whitespace-nowrap self-start sm:self-center cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Quay lại nhập tài liệu</span>
                </button>
              </div>

              {/* Multi-Chapter Selector Strip (when split into 2-5 lessons) */}
              {draftChapters.length > 1 && (
                <div className="p-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Đã tự động tách thành {draftChapters.length} bài học theo chương
                    </span>
                    <span className="text-[11px] font-mono text-[#6B655E] dark:text-[#9B958C]">
                      Đang chọn lưu {totalsPreview.lessonsCount}/{draftChapters.length} bài
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {draftChapters.map((ch, idx) => {
                      const isActive = idx === activeChapterIdx;
                      return (
                        <div
                          key={ch._id}
                          className={`inline-flex items-center gap-1.5 rounded-lg border transition-colors ${
                            isActive
                              ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                              : ch._included
                                ? 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#161513] text-[#1C1917] dark:text-[#F2EFE9]'
                                : 'border-dashed border-[#D8D3C8] dark:border-[#34322E] bg-transparent text-[#8A837A] opacity-65'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              playSoftTap();
                              updateChapter(idx, (prev) => ({
                                ...prev,
                                _included: !prev._included,
                              }));
                            }}
                            title={ch._included ? 'Bỏ chọn bài này' : 'Chọn lưu bài này'}
                            className="pl-2 py-1.5 cursor-pointer"
                          >
                            <span
                              className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                                ch._included
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'border-current bg-transparent'
                              }`}
                            >
                              {ch._included && <Check className="w-2.5 h-2.5" />}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              playSoftTap();
                              setActiveChapterIdx(idx);
                              setEditingCardId(null);
                              setEditingQuizId(null);
                            }}
                            className="pr-2.5 py-1.5 text-xs font-medium max-w-[230px] truncate cursor-pointer"
                          >
                            {ch.lesson.chapterLabel || `Bài ${idx + 1}`}: {ch.lesson.title}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Preview Sub-Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 p-1 rounded-xl bg-[#EFECE6] dark:bg-[#22201E]">
                {[
                  {
                    id: 'lesson' as const,
                    label: 'Bài học & Sửa',
                    icon: BookOpen,
                  },
                  {
                    id: 'mindmap_formulas' as const,
                    label: `Sơ đồ & CT (${(activeChapter.lesson.formulaSheet?.length || 0)})`,
                    icon: Sigma,
                  },
                  {
                    id: 'flashcards' as const,
                    label: `Thẻ nhớ (${activeChapter.flashcards.filter((c) => c._selected).length}/${activeChapter.flashcards.length})`,
                    icon: Layers,
                  },
                  {
                    id: 'quiz' as const,
                    label: `Quiz (${activeChapter.quizQuestions.filter((q) => q._selected).length}/${activeChapter.quizQuestions.length})`,
                    icon: HelpCircle,
                  },
                  {
                    id: 'note' as const,
                    label: 'Tóm tắt Sổ tay',
                    icon: BookMarked,
                  },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = previewTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        setPreviewTab(tab.id);
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] shadow-xs'
                          : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: LESSON CONTENT + DIRECT EDIT */}
              {previewTab === 'lesson' && (
                <div className="space-y-4">
                  {/* Direct Title / Chapter / Mode bar */}
                  <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        Thông tin &amp; Nội dung bài học
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          setLessonEditMode((v) => !v);
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                          lessonEditMode
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200'
                            : 'border-[#D8D3C8] dark:border-[#34322E] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                        }`}
                      >
                        {lessonEditMode ? (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>Xem trước KaTeX</span>
                          </>
                        ) : (
                          <>
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Chỉnh sửa trực tiếp</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C]">
                          Nhãn chương
                        </label>
                        <input
                          type="text"
                          value={activeChapter.lesson.chapterLabel || ''}
                          onChange={(e) =>
                            updateChapter(activeChapterIdx, (prev) => ({
                              ...prev,
                              lesson: { ...prev.lesson, chapterLabel: e.target.value },
                            }))
                          }
                          placeholder="VD: Chương 1"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <label className="text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C]">
                          Tiêu đề bài học
                        </label>
                        <input
                          type="text"
                          value={activeChapter.lesson.title}
                          onChange={(e) =>
                            updateChapter(activeChapterIdx, (prev) => ({
                              ...prev,
                              lesson: { ...prev.lesson, title: e.target.value },
                            }))
                          }
                          className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                        />
                      </div>
                    </div>

                    {lessonEditMode ? (
                      <div className="space-y-3 pt-1">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C]">
                            Tóm tắt cốt lõi
                          </label>
                          <textarea
                            rows={2}
                            value={activeChapter.lesson.summary}
                            onChange={(e) =>
                              updateChapter(activeChapterIdx, (prev) => ({
                                ...prev,
                                lesson: { ...prev.lesson, summary: e.target.value },
                              }))
                            }
                            className="w-full p-2.5 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C]">
                            Nội dung bài học Markdown + KaTeX
                          </label>
                          <textarea
                            rows={12}
                            value={activeChapter.lesson.coreMarkdown}
                            onChange={(e) =>
                              updateChapter(activeChapterIdx, (prev) => ({
                                ...prev,
                                lesson: { ...prev.lesson, coreMarkdown: e.target.value },
                              }))
                            }
                            className="w-full p-3 font-mono text-xs leading-relaxed rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3 pt-1">
                        <div className="p-3 rounded-lg bg-[#FAF9F6] dark:bg-[#161513] border border-[#EFECE6] dark:border-[#262422] text-xs text-[#292524] dark:text-[#E5E0D8] [&>div>p]:my-0">
                          <MarkdownRenderer content={activeChapter.lesson.summary} compact />
                        </div>
                        {activeChapter.lesson.keyConcepts.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {activeChapter.lesson.keyConcepts.map((kc, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center px-2.5 py-1 rounded-lg border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/70 dark:bg-indigo-950/30 text-[11px] font-medium text-indigo-900 dark:text-indigo-200"
                              >
                                <InlineMathText text={kc} />
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Core Markdown Preview */}
                  {!lessonEditMode && (
                    <div className="p-4 sm:p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-2">
                      <p className="text-xs font-semibold text-[#6B655E] dark:text-[#9B958C]">
                        Nội dung bài giảng chuẩn KaTeX
                      </p>
                      <MarkdownRenderer content={activeChapter.lesson.coreMarkdown} />
                    </div>
                  )}

                  {/* Worked Examples */}
                  {!lessonEditMode && activeChapter.lesson.workedExamples.length > 0 && (
                    <div className="p-4 rounded-xl border border-violet-200/80 dark:border-violet-900/60 bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3">
                      <p className="text-xs font-semibold text-violet-900 dark:text-violet-200">
                        Ví dụ giải mẫu từng bước ({activeChapter.lesson.workedExamples.length})
                      </p>
                      <div className="space-y-3">
                        {activeChapter.lesson.workedExamples.map((ex, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 rounded-xl border border-violet-200/60 dark:border-violet-900/40 bg-violet-50/35 dark:bg-violet-950/15 space-y-2"
                          >
                            <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                              {ex.title}
                            </p>
                            <div className="text-xs text-[#292524] dark:text-[#E5E0D8] [&>div>p]:my-0">
                              <MarkdownRenderer content={`**Đề bài:** ${ex.problem}`} compact />
                            </div>
                            {ex.steps.length > 0 && (
                              <ol className="space-y-1 pl-4 list-decimal text-xs text-[#292524] dark:text-[#E5E0D8]">
                                {ex.steps.map((step, sIdx) => (
                                  <li key={sIdx} className="leading-relaxed">
                                    <InlineMathText text={step} />
                                  </li>
                                ))}
                              </ol>
                            )}
                            {ex.answer && (
                              <div className="p-2.5 rounded-lg bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50 text-xs text-emerald-950 dark:text-emerald-200 [&>div>p]:my-0">
                                <MarkdownRenderer content={`**Kết quả:** ${ex.answer}`} compact />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Common Pitfalls */}
                  {!lessonEditMode && activeChapter.lesson.commonPitfalls.length > 0 && (
                    <div className="p-4 rounded-xl border border-orange-200/80 dark:border-orange-800/60 bg-orange-50/50 dark:bg-orange-950/20 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-orange-950 dark:text-orange-200">
                        <AlertTriangle className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                        <span>Lỗi hay gặp cần tránh ({activeChapter.lesson.commonPitfalls.length})</span>
                      </div>
                      <ul className="space-y-1.5">
                        {activeChapter.lesson.commonPitfalls.map((pitfall, idx) => (
                          <li
                            key={idx}
                            className="text-xs text-[#292524] dark:text-[#E5E0D8] flex items-start gap-2"
                          >
                            <span className="font-mono text-[11px] font-semibold text-orange-700 dark:text-orange-300 mt-0.5">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="flex-1">
                              <InlineMathText text={pitfall} />
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: MINDMAP + FORMULA SHEET + PRACTICE EXERCISES PREVIEW */}
              {previewTab === 'mindmap_formulas' && (
                <div className="space-y-4">
                  {/* Formula Sheet */}
                  <div className="p-4 rounded-xl border border-indigo-200/80 dark:border-indigo-900/60 bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-indigo-950 dark:text-indigo-200">
                      <Sigma className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      <span>
                        Bảng công thức trọng tâm ({activeChapter.lesson.formulaSheet?.length || 0})
                      </span>
                    </div>
                    {!activeChapter.lesson.formulaSheet ||
                    activeChapter.lesson.formulaSheet.length === 0 ? (
                      <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                        Không có công thức tách riêng cho bài này.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {activeChapter.lesson.formulaSheet.map((f, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-xl border border-[#EFECE6] dark:border-[#2A2825] bg-[#FAF9F6] dark:bg-[#161513] space-y-1.5"
                          >
                            <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                              {f.name}
                            </p>
                            <div className="px-2.5 py-2 rounded-lg bg-[#FFFFFF] dark:bg-[#1C1B19] border border-indigo-200/60 dark:border-indigo-900/50 text-xs overflow-x-auto [&>div>p]:my-0">
                              <MarkdownRenderer content={f.formula} compact />
                            </div>
                            {f.usage && (
                              <p className="text-[11px] text-[#57534E] dark:text-[#B5AFA6] leading-snug">
                                <InlineMathText text={f.usage} />
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Mindmap Nodes */}
                  <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      <Brain className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      <span>
                        Sơ đồ tư duy ({activeChapter.lesson.mindmapNodes.length} nhánh chính)
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {activeChapter.lesson.mindmapNodes.map((node, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl border border-teal-200/70 dark:border-teal-900/50 bg-teal-50/35 dark:bg-teal-950/15 space-y-1.5"
                        >
                          <p className="text-xs font-semibold text-teal-950 dark:text-teal-200">
                            {idx + 1}. <InlineMathText text={node.label} />
                          </p>
                          {node.children.length > 0 && (
                            <ul className="space-y-1 pl-3 border-l-2 border-teal-300/80 dark:border-teal-700/70">
                              {node.children.map((child, cIdx) => (
                                <li
                                  key={cIdx}
                                  className="text-[11.5px] text-[#44403C] dark:text-[#D6D1C8] leading-snug"
                                >
                                  <InlineMathText text={child} />
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Practice Exercises Preview */}
                  {activeChapter.lesson.practiceExercises &&
                    activeChapter.lesson.practiceExercises.length > 0 && (
                      <div className="p-4 rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3">
                        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-950 dark:text-emerald-200">
                          <Target className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                          <span>
                            Bài tập thực hành có lời giải KaTeX (
                            {activeChapter.lesson.practiceExercises.length} bài)
                          </span>
                        </div>
                        <div className="space-y-2.5">
                          {activeChapter.lesson.practiceExercises.map((ex, idx) => (
                            <div
                              key={idx}
                              className="p-3.5 rounded-xl border border-[#EFECE6] dark:border-[#2A2825] bg-[#FAF9F6] dark:bg-[#161513] space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                  {idx + 1}. {ex.title || `Bài tập ${idx + 1}`}
                                </p>
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                    ex.difficulty === 'easy'
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                                      : ex.difficulty === 'hard'
                                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
                                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                                  }`}
                                >
                                  {ex.difficulty === 'easy'
                                    ? 'Dễ'
                                    : ex.difficulty === 'hard'
                                      ? 'Khó'
                                      : 'Vừa'}
                                </span>
                              </div>
                              <div className="text-xs text-[#292524] dark:text-[#E5E0D8] [&>div>p]:my-0">
                                <MarkdownRenderer content={ex.prompt} compact />
                              </div>
                              {ex.hint && (
                                <p className="text-[11px] text-amber-800 dark:text-amber-300">
                                  💡 Gợi ý: <InlineMathText text={ex.hint} />
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              )}

              {/* TAB 3: FLASHCARDS WITH TICK/UNTICK & INLINE EDIT */}
              {previewTab === 'flashcards' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                      Tick chọn các thẻ muốn đưa vào bộ nhớ SM-2 hoặc bấm <strong>Sửa</strong> để chỉnh trực tiếp.
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateChapter(activeChapterIdx, (prev) => ({
                            ...prev,
                            flashcards: prev.flashcards.map((c) => ({ ...c, _selected: true })),
                          }))
                        }
                        className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
                      >
                        Chọn tất cả
                      </button>
                      <span className="text-[#D8D3C8]">·</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateChapter(activeChapterIdx, (prev) => ({
                            ...prev,
                            flashcards: prev.flashcards.map((c) => ({ ...c, _selected: false })),
                          }))
                        }
                        className="text-[11px] font-medium text-[#6B655E] hover:underline cursor-pointer"
                      >
                        Bỏ chọn tất cả
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeChapter.flashcards.map((card, idx) => {
                      const isEditing = editingCardId === card._id;
                      return (
                        <div
                          key={card._id}
                          className={`p-3.5 rounded-xl border transition-opacity space-y-2 ${
                            card._selected
                              ? 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]'
                              : 'border-dashed border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#161513] opacity-55'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <label className="inline-flex items-center gap-2 text-[11px] font-mono text-[#6B655E] dark:text-[#9B958C] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={card._selected}
                                onChange={() =>
                                  updateChapter(activeChapterIdx, (prev) => ({
                                    ...prev,
                                    flashcards: prev.flashcards.map((c) =>
                                      c._id === card._id ? { ...c, _selected: !c._selected } : c
                                    ),
                                  }))
                                }
                                className="rounded accent-emerald-600 cursor-pointer"
                              />
                              <span>Thẻ #{idx + 1}</span>
                            </label>
                            <button
                              type="button"
                              onClick={() => setEditingCardId(isEditing ? null : card._id)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>{isEditing ? 'Xong' : 'Sửa'}</span>
                            </button>
                          </div>

                          {isEditing ? (
                            <div className="space-y-2">
                              <textarea
                                rows={2}
                                value={card.front}
                                onChange={(e) =>
                                  updateChapter(activeChapterIdx, (prev) => ({
                                    ...prev,
                                    flashcards: prev.flashcards.map((c) =>
                                      c._id === card._id ? { ...c, front: e.target.value } : c
                                    ),
                                  }))
                                }
                                placeholder="Mặt trước (câu hỏi / khái niệm)"
                                className="w-full p-2 text-xs rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                              />
                              <textarea
                                rows={2}
                                value={card.back}
                                onChange={(e) =>
                                  updateChapter(activeChapterIdx, (prev) => ({
                                    ...prev,
                                    flashcards: prev.flashcards.map((c) =>
                                      c._id === card._id ? { ...c, back: e.target.value } : c
                                    ),
                                  }))
                                }
                                placeholder="Mặt sau (đáp án / công thức)"
                                className="w-full p-2 text-xs rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                              />
                              <input
                                type="text"
                                value={card.hint}
                                onChange={(e) =>
                                  updateChapter(activeChapterIdx, (prev) => ({
                                    ...prev,
                                    flashcards: prev.flashcards.map((c) =>
                                      c._id === card._id ? { ...c, hint: e.target.value } : c
                                    ),
                                  }))
                                }
                                placeholder="Gợi ý ngắn..."
                                className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                              />
                            </div>
                          ) : (
                            <>
                              <div className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] [&>div>p]:my-0">
                                <MarkdownRenderer content={card.front} compact />
                              </div>
                              <div className="pt-2 border-t border-[#EFECE6] dark:border-[#262422] text-xs text-[#44403C] dark:text-[#D6D1C8] [&>div>p]:my-0">
                                <MarkdownRenderer content={card.back} compact />
                              </div>
                              {card.hint && (
                                <p className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/25 px-2.5 py-1.5 rounded-lg">
                                  💡 Gợi ý: <InlineMathText text={card.hint} />
                                </p>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 4: QUIZ QUESTIONS WITH TICK/UNTICK & INLINE EDIT */}
              {previewTab === 'quiz' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                      Bỏ tick câu chưa ưng ý hoặc bấm <strong>Sửa</strong> để chỉnh câu hỏi, đáp án đúng &amp; giải thích.
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateChapter(activeChapterIdx, (prev) => ({
                            ...prev,
                            quizQuestions: prev.quizQuestions.map((q) => ({
                              ...q,
                              _selected: true,
                            })),
                          }))
                        }
                        className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
                      >
                        Chọn tất cả
                      </button>
                      <span className="text-[#D8D3C8]">·</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateChapter(activeChapterIdx, (prev) => ({
                            ...prev,
                            quizQuestions: prev.quizQuestions.map((q) => ({
                              ...q,
                              _selected: false,
                            })),
                          }))
                        }
                        className="text-[11px] font-medium text-[#6B655E] hover:underline cursor-pointer"
                      >
                        Bỏ chọn tất cả
                      </button>
                    </div>
                  </div>

                  {activeChapter.quizQuestions.map((q, idx) => {
                    const isEditing = editingQuizId === q._id;
                    return (
                      <div
                        key={q._id}
                        className={`p-4 rounded-xl border transition-opacity space-y-2.5 ${
                          q._selected
                            ? 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]'
                            : 'border-dashed border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#161513] opacity-55'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={q._selected}
                              onChange={() =>
                                updateChapter(activeChapterIdx, (prev) => ({
                                  ...prev,
                                  quizQuestions: prev.quizQuestions.map((item) =>
                                    item._id === q._id
                                      ? { ...item, _selected: !item._selected }
                                      : item
                                  ),
                                }))
                              }
                              className="rounded accent-emerald-600 cursor-pointer"
                            />
                            <span>Câu {idx + 1}</span>
                          </label>

                          <button
                            type="button"
                            onClick={() => setEditingQuizId(isEditing ? null : q._id)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>{isEditing ? 'Xong' : 'Sửa'}</span>
                          </button>
                        </div>

                        {isEditing ? (
                          <div className="space-y-2">
                            <textarea
                              rows={2}
                              value={q.prompt}
                              onChange={(e) =>
                                updateChapter(activeChapterIdx, (prev) => ({
                                  ...prev,
                                  quizQuestions: prev.quizQuestions.map((item) =>
                                    item._id === q._id
                                      ? { ...item, prompt: e.target.value }
                                      : item
                                  ),
                                }))
                              }
                              className="w-full p-2 text-xs rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                            />
                            <div className="space-y-1.5">
                              {q.options.map((opt, oIdx) => (
                                <div key={oIdx} className="flex items-center gap-2">
                                  <input
                                    type="radio"
                                    name={`correct-${q._id}`}
                                    checked={q.correctIndex === oIdx}
                                    onChange={() =>
                                      updateChapter(activeChapterIdx, (prev) => ({
                                        ...prev,
                                        quizQuestions: prev.quizQuestions.map((item) =>
                                          item._id === q._id
                                            ? { ...item, correctIndex: oIdx }
                                            : item
                                        ),
                                      }))
                                    }
                                    className="accent-emerald-600 cursor-pointer"
                                    title="Chọn làm đáp án đúng"
                                  />
                                  <span className="font-mono text-xs font-semibold w-4">
                                    {String.fromCharCode(65 + oIdx)}.
                                  </span>
                                  <input
                                    type="text"
                                    value={opt}
                                    onChange={(e) =>
                                      updateChapter(activeChapterIdx, (prev) => ({
                                        ...prev,
                                        quizQuestions: prev.quizQuestions.map((item) =>
                                          item._id === q._id
                                            ? {
                                                ...item,
                                                options: item.options.map((o, i) =>
                                                  i === oIdx ? e.target.value : o
                                                ),
                                              }
                                            : item
                                        ),
                                      }))
                                    }
                                    className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                                  />
                                </div>
                              ))}
                            </div>
                            <textarea
                              rows={2}
                              value={q.explanation}
                              onChange={(e) =>
                                updateChapter(activeChapterIdx, (prev) => ({
                                  ...prev,
                                  quizQuestions: prev.quizQuestions.map((item) =>
                                    item._id === q._id
                                      ? { ...item, explanation: e.target.value }
                                      : item
                                  ),
                                }))
                              }
                              placeholder="Giải thích đáp án..."
                              className="w-full p-2 text-xs rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                            />
                          </div>
                        ) : (
                          <>
                            <div className="text-xs sm:text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] [&>div>p]:my-0">
                              <MarkdownRenderer content={q.prompt} compact />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {q.options.map((opt, oIdx) => {
                                const isCorrect = oIdx === q.correctIndex;
                                const letter = String.fromCharCode(65 + oIdx);
                                return (
                                  <div
                                    key={oIdx}
                                    className={`px-3 py-2 rounded-lg border text-xs flex items-start gap-2 ${
                                      isCorrect
                                        ? 'border-emerald-400/80 bg-emerald-50/80 dark:border-emerald-700 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-200 font-medium'
                                        : 'border-[#EFECE6] dark:border-[#2A2825] bg-[#FAF9F6] dark:bg-[#161513] text-[#44403C] dark:text-[#D6D1C8]'
                                    }`}
                                  >
                                    <span className="font-mono font-semibold shrink-0">
                                      {letter}.
                                    </span>
                                    <span className="flex-1">
                                      <InlineMathText text={opt} />
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                            {q.explanation && (
                              <div className="p-2.5 rounded-lg bg-[#FAF9F6] dark:bg-[#161513] border border-[#EFECE6] dark:border-[#262422] text-[11.5px] text-[#57534E] dark:text-[#B5AFA6] [&>div>p]:my-0">
                                <MarkdownRenderer
                                  content={`**Giải thích:** ${q.explanation}`}
                                  compact
                                />
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB 5: NOTE SUMMARY FOR NOTEBOOK */}
              {previewTab === 'note' && (
                <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      <BookMarked className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span>Bản tóm tắt ngắn đồng bộ sang Sổ tay</span>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={saveToNotebook}
                        onChange={(e) => setSaveToNotebook(e.target.checked)}
                        className="rounded accent-emerald-600 cursor-pointer"
                      />
                      <span>Lưu bản tóm tắt sang Sổ tay</span>
                    </label>
                  </div>
                  <textarea
                    rows={8}
                    value={activeChapter.lesson.noteSummaryMarkdown || ''}
                    onChange={(e) =>
                      updateChapter(activeChapterIdx, (prev) => ({
                        ...prev,
                        lesson: { ...prev.lesson, noteSummaryMarkdown: e.target.value },
                      }))
                    }
                    className="w-full p-3 font-mono text-xs leading-relaxed rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                  />
                  <div className="p-3.5 rounded-lg border border-[#EFECE6] dark:border-[#262422] bg-[#FAF9F6] dark:bg-[#161513]">
                    <p className="text-[11px] font-semibold text-[#6B655E] dark:text-[#9B958C] mb-1.5">
                      Xem trước hiển thị KaTeX trong Sổ tay:
                    </p>
                    <MarkdownRenderer
                      content={activeChapter.lesson.noteSummaryMarkdown || activeChapter.lesson.summary}
                      compact
                    />
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="p-3.5 rounded-xl border border-[#FCA5A5] dark:border-rose-800/70 bg-[#FEF2F2] dark:bg-[#2A1515] text-xs text-[#B91C1C] dark:text-[#FCA5A5] flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{errorMsg}</p>
                </div>
              )}
            </div>
          ) : (
            /* INPUT & UPLOAD STEP — Compact 2-Column Desktop Layout (1280x800 Zero Deep Scroll) */
            <div className="space-y-3">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-stretch">
                {/* LEFT COLUMN: Multi-File Drag/Drop + Ctrl+V Images + Public URL + Text/Syllabus */}
                <div className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-col gap-2.5">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        Nguồn tệp ({attachedFiles.length}/{MAX_FILES_COUNT} · PDF, DOCX, PPTX, Ảnh, TXT/MD)
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                        <ClipboardPaste className="w-3 h-3" />
                        <span>Ctrl+V dán ảnh</span>
                      </span>
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept=".pdf,.docx,.pptx,.txt,.md,image/*"
                      className="hidden"
                      onChange={(e) => {
                        const list = e.target.files ? Array.from(e.target.files) : [];
                        if (list.length > 0) {
                          void processFiles(list);
                        }
                        e.target.value = '';
                      }}
                    />

                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (!loading) setIsDragOver(true);
                      }}
                      onDragLeave={() => setIsDragOver(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragOver(false);
                        if (loading) return;
                        const list = e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];
                        if (list.length > 0) {
                          void processFiles(list);
                        }
                      }}
                      onClick={() => {
                        if (!loading && attachedFiles.length < MAX_FILES_COUNT) {
                          fileInputRef.current?.click();
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if ((e.key === 'Enter' || e.key === ' ') && !loading) {
                          e.preventDefault();
                          fileInputRef.current?.click();
                        }
                      }}
                      className={`px-3 py-2.5 rounded-xl border-2 border-dashed transition-colors cursor-pointer ${
                        isDragOver
                          ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
                          : 'border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] hover:border-[#A8A29E] dark:hover:border-[#57534E]'
                      }`}
                    >
                      {attachedFiles.length > 0 ? (
                        <div className="space-y-2" onClick={(e) => e.stopPropagation()}>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[126px] overflow-y-auto pr-0.5">
                            {attachedFiles.map((file) => {
                              const badge = fileKindBadge(file.kind);
                              return (
                                <div
                                  key={file.id}
                                  className="p-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex items-center gap-2 min-w-0"
                                >
                                  {file.previewDataUrl ? (
                                    <img
                                      src={file.previewDataUrl}
                                      alt={file.name}
                                      className="w-8 h-8 rounded object-cover border border-[#E6E2DA] dark:border-[#2D2B28] shrink-0"
                                    />
                                  ) : (
                                    <div className="w-8 h-8 rounded bg-[#FAF9F6] dark:bg-[#141312] border border-[#E6E2DA] dark:border-[#2D2B28] flex items-center justify-center shrink-0 text-indigo-600 dark:text-indigo-300">
                                      {file.kind === 'pptx' ? (
                                        <FileSpreadsheet className="w-3.5 h-3.5" />
                                      ) : file.kind === 'image' ? (
                                        <ImageIcon className="w-3.5 h-3.5" />
                                      ) : (
                                        <FileText className="w-3.5 h-3.5" />
                                      )}
                                    </div>
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                                      {file.name}
                                    </p>
                                    <p className="text-[11px] font-mono tabular-nums text-[#6B655E] dark:text-[#9B958C]">
                                      {badge.label} · {formatFileSize(file.sizeBytes)}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={loading}
                                    onClick={() => handleRemoveFile(file.id)}
                                    className="p-1 rounded text-[#8A837A] hover:text-[#B91C1C] hover:bg-[#FEF2F2] dark:hover:bg-[#2A1515] cursor-pointer shrink-0"
                                    aria-label={`Gỡ tệp ${file.name}`}
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>

                          {attachedFiles.length < MAX_FILES_COUNT && (
                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                                Thêm tối đa {MAX_FILES_COUNT - attachedFiles.length} tệp hoặc Ctrl+V
                              </span>
                              <button
                                type="button"
                                disabled={loading}
                                onClick={() => fileInputRef.current?.click()}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Thêm tệp</span>
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center gap-3 py-2">
                          <div className="w-9 h-9 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex items-center justify-center shrink-0 text-[#6B655E] dark:text-[#9B958C]">
                            <Upload className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                              Kéo thả tối đa 6 tệp (PDF, Word, Slide, Ảnh, TXT/MD) hoặc bấm chọn
                            </p>
                            <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                              Hỗ trợ đọc công thức ảnh chụp · Bấm{' '}
                              <kbd className="px-1 py-0.2 rounded border border-[#D8D3C8] dark:border-[#34322E] font-mono text-[10px]">
                                Ctrl+V
                              </kbd>{' '}
                              dán trực tiếp nhiều trang sách
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Public URL input */}
                  <div className="space-y-1">
                    <label
                      htmlFor="study-pack-source-url"
                      className="flex items-center justify-between gap-2 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span>URL tài liệu công khai (Web / Google Docs)</span>
                      </span>
                      {cleanSourceUrl && (
                        <span
                          className={`text-[11px] font-mono ${
                            isSourceUrlValidFormat
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {isSourceUrlValidFormat ? 'URL hợp lệ ✓' : 'Cần https://'}
                        </span>
                      )}
                    </label>
                    <div className="relative">
                      <Link2 className="w-3.5 h-3.5 text-[#8A837A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="study-pack-source-url"
                        type="url"
                        value={sourceUrl}
                        onChange={(e) => setSourceUrl(e.target.value)}
                        disabled={loading}
                        placeholder="https://docs.google.com/document/d/... hoặc link bài giảng công khai"
                        className="w-full pl-9 pr-8 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                      />
                      {sourceUrl && !loading && (
                        <button
                          type="button"
                          onClick={() => setSourceUrl('')}
                          className="p-1 text-[#8A837A] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                          aria-label="Xóa đường dẫn URL"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Direct Paste Text / Syllabus */}
                  <div className="flex-1 flex flex-col space-y-1 min-h-[110px]">
                    <label
                      htmlFor="study-pack-text"
                      className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]"
                    >
                      Dán trực tiếp văn bản / đề cương / trọng tâm ôn thi
                    </label>
                    <textarea
                      id="study-pack-text"
                      rows={4}
                      value={textContent}
                      onChange={(e) => setTextContent(e.target.value)}
                      disabled={loading}
                      placeholder={`Dán đề cương môn ${selectedSubject?.code || ''}, nội dung slide nhiều chương, công thức toán hoặc yêu cầu nhấn mạnh...`}
                      className="w-full flex-1 min-h-[96px] px-3 py-2 text-xs leading-relaxed rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9] resize-none"
                    />
                  </div>
                </div>

                {/* RIGHT COLUMN: Subject + Lesson Title + Split Mode + Gemini 4 + Counts + 2 Sync Checkboxes */}
                <div className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-col justify-between gap-2.5">
                  {/* Target Subject + Lesson Title */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label
                        htmlFor="study-pack-subject"
                        className="block text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]"
                      >
                        Môn học đích
                      </label>
                      <select
                        id="study-pack-subject"
                        value={selectedSubjectId}
                        onChange={(e) => setSelectedSubjectId(e.target.value)}
                        disabled={loading}
                        className="w-full px-2.5 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                      >
                        {subjects.map((subj) => (
                          <option key={subj.id} value={subj.id}>
                            {subj.icon} {subj.code} · {subj.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="study-pack-title-hint"
                        className="block text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]"
                      >
                        Tên bài học gợi ý (tùy chọn)
                      </label>
                      <input
                        id="study-pack-title-hint"
                        type="text"
                        value={titleHint}
                        onChange={(e) => setTitleHint(e.target.value)}
                        disabled={loading}
                        placeholder="VD: Đề cương Giải tích 1 · Ch.1–3"
                        className="w-full px-2.5 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                      />
                    </div>
                  </div>

                  {/* Split Mode */}
                  <div className="space-y-1">
                    <span className="block text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Chế độ tách bài
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => {
                          playSoftTap();
                          setSplitMode('single');
                        }}
                        className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          splitMode === 'single'
                            ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#A8A29E]'
                        }`}
                      >
                        <p className="text-xs font-semibold">📘 1 bài chuyên sâu</p>
                        <p
                          className={`mt-0.5 text-[11px] leading-snug ${
                            splitMode === 'single'
                              ? 'text-[#FAF9F6]/80 dark:text-[#141312]/75'
                              : 'text-[#6B655E] dark:text-[#9B958C]'
                          }`}
                        >
                          Gộp thành 1 bài đầy đủ công thức &amp; bài tập.
                        </p>
                      </button>

                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => {
                          playSoftTap();
                          setSplitMode('multi');
                        }}
                        className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          splitMode === 'multi'
                            ? 'border-teal-600 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-[#141312]'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] hover:border-teal-400'
                        }`}
                      >
                        <p className="text-xs font-semibold">📚 Tự tách 2–5 bài theo chương</p>
                        <p
                          className={`mt-0.5 text-[11px] leading-snug ${
                            splitMode === 'multi'
                              ? 'text-white/85 dark:text-[#141312]/80'
                              : 'text-[#6B655E] dark:text-[#9B958C]'
                          }`}
                        >
                          Tự chia từng chương từ slide/giáo trình dài.
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* Gemini 4 Reasoning Level */}
                  <div className="space-y-1">
                    <span className="block text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Mức suy luận Gemini 4
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => {
                          playSoftTap();
                          setAiMode('gemini-4-neon');
                        }}
                        className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          aiMode === 'gemini-4-neon'
                            ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#A8A29E]'
                        }`}
                      >
                        <p className="text-xs font-semibold">⚖️ Gemini 4 Neon</p>
                        <p
                          className={`mt-0.5 text-[11px] leading-snug ${
                            aiMode === 'gemini-4-neon'
                              ? 'text-[#FAF9F6]/80 dark:text-[#141312]/75'
                              : 'text-[#6B655E] dark:text-[#9B958C]'
                          }`}
                        >
                          Nhanh, cân bằng cho slide &amp; đề cương.
                        </p>
                      </button>

                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => {
                          playSoftTap();
                          setAiMode('gemini-4-carbon');
                        }}
                        className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          aiMode === 'gemini-4-carbon'
                            ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-400 dark:bg-indigo-400 dark:text-[#141312]'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] hover:border-indigo-400'
                        }`}
                      >
                        <p className="text-xs font-semibold">🧠 Gemini 4 Carbon</p>
                        <p
                          className={`mt-0.5 text-[11px] leading-snug ${
                            aiMode === 'gemini-4-carbon'
                              ? 'text-white/85 dark:text-[#141312]/80'
                              : 'text-[#6B655E] dark:text-[#9B958C]'
                          }`}
                        >
                          Suy luận sâu Toán cao cấp &amp; C++.
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* SM-2 Flashcards + Quiz Counts */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label
                        htmlFor="study-pack-fc-count"
                        className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]"
                      >
                        Thẻ nhớ SM-2 {splitMode === 'multi' ? '/ bài' : ''}
                      </label>
                      <select
                        id="study-pack-fc-count"
                        value={flashcardCount}
                        disabled={loading}
                        onChange={(e) => setFlashcardCount(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                      >
                        <option value={5}>5 thẻ</option>
                        <option value={6}>6 thẻ</option>
                        <option value={8}>8 thẻ (khuyên dùng)</option>
                        <option value={10}>10 thẻ</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="study-pack-quiz-count"
                        className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]"
                      >
                        Câu Quiz {splitMode === 'multi' ? '/ bài' : ''}
                      </label>
                      <select
                        id="study-pack-quiz-count"
                        value={quizCount}
                        disabled={loading}
                        onChange={(e) => setQuizCount(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                      >
                        <option value={4}>4 câu</option>
                        <option value={5}>5 câu</option>
                        <option value={6}>6 câu (khuyên dùng)</option>
                        <option value={8}>8 câu</option>
                      </select>
                    </div>
                  </div>

                  {/* Two Auto-Sync Checkboxes */}
                  <div className="pt-2 border-t border-[#EFECE6] dark:border-[#262422] space-y-2">
                    <label className="flex items-start gap-2 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={saveToNotebook}
                        disabled={loading}
                        onChange={(e) => setSaveToNotebook(e.target.checked)}
                        className="w-4 h-4 mt-0.5 rounded accent-emerald-600 cursor-pointer shrink-0"
                      />
                      <span className="leading-snug">
                        📒 Lưu bản tóm tắt sang Sổ tay{' '}
                        <span className="font-normal text-[#6B655E] dark:text-[#9B958C]">
                          (ghi chú KaTeX gắn đúng môn)
                        </span>
                      </span>
                    </label>

                    <label className="flex items-start gap-2 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoScheduleReviews}
                        disabled={loading}
                        onChange={(e) => setAutoScheduleReviews(e.target.checked)}
                        className="w-4 h-4 mt-0.5 rounded accent-teal-600 cursor-pointer shrink-0"
                      />
                      <span className="leading-snug">
                        📅 Tự xếp lịch ôn ngắt quãng (Ngày +1, +3, +7, +14) vào Kế hoạch{' '}
                        <span className="font-normal text-[#6B655E] dark:text-[#9B958C]">
                          (gắn #on-ngat-quang trên Kanban &amp; Lịch tháng)
                        </span>
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              {/* 4-Step Visual Processing Progress Stepper */}
              {loading && (
                <div className="p-4 sm:p-5 rounded-xl border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/60 dark:bg-indigo-950/25 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Loader2 className="w-4 h-4 animate-spin text-indigo-600 dark:text-indigo-400 shrink-0" />
                      <p className="text-xs font-semibold text-indigo-950 dark:text-indigo-200">
                        {em} đang nhờ{' '}
                        {aiMode === 'gemini-4-carbon' ? 'Gemini 4 Carbon' : 'Gemini 4 Neon'}{' '}
                        xử lý trọn bộ học liệu ({splitMode === 'multi' ? 'tách chương tự động' : '1 bài chuyên sâu'})...
                      </p>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-indigo-700 dark:text-indigo-300 shrink-0">
                      {elapsedSeconds}s
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="h-1.5 w-full rounded-full bg-indigo-200/70 dark:bg-indigo-900/60 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400 transition-all duration-500"
                      style={{ width: `${Math.min(96, progressStep * 24)}%` }}
                    />
                  </div>

                  {/* 4 Steps Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {PROGRESS_STEPS.map((st) => {
                      const isDone = progressStep > st.id;
                      const isActive = progressStep === st.id;
                      return (
                        <div
                          key={st.id}
                          className={`p-2.5 rounded-xl border transition-all ${
                            isActive
                              ? 'border-indigo-500 bg-[#FFFFFF] dark:bg-[#1C1B19] shadow-xs'
                              : isDone
                                ? 'border-emerald-300/80 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30'
                                : 'border-indigo-200/50 dark:border-indigo-900/40 bg-[#FFFFFF]/55 dark:bg-[#181715]/55 opacity-65'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`w-5 h-5 rounded-full text-[10px] font-mono font-bold flex items-center justify-center shrink-0 ${
                                isDone
                                  ? 'bg-emerald-600 text-white'
                                  : isActive
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                              }`}
                            >
                              {isDone ? <Check className="w-3 h-3" /> : st.id}
                            </span>
                            <span className="text-[11px] font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-tight">
                              {st.title}
                            </span>
                          </div>
                          <p className="mt-1 text-[10.5px] text-[#6B655E] dark:text-[#9B958C] leading-snug">
                            {st.detail}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Error Banner */}
              {errorMsg && (
                <div className="p-3.5 rounded-xl border border-[#FCA5A5] dark:border-rose-800/70 bg-[#FEF2F2] dark:bg-[#2A1515] text-xs text-[#B91C1C] dark:text-[#FCA5A5] flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{errorMsg}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Sticky Footer */}
        {!savedSummary && (
          <div className="px-4 sm:px-5 py-2.5 border-t border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#181715] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-medium text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] disabled:opacity-40 cursor-pointer"
            >
              Đóng
            </button>

            {inPreviewState ? (
              <button
                type="button"
                disabled={totalsPreview.lessonsCount === 0}
                onClick={handleSaveAll}
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-[#141312] text-xs font-semibold shadow-sm transition-colors disabled:opacity-45 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  ✅ Lưu trọn bộ &amp; Đồng bộ ({totalsPreview.lessonsCount} bài ·{' '}
                  {totalsPreview.cardsCount} thẻ SM-2 · {totalsPreview.quizCount} Quiz
                  {saveToNotebook ? ` · ${totalsPreview.lessonsCount} Sổ tay` : ''}
                  {autoScheduleReviews ? ` · ${totalsPreview.lessonsCount * 4} mốc 1-3-7-14` : ''})
                </span>
              </button>
            ) : (
              <button
                type="button"
                disabled={loading || !canGenerate}
                onClick={() => void handleGenerate()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed transition-opacity cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Bước {progressStep}/4 · Đang phân tích...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-400 dark:text-amber-600" />
                    <span>
                      Phân tích &amp; Tạo{' '}
                      {splitMode === 'multi' ? 'nhiều bài theo chương' : 'bài chuyên sâu'} bằng Gemini 4
                    </span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

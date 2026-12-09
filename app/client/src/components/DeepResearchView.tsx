import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  FileText,
  HelpCircle,
  History,
  Layers,
  Loader2,
  Microscope,
  PanelLeft,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  XCircle,
  Zap,
} from 'lucide-react';
import { DomainId, SubjectItem } from '../types';
import {
  DeepResearchDepth,
  DeepResearchStudyPackResult,
  cancelDeepResearch,
  generateDeepResearchStudyPack,
  getDeepResearchStatus,
  startDeepResearch,
} from '../services/aiClient';
import { MarkdownRenderer } from './MarkdownRenderer';
import { createId } from '../utils/helpers';
import { playReceiveChime, playSoftTap, playSuccessChime } from '../utils/audio';

const STORAGE_KEY = 'scholaros_deep_research_v1';
const POLL_INTERVAL_MS = 6000;

interface DynamicSubjectOption {
  id: string;
  label: string;
  domain: DomainId;
}

const OUTPUT_FORMAT_OPTIONS = [
  'Báo cáo học thuật có trích dẫn',
  'Tóm tắt ôn thi trọng tâm',
  'Dàn ý tiểu luận / đồ án',
  'So sánh kỹ thuật',
] as const;

type OutputFormatOption = (typeof OUTPUT_FORMAT_OPTIONS)[number];

const QUICK_TOPIC_SUGGESTIONS: Array<{
  label: string;
  subjectCode: string;
  topic: string;
}> = [
  {
    label: 'Cấu trúc cây C++ & CSDL',
    subjectCode: 'CS101',
    topic:
      'So sánh chuyên sâu Red-Black Tree, AVL Tree và B+ Tree trong thiết kế cấu trúc dữ liệu C++ và chỉ mục cơ sở dữ liệu hiện đại',
  },
  {
    label: 'Chuỗi Taylor & Fourier',
    subjectCode: 'MATH101',
    topic:
      'Bản chất khai triển Taylor, biến đổi Fourier và các ứng dụng trực quan trong xử lý tín hiệu và học máy',
  },
  {
    label: 'Kiến trúc Web 2026',
    subjectCode: 'WEB202',
    topic:
      'Phân tích kiến trúc React Server Components, Streaming SSR và kỹ thuật tối ưu Core Web Vitals thực chiến',
  },
  {
    label: 'Viết Literature Review',
    subjectCode: 'ENG101',
    topic:
      'Phương pháp tổng quan tài liệu (Literature Review) chuẩn học thuật quốc tế theo APA 7 kèm cấu trúc câu và ví dụ mẫu',
  },
];

export interface DeepResearchGeneratedPackMeta {
  deckId?: string;
  quizId?: string;
  cardsCount: number;
  quizCount: number;
}

export interface DeepResearchSession {
  id: string;
  interactionId: string;
  topic: string;
  subjectName: string;
  depth: DeepResearchDepth;
  agent: string;
  outputFormat: OutputFormatOption;
  status: string;
  reportMarkdown: string;
  progressSteps: string[];
  errorMessage?: string;
  startedAt: string;
  completedAt?: string;
  durationSec?: number;
  savedNoteId?: string;
  generatedStudyPack?: DeepResearchGeneratedPackMeta;
}

export interface SaveResearchStudyPackPayload {
  topic: string;
  subjectName: string;
  domain: DomainId;
  pack: DeepResearchStudyPackResult;
}

interface DeepResearchViewProps {
  subjects: SubjectItem[];
  userName?: string;
  companionName?: string;
  onSaveToNote: (payload: {
    title: string;
    content: string;
    domain: DomainId;
    tags: string[];
  }) => string | void;
  onSaveStudyPackFromReport?: (
    payload: SaveResearchStudyPackPayload
  ) => DeepResearchGeneratedPackMeta;
  onJumpToDeck?: (deckId: string) => void;
  onJumpToQuiz?: (quizId: string) => void;
}

function loadSavedSessions(): DeepResearchSession[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is DeepResearchSession =>
        Boolean(item && typeof item === 'object' && typeof item.id === 'string' && typeof item.topic === 'string')
    );
  } catch {
    return [];
  }
}

function saveSessionsToStorage(sessions: DeepResearchSession[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    window.dispatchEvent(new Event('scholaros:activity-updated'));
  } catch {
    // Ignore storage quota issues safely
  }
}

function isTerminalStatus(status: string): boolean {
  const s = status.toLowerCase();
  return (
    s === 'completed' ||
    s === 'failed' ||
    s === 'cancelled' ||
    s === 'canceled' ||
    s === 'error'
  );
}

function formatElapsedTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatRelativeDate(iso: string): string {
  try {
    const date = new Date(iso);
    const diffMs = Date.now() - date.getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Vừa xong';
    if (mins < 60) return `${mins} phút trước`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} giờ trước`;
    return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  } catch {
    return '';
  }
}

function resolveDomainForSubject(subjectCodeOrName: string, options: DynamicSubjectOption[]): DomainId {
  const norm = subjectCodeOrName.trim().toLowerCase();
  const matched = options.find(
    (item) => item.id.toLowerCase() === norm || item.label.toLowerCase() === norm
  );
  return matched?.domain || 'reading';
}

function extractErrorText(err: unknown): string {
  if (!err) return '';
  if (typeof err === 'string') return err;
  if (Array.isArray(err)) {
    return err.map((item) => extractErrorText(item)).filter(Boolean).join('; ');
  }
  if (typeof err === 'object') {
    const obj = err as Record<string, unknown>;
    if (typeof obj.message === 'string') return obj.message;
    if (typeof obj.error === 'string') return obj.error;
    try {
      return JSON.stringify(obj);
    } catch {
      return 'Lỗi không xác định từ Gemini Deep Research.';
    }
  }
  return String(err);
}

function slugifyFileName(input: string): string {
  const normalized = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .toLowerCase()
    .slice(0, 60);
  return normalized || 'bao-cao-nghien-cuu-sau';
}

export const DeepResearchView: React.FC<DeepResearchViewProps> = ({
  subjects,
  userName,
  companionName,
  onSaveToNote,
  onSaveStudyPackFromReport,
  onJumpToDeck,
  onJumpToQuiz,
}) => {
  const subjectOptions = useMemo<DynamicSubjectOption[]>(() => {
    const base: DynamicSubjectOption[] = [{ id: 'Chung', label: 'Chung', domain: 'reading' }];
    const seen = new Set<string>(['chung']);
    for (const subj of subjects) {
      const code = (subj.code || subj.name || '').trim();
      if (!code) continue;
      const key = code.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      base.push({
        id: code,
        label: subj.name && subj.name !== code ? `${code} · ${subj.name}` : code,
        domain: subj.domain || 'reading',
      });
    }
    return base;
  }, [subjects]);

  const [sessions, setSessions] = useState<DeepResearchSession[]>(() => loadSavedSessions());
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(() => {
    const initial = loadSavedSessions();
    const running = initial.find((s) => !isTerminalStatus(s.status));
    return running?.id ?? null;
  });

  // Creation form state
  const [topic, setTopic] = useState('');
  const [subjectName, setSubjectName] = useState<string>('Chung');
  const [depth, setDepth] = useState<DeepResearchDepth>('standard');
  const [outputFormat, setOutputFormat] = useState<OutputFormatOption>(
    'Báo cáo học thuật có trích dẫn'
  );
  const [isStarting, setIsStarting] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showMobileHistory, setShowMobileHistory] = useState(false);
  const [showStepsLog, setShowStepsLog] = useState(false);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [generatingPackId, setGeneratingPackId] = useState<string | null>(null);
  const [packError, setPackError] = useState<string | null>(null);

  const pollingInFlightRef = useRef(false);

  useEffect(() => {
    saveSessionsToStorage(sessions);
  }, [sessions]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === selectedSessionId) || null,
    [sessions, selectedSessionId]
  );

  const isActiveRunning = Boolean(activeSession && !isTerminalStatus(activeSession.status));

  // Elapsed timer tick while active session is running
  useEffect(() => {
    if (!isActiveRunning) return;
    setNowTick(Date.now());
    const timer = window.setInterval(() => {
      setNowTick(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isActiveRunning, activeSession?.id]);

  // Poll status every 6 seconds while active session is running
  useEffect(() => {
    if (!activeSession || isTerminalStatus(activeSession.status) || !activeSession.interactionId) {
      return;
    }

    const sessionId = activeSession.id;
    const interactionId = activeSession.interactionId;
    const startedAtMs = new Date(activeSession.startedAt).getTime();
    let cancelledEffect = false;

    const pollOnce = async () => {
      if (pollingInFlightRef.current || cancelledEffect) return;
      pollingInFlightRef.current = true;
      try {
        const result = await getDeepResearchStatus(interactionId);
        if (cancelledEffect) return;

        const nextStatus = result.status || 'in_progress';
        const terminal = isTerminalStatus(nextStatus);
        const errText = extractErrorText(result.error);

        setSessions((prev) =>
          prev.map((item) => {
            if (item.id !== sessionId) return item;
            const mergedSteps =
              result.progressSteps.length > 0 ? result.progressSteps : item.progressSteps;
            const durationSec = terminal
              ? Math.max(1, Math.round((Date.now() - startedAtMs) / 1000))
              : item.durationSec;

            return {
              ...item,
              status: nextStatus,
              reportMarkdown: result.reportMarkdown || item.reportMarkdown,
              progressSteps: mergedSteps,
              errorMessage:
                nextStatus === 'failed'
                  ? errText || 'Phiên nghiên cứu gặp sự cố từ máy chủ Gemini.'
                  : errText || item.errorMessage,
              completedAt: terminal ? item.completedAt || new Date().toISOString() : undefined,
              durationSec,
            };
          })
        );

        if (nextStatus === 'completed') {
          playSuccessChime();
        }
      } catch (err) {
        if (cancelledEffect) return;
        const msg = err instanceof Error ? err.message : String(err);
        setSessions((prev) =>
          prev.map((item) =>
            item.id === sessionId ? { ...item, errorMessage: msg } : item
          )
        );
      } finally {
        pollingInFlightRef.current = false;
      }
    };

    // Initial check quickly after mounting/selecting a running session, then every 6 seconds
    const initialTimeout = window.setTimeout(pollOnce, 2500);
    const intervalId = window.setInterval(pollOnce, POLL_INTERVAL_MS);

    return () => {
      cancelledEffect = true;
      window.clearTimeout(initialTimeout);
      window.clearInterval(intervalId);
    };
  }, [activeSession?.id, activeSession?.interactionId, activeSession?.status, activeSession?.startedAt]);

  const handleStartResearch = useCallback(
    async (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      const trimmedTopic = topic.trim();
      if (!trimmedTopic) {
        setFormError('Hãy nhập đề tài bạn muốn nghiên cứu sâu.');
        return;
      }

      playSoftTap();
      setFormError(null);
      setIsStarting(true);

      try {
        const res = await startDeepResearch({
          topic: trimmedTopic,
          subjectName,
          depth,
          outputFormat,
        });

        const newSession: DeepResearchSession = {
          id: createId('research'),
          interactionId: res.interactionId,
          topic: trimmedTopic,
          subjectName,
          depth,
          agent: res.agent,
          outputFormat,
          status: res.status || 'in_progress',
          reportMarkdown: '',
          progressSteps: [],
          startedAt: new Date().toISOString(),
        };

        setSessions((prev) => [newSession, ...prev]);
        setSelectedSessionId(newSession.id);
        setTopic('');
        setShowStepsLog(false);
        playReceiveChime();
      } catch (err) {
        setFormError(
          err instanceof Error
            ? err.message
            : 'Không thể khởi chạy Gemini Deep Research. Vui lòng thử lại.'
        );
      } finally {
        setIsStarting(false);
      }
    },
    [topic, subjectName, depth, outputFormat]
  );

  const handleCancelActive = useCallback(async () => {
    if (!activeSession || !activeSession.interactionId || isCancelling) return;
    playSoftTap();
    setIsCancelling(true);
    const sessionId = activeSession.id;
    const startedAtMs = new Date(activeSession.startedAt).getTime();

    try {
      await cancelDeepResearch(activeSession.interactionId);
      setSessions((prev) =>
        prev.map((item) =>
          item.id === sessionId
            ? {
                ...item,
                status: 'cancelled',
                completedAt: new Date().toISOString(),
                durationSec: Math.max(1, Math.round((Date.now() - startedAtMs) / 1000)),
              }
            : item
        )
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể dừng phiên nghiên cứu.';
      setSessions((prev) =>
        prev.map((item) =>
          item.id === sessionId ? { ...item, errorMessage: msg } : item
        )
      );
    } finally {
      setIsCancelling(false);
    }
  }, [activeSession, isCancelling]);

  const handleDeleteSession = useCallback(
    (id: string) => {
      playSoftTap();
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (selectedSessionId === id) {
        setSelectedSessionId(null);
      }
    },
    [selectedSessionId]
  );

  const handleCopyMarkdown = useCallback(async (session: DeepResearchSession) => {
    if (!session.reportMarkdown) return;
    playSoftTap();
    try {
      await navigator.clipboard.writeText(session.reportMarkdown);
      setCopiedId(session.id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === session.id ? null : cur));
      }, 2000);
    } catch {
      // Fallback ignored cleanly
    }
  }, []);

  const handleDownloadMarkdown = useCallback((session: DeepResearchSession) => {
    if (!session.reportMarkdown) return;
    playSoftTap();
    const header = [
      `# ${session.topic}`,
      '',
      `> Môn học: ${session.subjectName} · Kiểu báo cáo: ${session.outputFormat} · Agent: \`${session.agent}\``,
      '',
      '---',
      '',
    ].join('\n');
    const blob = new Blob([header + session.reportMarkdown], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${slugifyFileName(session.topic)}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, []);

  const handleSaveReportToNote = useCallback(
    (session: DeepResearchSession) => {
      if (!session.reportMarkdown) return;
      playSoftTap();
      const noteBody = [
        `> **Nghiên cứu sâu (${session.depth === 'max' ? 'Chuyên sâu Max' : 'Tiêu chuẩn'})** · Môn: ${session.subjectName} · ${session.outputFormat}`,
        '',
        session.reportMarkdown,
      ].join('\n');

      const createdId = onSaveToNote({
        title: `Nghiên cứu sâu: ${session.topic.slice(0, 72)}`,
        content: noteBody,
        domain: resolveDomainForSubject(session.subjectName, subjectOptions),
        tags: [
          'deep-research',
          session.subjectName.toLowerCase(),
          session.depth === 'max' ? 'max-depth' : 'standard',
        ],
      });

      setSessions((prev) =>
        prev.map((item) =>
          item.id === session.id
            ? { ...item, savedNoteId: createdId || 'saved' }
            : item
        )
      );
    },
    [onSaveToNote, subjectOptions]
  );

  const handleGenerateStudyPack = useCallback(
    async (session: DeepResearchSession) => {
      if (!session.reportMarkdown || generatingPackId === session.id || !onSaveStudyPackFromReport) {
        return;
      }
      playSoftTap();
      setPackError(null);
      setGeneratingPackId(session.id);

      try {
        const pack = await generateDeepResearchStudyPack({
          topic: session.topic,
          subjectName: session.subjectName,
          reportMarkdown: session.reportMarkdown,
          userName,
          companionName,
        });

        const domain = resolveDomainForSubject(session.subjectName, subjectOptions);
        const savedMeta = onSaveStudyPackFromReport({
          topic: session.topic,
          subjectName: session.subjectName,
          domain,
          pack,
        });

        setSessions((prev) =>
          prev.map((item) =>
            item.id === session.id ? { ...item, generatedStudyPack: savedMeta } : item
          )
        );
        playSuccessChime();
      } catch (err) {
        setPackError(
          err instanceof Error
            ? err.message
            : 'Không thể tạo Thẻ nhớ SM-2 & Quiz lúc này. Anh thử lại sau giây lát nhé.'
        );
      } finally {
        setGeneratingPackId(null);
      }
    },
    [companionName, generatingPackId, onSaveStudyPackFromReport, subjectOptions, userName]
  );

  const handleRetryFromSession = useCallback((session: DeepResearchSession) => {
    playSoftTap();
    setTopic(session.topic);
    const exists = subjectOptions.some((opt) => opt.id === session.subjectName);
    setSubjectName(exists ? session.subjectName : 'Chung');
    setDepth(session.depth);
    setOutputFormat(session.outputFormat);
    setFormError(null);
    setSelectedSessionId(null);
  }, [subjectOptions]);

  const activeElapsedSeconds = useMemo(() => {
    if (!activeSession) return 0;
    if (typeof activeSession.durationSec === 'number' && isTerminalStatus(activeSession.status)) {
      return activeSession.durationSec;
    }
    const startMs = new Date(activeSession.startedAt).getTime();
    return Math.max(0, Math.floor((nowTick - startMs) / 1000));
  }, [activeSession, nowTick]);

  const renderStatusIcon = (status: string) => {
    const s = status.toLowerCase();
    if (s === 'completed') {
      return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />;
    }
    if (s === 'failed' || s === 'error') {
      return <AlertCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />;
    }
    if (s === 'cancelled' || s === 'canceled') {
      return <XCircle className="w-3.5 h-3.5 text-[#78716C] dark:text-[#8E887F] shrink-0" />;
    }
    return <Loader2 className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 animate-spin shrink-0" />;
  };

  const historyListContent = (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-[#E5E2D9] dark:border-[#262623] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            playSoftTap();
            setSelectedSessionId(null);
            setFormError(null);
            setShowMobileHistory(false);
          }}
          className="flex-1 h-9 px-3 rounded-xl bg-[#1C1917] text-[#F7F6F2] dark:bg-[#F2EFE9] dark:text-[#121211] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Nghiên cứu mới</span>
        </button>
      </div>

      <div className="px-3 pt-3 pb-1.5 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C] dark:text-[#8E887F] inline-flex items-center gap-1.5">
          <History className="w-3 h-3" />
          <span>Lịch sử báo cáo ({sessions.length})</span>
        </span>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2.5 pb-3 space-y-1.5">
        {sessions.length === 0 ? (
          <div className="px-3 py-8 text-center rounded-xl border border-dashed border-[#E5E2D9] dark:border-[#2C2B28] text-xs text-[#78716C] dark:text-[#8E887F] leading-relaxed">
            Chưa có báo cáo nghiên cứu nào. Hãy nhập đề tài bên phải để bắt đầu.
          </div>
        ) : (
          sessions.map((item) => {
            const selected = item.id === selectedSessionId;
            return (
              <div
                key={item.id}
                className={`group relative rounded-xl border transition-all ${
                  selected
                    ? 'border-[#1C1917]/30 dark:border-[#F2EFE9]/30 bg-[#FFFFFF] dark:bg-[#1E1E1B] shadow-xs'
                    : 'border-transparent hover:border-[#E5E2D9] dark:hover:border-[#2C2B28] hover:bg-[#FFFFFF]/70 dark:hover:bg-[#1A1A18]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    setSelectedSessionId(item.id);
                    setShowMobileHistory(false);
                  }}
                  className="w-full text-left p-2.5 pr-8 cursor-pointer"
                >
                  <div className="flex items-start gap-2">
                    <div className="mt-0.5">{renderStatusIcon(item.status)}</div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] line-clamp-2 leading-snug">
                        {item.topic}
                      </p>
                      <div className="mt-1.5 flex items-center flex-wrap gap-1.5 text-[10px] text-[#78716C] dark:text-[#8E887F]">
                        <span className="px-1.5 py-0.5 rounded bg-[#F1EFE9] dark:bg-[#262623] text-[#44403C] dark:text-[#D6D3CD] font-medium leading-none">
                          {item.subjectName}
                        </span>
                        <span className="leading-none">
                          {item.depth === 'max' ? 'Max' : 'Tiêu chuẩn'}
                        </span>
                        <span className="leading-none">· {formatRelativeDate(item.startedAt)}</span>
                      </div>
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteSession(item.id);
                  }}
                  title="Xóa báo cáo này"
                  aria-label="Xóa báo cáo này"
                  className="absolute top-2 right-2 p-1 rounded-lg text-[#78716C] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div className="flex-1 min-h-0 h-full flex flex-col md:flex-row overflow-hidden bg-[#F7F6F2] dark:bg-[#121211]">
      {/* Desktop Left History Rail */}
      <aside className="hidden md:flex w-64 lg:w-72 shrink-0 flex-col border-r border-[#E5E2D9] dark:border-[#262623] bg-[#F1EFE9]/65 dark:bg-[#161614]">
        {historyListContent}
      </aside>

      {/* Mobile History Slide-over */}
      {showMobileHistory && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] flex"
          onClick={() => setShowMobileHistory(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-[82%] max-w-xs h-full bg-[#F7F6F2] dark:bg-[#161614] border-r border-[#E5E2D9] dark:border-[#262623] shadow-2xl flex flex-col"
          >
            {historyListContent}
          </div>
        </div>
      )}

      {/* Main Content Workspace */}
      <section className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
        {/* Mobile Top Utility Bar */}
        <div className="md:hidden shrink-0 px-4 py-2.5 border-b border-[#E5E2D9] dark:border-[#262623] bg-[#F7F6F2] dark:bg-[#121211] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setShowMobileHistory(true);
            }}
            className="h-8 px-2.5 rounded-lg border border-[#E5E2D9] dark:border-[#2C2B28] bg-[#FFFFFF] dark:bg-[#1A1A18] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <PanelLeft className="w-3.5 h-3.5" />
            <span>Lịch sử ({sessions.length})</span>
          </button>

          {activeSession && (
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                setSelectedSessionId(null);
              }}
              className="h-8 px-2.5 rounded-lg bg-[#1C1917] text-[#F7F6F2] dark:bg-[#F2EFE9] dark:text-[#121211] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Đề tài mới</span>
            </button>
          )}
        </div>

        {/* CASE 1: New Research Composer */}
        {!activeSession && (
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-violet-700 dark:text-violet-300">
                  <Microscope className="w-4 h-4" />
                  <span>Gemini Deep Research Agent</span>
                </div>
                <h2 className="font-editorial text-2xl sm:text-3xl font-medium tracking-tight text-[#1C1917] dark:text-[#F2EFE9]">
                  Nghiên cứu học thuật chuyên sâu
                </h2>
                <p className="text-sm text-[#6B655E] dark:text-[#9B958C]">
                  Tự động lập kế hoạch tra cứu đa nguồn trên web, phân tích đối chiếu và tổng hợp báo cáo có trích dẫn rõ ràng.
                </p>
              </div>

              <form
                onSubmit={handleStartResearch}
                className="rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#1A1A18] p-4 sm:p-6 shadow-[0_2px_10px_rgba(28,25,23,0.04)] space-y-5"
              >
                {/* Topic Textarea */}
                <div className="space-y-2">
                  <label
                    htmlFor="deep-research-topic"
                    className="block text-xs font-semibold text-[#44403C] dark:text-[#D6D3CD]"
                  >
                    Đề tài / câu hỏi nghiên cứu
                  </label>
                  <textarea
                    id="deep-research-topic"
                    rows={4}
                    value={topic}
                    onChange={(e) => {
                      setTopic(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder="Ví dụ: Phân tích so sánh các thuật toán sắp xếp và cấu trúc dữ liệu tìm kiếm tối ưu trong C++, kèm độ phức tạp thời gian, bộ nhớ và ứng dụng thực tế..."
                    className="w-full rounded-xl border border-[#E5E2D9] dark:border-[#2C2B28] bg-[#FAF9F6] dark:bg-[#141413] px-3.5 py-3 text-sm text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9A938A] focus:outline-none focus:ring-2 focus:ring-violet-500/35 focus:border-violet-500/60 resize-y"
                  />

                  {/* 4 Quick Topic Suggestion Chips */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] text-[#78716C] dark:text-[#8E887F] mr-0.5">
                      Gợi ý nhanh:
                    </span>
                    {QUICK_TOPIC_SUGGESTIONS.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          setTopic(item.topic);
                          const matched = subjectOptions.find(
                            (opt) => opt.id.toLowerCase() === item.subjectCode.toLowerCase()
                          );
                          setSubjectName(matched ? matched.id : 'Chung');
                          setFormError(null);
                        }}
                        className="h-7 px-2.5 rounded-lg border border-[#E5E2D9] dark:border-[#2C2B28] bg-[#F7F6F2] dark:bg-[#20201D] text-xs text-[#44403C] dark:text-[#D6D3CD] hover:border-violet-400/70 dark:hover:border-violet-500/60 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3 text-violet-600 dark:text-violet-400 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Subject & Report Format Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="deep-research-subject"
                      className="block text-xs font-semibold text-[#44403C] dark:text-[#D6D3CD]"
                    >
                      Môn học liên quan
                    </label>
                    <select
                      id="deep-research-subject"
                      value={subjectName}
                      onChange={(e) => setSubjectName(e.target.value)}
                      className="w-full h-10 rounded-xl border border-[#E5E2D9] dark:border-[#2C2B28] bg-[#FAF9F6] dark:bg-[#141413] px-3 text-sm text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:ring-2 focus:ring-violet-500/35"
                    >
                      {subjectOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="deep-research-format"
                      className="block text-xs font-semibold text-[#44403C] dark:text-[#D6D3CD]"
                    >
                      Kiểu báo cáo đầu ra
                    </label>
                    <select
                      id="deep-research-format"
                      value={outputFormat}
                      onChange={(e) => setOutputFormat(e.target.value as OutputFormatOption)}
                      className="w-full h-10 rounded-xl border border-[#E5E2D9] dark:border-[#2C2B28] bg-[#FAF9F6] dark:bg-[#141413] px-3 text-sm text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:ring-2 focus:ring-violet-500/35"
                    >
                      {OUTPUT_FORMAT_OPTIONS.map((fmt) => (
                        <option key={fmt} value={fmt}>
                          {fmt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Research Depth Selector */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-[#44403C] dark:text-[#D6D3CD]">
                    Độ sâu nghiên cứu
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        setDepth('standard');
                      }}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        depth === 'standard'
                          ? 'border-violet-500 bg-violet-50/70 dark:bg-violet-950/30'
                          : 'border-[#E5E2D9] dark:border-[#2C2B28] bg-[#FAF9F6] dark:bg-[#141413] hover:border-[#D6D1C6] dark:hover:border-[#3A3934]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          Tiêu chuẩn
                        </span>
                        <span className="text-[11px] font-mono text-[#6B655E] dark:text-[#9B958C]">
                          preview-04-2026
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#6B655E] dark:text-[#9B958C]">
                        Cân bằng giữa tốc độ và chiều sâu, phù hợp ôn tập & tiểu luận môn học.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        setDepth('max');
                      }}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        depth === 'max'
                          ? 'border-violet-500 bg-violet-50/70 dark:bg-violet-950/30'
                          : 'border-[#E5E2D9] dark:border-[#2C2B28] bg-[#FAF9F6] dark:bg-[#141413] hover:border-[#D6D1C6] dark:hover:border-[#3A3934]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          Chuyên sâu Max
                        </span>
                        <span className="text-[11px] font-mono text-violet-700 dark:text-violet-300">
                          max-preview-04-2026
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#6B655E] dark:text-[#9B958C]">
                        Tra cứu nhiều vòng, tổng hợp báo cáo dài cho đồ án & đề tài phức tạp.
                      </p>
                    </button>
                  </div>
                </div>

                {formError && (
                  <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/30 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-[#78716C] dark:text-[#8E887F]">
                    Phiên chạy nền từ vài chục giây đến vài phút tùy độ sâu đề tài.
                  </span>
                  <button
                    type="submit"
                    disabled={isStarting || !topic.trim()}
                    className="h-10 px-5 rounded-xl bg-[#1C1917] text-[#F7F6F2] dark:bg-[#F2EFE9] dark:text-[#121211] text-sm font-medium inline-flex items-center gap-2 hover:opacity-90 disabled:opacity-50 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    {isStarting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Đang khởi chạy...</span>
                      </>
                    ) : (
                      <>
                        <Microscope className="w-4 h-4" />
                        <span>Bắt đầu nghiên cứu sâu</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* CASE 2: Running Session Progress View */}
        {activeSession && isActiveRunning && (
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5">
              <div className="rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#1A1A18] p-5 sm:p-6 space-y-5 shadow-[0_2px_10px_rgba(28,25,23,0.04)]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2 py-0.5 rounded-md bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 font-medium inline-flex items-center gap-1.5">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span>Đang nghiên cứu nền</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#F1EFE9] dark:bg-[#262623] text-[#44403C] dark:text-[#D6D3CD] font-medium">
                        {activeSession.subjectName}
                      </span>
                      <span className="text-[#78716C] dark:text-[#8E887F]">
                        {activeSession.depth === 'max' ? 'Chuyên sâu Max' : 'Tiêu chuẩn'}
                      </span>
                    </div>
                    <h2 className="font-editorial text-xl sm:text-2xl font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                      {activeSession.topic}
                    </h2>
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                      Kiểu báo cáo: {activeSession.outputFormat}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="h-9 px-3 rounded-xl border border-[#E5E2D9] dark:border-[#2C2B28] bg-[#FAF9F6] dark:bg-[#141413] inline-flex items-center gap-1.5 text-sm font-mono tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                      <Clock className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                      <span>{formatElapsedTimer(activeElapsedSeconds)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCancelActive}
                      disabled={isCancelling}
                      className="h-9 px-3.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/50 text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <Square className="w-3 h-3 fill-current" />
                      <span>{isCancelling ? 'Đang dừng...' : 'Dừng nghiên cứu'}</span>
                    </button>
                  </div>
                </div>

                {/* Live Progress Steps Feed */}
                <div className="rounded-xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FAF9F6] dark:bg-[#141413] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#44403C] dark:text-[#D6D3CD]">
                      Tiến trình AI đang tra cứu
                    </span>
                    <span className="text-[11px] text-[#78716C] dark:text-[#8E887F]">
                      Tự động cập nhật mỗi 6 giây
                    </span>
                  </div>

                  {activeSession.progressSteps.length === 0 ? (
                    <div className="flex items-center gap-2.5 py-2 text-xs text-[#6B655E] dark:text-[#9B958C]">
                      <span className="w-2 h-2 rounded-full bg-violet-500 animate-pulse shrink-0" />
                      <span>
                        Đang lập kế hoạch tìm kiếm và xác định các nguồn tài liệu học thuật liên quan...
                      </span>
                    </div>
                  ) : (
                    <ol className="space-y-2">
                      {activeSession.progressSteps.map((step, idx) => {
                        const isLatest = idx === activeSession.progressSteps.length - 1;
                        return (
                          <li
                            key={`${idx}-${step.slice(0, 24)}`}
                            className="flex items-start gap-2.5 text-xs leading-relaxed"
                          >
                            <span
                              className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                                isLatest
                                  ? 'bg-violet-500 animate-pulse'
                                  : 'bg-emerald-500/80 dark:bg-emerald-400/80'
                              }`}
                            />
                            <span
                              className={
                                isLatest
                                  ? 'text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                                  : 'text-[#6B655E] dark:text-[#9B958C]'
                              }
                            >
                              {step}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </div>

                {activeSession.errorMessage && (
                  <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/25 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>Tạm gián đoạn khi kiểm tra tiến độ: {activeSession.errorMessage}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* CASE 3: Completed / Failed / Cancelled Report View */}
        {activeSession && !isActiveRunning && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Sticky Report Action Bar */}
            <div className="shrink-0 px-4 sm:px-6 py-3 border-b border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF]/90 dark:bg-[#161614]/90 backdrop-blur-sm flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                  {renderStatusIcon(activeSession.status)}
                  <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    {activeSession.status === 'completed'
                      ? 'Hoàn tất'
                      : activeSession.status === 'cancelled' || activeSession.status === 'canceled'
                        ? 'Đã dừng'
                        : 'Chưa hoàn tất'}
                  </span>
                  <span>·</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#F1EFE9] dark:bg-[#262623] text-[#44403C] dark:text-[#D6D3CD] font-medium leading-none">
                    {activeSession.subjectName}
                  </span>
                  <span>· {activeSession.outputFormat}</span>
                  {typeof activeSession.durationSec === 'number' && (
                    <span>· {formatElapsedTimer(activeSession.durationSec)}</span>
                  )}
                </div>
                <h2 className="mt-1 font-editorial text-lg sm:text-xl font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                  {activeSession.topic}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {activeSession.reportMarkdown && (
                  <>
                    {onSaveStudyPackFromReport && (
                      <button
                        type="button"
                        disabled={generatingPackId === activeSession.id}
                        onClick={() => void handleGenerateStudyPack(activeSession)}
                        className="h-8 px-3 rounded-lg bg-violet-700 hover:bg-violet-800 dark:bg-violet-500 dark:hover:bg-violet-400 text-white dark:text-[#121211] text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-60 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                        title="Dùng Gemini 4 Neon trích xuất Thẻ nhớ SM-2 và Quiz trắc nghiệm từ báo cáo"
                      >
                        {generatingPackId === activeSession.id ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Gemini 4 Neon đang tạo...</span>
                          </>
                        ) : activeSession.generatedStudyPack ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Tạo lại Thẻ SM-2 &amp; Quiz</span>
                          </>
                        ) : (
                          <>
                            <Zap className="w-3.5 h-3.5" />
                            <span>Tạo Thẻ nhớ SM-2 &amp; Quiz từ báo cáo</span>
                          </>
                        )}
                      </button>
                    )}

                    {activeSession.generatedStudyPack?.deckId && onJumpToDeck && (
                      <button
                        type="button"
                        onClick={() => onJumpToDeck(activeSession.generatedStudyPack!.deckId!)}
                        className="h-8 px-3 rounded-lg border border-emerald-300/80 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/35 text-xs font-medium text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/55 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Mở {activeSession.generatedStudyPack.cardsCount} thẻ SM-2</span>
                      </button>
                    )}

                    {activeSession.generatedStudyPack?.quizId && onJumpToQuiz && (
                      <button
                        type="button"
                        onClick={() => onJumpToQuiz(activeSession.generatedStudyPack!.quizId!)}
                        className="h-8 px-3 rounded-lg border border-amber-300/80 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/35 text-xs font-medium text-amber-900 dark:text-amber-300 hover:bg-amber-100/80 dark:hover:bg-amber-950/55 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>Làm Quiz ({activeSession.generatedStudyPack.quizCount} câu)</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleSaveReportToNote(activeSession)}
                      className="h-8 px-3 rounded-lg bg-[#1C1917] text-[#F7F6F2] dark:bg-[#F2EFE9] dark:text-[#121211] text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                    >
                      {activeSession.savedNoteId ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" />
                          <span>Đã lưu Sổ tay</span>
                        </>
                      ) : (
                        <>
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Lưu sang Sổ tay</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyMarkdown(activeSession)}
                      className="h-8 px-3 rounded-lg border border-[#E5E2D9] dark:border-[#2C2B28] bg-[#FFFFFF] dark:bg-[#1A1A18] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F1EFE9] dark:hover:bg-[#232320] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {copiedId === activeSession.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>Đã sao chép</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Sao chép</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadMarkdown(activeSession)}
                      className="h-8 px-3 rounded-lg border border-[#E5E2D9] dark:border-[#2C2B28] bg-[#FFFFFF] dark:bg-[#1A1A18] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F1EFE9] dark:hover:bg-[#232320] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Tải file .md</span>
                    </button>
                  </>
                )}

                {(!activeSession.reportMarkdown || activeSession.status !== 'completed') && (
                  <button
                    type="button"
                    onClick={() => handleRetryFromSession(activeSession)}
                    className="h-8 px-3 rounded-lg border border-[#E5E2D9] dark:border-[#2C2B28] bg-[#FFFFFF] dark:bg-[#1A1A18] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F1EFE9] dark:hover:bg-[#232320] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Nghiên cứu lại</span>
                  </button>
                )}
              </div>
            </div>

            {packError && (
              <div className="shrink-0 mx-4 sm:mx-6 mt-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/30 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{packError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPackError(null)}
                  className="text-rose-700 dark:text-rose-300 hover:underline text-[11px] shrink-0 cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            )}

            {/* Report Body */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
              <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 space-y-5">
                {activeSession.progressSteps.length > 0 && (
                  <div className="rounded-xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF]/80 dark:bg-[#1A1A18]/80 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setShowStepsLog((v) => !v)}
                      className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-medium text-[#5E5851] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <FileText className="w-3.5 h-3.5" />
                        <span>Nhật ký các bước tra cứu ({activeSession.progressSteps.length})</span>
                      </span>
                      {showStepsLog ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                    {showStepsLog && (
                      <ol className="px-4 pb-3.5 pt-1 border-t border-[#E5E2D9] dark:border-[#262623] space-y-1.5 text-xs text-[#6B655E] dark:text-[#9B958C]">
                        {activeSession.progressSteps.map((step, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="font-mono text-[10px] opacity-70 mt-0.5">
                              {idx + 1}.
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                )}

                {activeSession.reportMarkdown ? (
                  <article className="rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#1A1A18] px-5 sm:px-8 py-6 sm:py-8 shadow-[0_2px_10px_rgba(28,25,23,0.03)]">
                    <MarkdownRenderer content={activeSession.reportMarkdown} />
                  </article>
                ) : (
                  <div className="rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#1A1A18] p-6 text-center space-y-3">
                    <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#F1EFE9] dark:bg-[#262623] text-[#6B655E] dark:text-[#9B958C]">
                      {activeSession.status === 'failed' ? (
                        <AlertCircle className="w-5 h-5 text-rose-500" />
                      ) : (
                        <XCircle className="w-5 h-5" />
                      )}
                    </div>
                    <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                      {activeSession.status === 'cancelled' || activeSession.status === 'canceled'
                        ? 'Phiên nghiên cứu này đã được dừng trước khi hoàn tất.'
                        : 'Phiên nghiên cứu không trả về nội dung báo cáo.'}
                    </p>
                    {activeSession.errorMessage && (
                      <p className="text-xs text-rose-600 dark:text-rose-400 max-w-lg mx-auto">
                        {activeSession.errorMessage}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

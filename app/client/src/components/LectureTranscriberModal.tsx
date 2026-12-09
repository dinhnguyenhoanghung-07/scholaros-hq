import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Check,
  ClipboardPaste,
  Layers,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import {
  DOMAIN_MAP,
  DOMAINS,
  DomainId,
  FlashcardDeck,
  GeminiModelId,
  Note,
  getGeminiModelShortLabel,
} from '../types';
import { LectureSummaryAndCardsResult, summarizeLectureAI } from '../services/aiClient';
import { MarkdownRenderer } from './MarkdownRenderer';
import { createId } from '../utils/helpers';
import { addDaysToDateStr, getTodayDateStr } from '../utils/sm2';
import { playSoftTap, playSuccessChime } from '../utils/audio';

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
}

interface BrowserSpeechRecognitionErrorEvent {
  error?: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface LectureSavePayload {
  note: Note;
  saveCards: boolean;
  deckIdOrNew: string;
  deckTitle: string;
  cards: Array<{ front: string; back: string; example: string }>;
}

interface LectureTranscriberModalProps {
  open: boolean;
  onClose: () => void;
  decks: FlashcardDeck[];
  aiModel: GeminiModelId;
  userName: string;
  companionName: string;
  defaultDomain?: DomainId;
  onSaveNoteAndCards: (payload: LectureSavePayload) => void;
}

export const LectureTranscriberModal: React.FC<LectureTranscriberModalProps> = ({
  open,
  onClose,
  decks,
  aiModel,
  userName,
  companionName,
  defaultDomain = 'it',
  onSaveNoteAndCards,
}) => {
  const anh = userName || 'Anh';
  const em = companionName || 'Em';

  const speechSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);

  const [lang, setLang] = useState<'vi-VN' | 'en-US'>('vi-VN');
  const [domain, setDomain] = useState<DomainId>(defaultDomain);
  const [lectureTitle, setLectureTitle] = useState('');
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  const [summarizing, setSummarizing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [result, setResult] = useState<
    (LectureSummaryAndCardsResult & { usedModel?: string; fallbackNotice?: string }) | null
  >(null);
  const [editedNoteTitle, setEditedNoteTitle] = useState('');
  const [selectedCards, setSelectedCards] = useState<boolean[]>([]);
  const [targetDeckId, setTargetDeckId] = useState<string>('new');
  const [newDeckTitle, setNewDeckTitle] = useState('');

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const recordingRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);

  const stopRecording = (silent = false) => {
    recordingRef.current = false;
    setIsRecording(false);
    setInterimText('');
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore browser stop errors when already stopped
      }
      recognitionRef.current = null;
    }
    if (!silent) {
      playSoftTap();
    }
  };

  // Stop recording if modal closes or component unmounts
  useEffect(() => {
    if (!open && recordingRef.current) {
      stopRecording(true);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      stopRecording(true);
    };
  }, []);

  // Elapsed recording timer
  useEffect(() => {
    if (!isRecording) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRecording]);

  // ESC to close
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !summarizing) {
        stopRecording(true);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, summarizing, onClose]);

  const startSpeechSession = (targetLang: 'vi-VN' | 'en-US') => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSpeechNotice(
        'Trình duyệt hiện tại chưa hỗ trợ Web Speech API. Anh vẫn có thể dán trực tiếp lời bài giảng vào ô bên dưới để em tóm tắt nhé.'
      );
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = targetLang;
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setSpeechNotice(null);
        setIsRecording(true);
      };

      recognition.onresult = (event: BrowserSpeechRecognitionEvent) => {
        let finalChunk = '';
        let interimChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const item = event.results[i];
          const text = item?.[0]?.transcript || '';
          if (!text) continue;
          if (item.isFinal) {
            finalChunk += `${text.trim()} `;
          } else {
            interimChunk += text;
          }
        }
        if (finalChunk.trim()) {
          setTranscript((prev) => {
            const base = prev.trim();
            return base ? `${base}\n${finalChunk.trim()}` : finalChunk.trim();
          });
        }
        setInterimText(interimChunk.trim());
      };

      recognition.onerror = (event: BrowserSpeechRecognitionErrorEvent) => {
        const code = event?.error || '';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setSpeechNotice(
            'Chưa có quyền truy cập micro. Anh hãy cấp quyền micro trên trình duyệt hoặc dán văn bản lời giảng vào ô bên dưới.'
          );
          stopRecording(true);
        } else if (code === 'audio-capture') {
          setSpeechNotice('Không tìm thấy micro khả dụng. Anh có thể dán văn bản lời giảng trực tiếp.');
          stopRecording(true);
        } else if (code !== 'no-speech' && code !== 'aborted') {
          setSpeechNotice(`Nhận diện giọng nói tạm dừng (${code}). Anh có thể bấm ghi lại hoặc dán văn bản.`);
        }
      };

      recognition.onend = () => {
        setInterimText('');
        if (recordingRef.current) {
          // Chrome automatically ends continuous sessions after silence; resume gently
          restartTimerRef.current = window.setTimeout(() => {
            if (recordingRef.current) {
              startSpeechSession(targetLang);
            }
          }, 250);
        } else {
          setIsRecording(false);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setSpeechNotice('Không thể khởi động micro lúc này. Anh có thể dán văn bản lời giảng vào ô bên dưới.');
      stopRecording(true);
    }
  };

  const handleToggleRecording = () => {
    setErrorMsg(null);
    if (isRecording) {
      stopRecording();
      return;
    }
    playSoftTap();
    recordingRef.current = true;
    startSpeechSession(lang);
  };

  const handleChangeLang = (nextLang: 'vi-VN' | 'en-US') => {
    if (nextLang === lang) return;
    playSoftTap();
    setLang(nextLang);
    if (isRecording) {
      stopRecording(true);
      recordingRef.current = true;
      window.setTimeout(() => {
        if (recordingRef.current) {
          startSpeechSession(nextLang);
        }
      }, 150);
    }
  };

  const handlePasteFromClipboard = async () => {
    playSoftTap();
    setErrorMsg(null);
    try {
      if (!navigator.clipboard?.readText) {
        setSpeechNotice('Anh hãy nhấn Ctrl+V (hoặc Cmd+V) trực tiếp vào khung văn bản nhé.');
        return;
      }
      const clipText = await navigator.clipboard.readText();
      if (!clipText.trim()) {
        setSpeechNotice('Clipboard hiện đang trống.');
        return;
      }
      setTranscript((prev) => (prev.trim() ? `${prev.trim()}\n\n${clipText.trim()}` : clipText.trim()));
      setSpeechNotice(null);
    } catch {
      setSpeechNotice('Trình duyệt hạn chế đọc clipboard tự động — anh hãy nhấn Ctrl+V / Cmd+V vào ô bên dưới nhé.');
    }
  };

  const handleClear = () => {
    playSoftTap();
    stopRecording(true);
    setTranscript('');
    setInterimText('');
    setElapsedSeconds(0);
    setErrorMsg(null);
    setSpeechNotice(null);
    setResult(null);
  };

  const wordCount = useMemo(() => {
    const combined = `${transcript} ${interimText}`.trim();
    if (!combined) return 0;
    return combined.split(/\s+/).filter(Boolean).length;
  }, [transcript, interimText]);

  const handleSummarize = async () => {
    if (isRecording) {
      stopRecording(true);
    }
    const finalText = `${transcript} ${interimText}`.trim();
    if (finalText.length < 15) {
      setErrorMsg('Anh hãy ghi âm hoặc dán ít nhất một đoạn lời giảng ngắn (~15 ký tự trở lên) trước khi tóm tắt nhé.');
      return;
    }

    playSoftTap();
    setSummarizing(true);
    setErrorMsg(null);

    try {
      const res = await summarizeLectureAI({
        transcript: finalText,
        lectureTitle: lectureTitle.trim() || undefined,
        domain: DOMAIN_MAP[domain].label,
        language: lang,
        userName: anh,
        companionName: em,
        model: aiModel,
      });

      setResult({
        title: res.title,
        tags: res.tags || [],
        markdown: res.markdown,
        suggestedDeckTitle: res.suggestedDeckTitle,
        cards: res.cards || [],
        usedModel: res.usedModel,
        fallbackNotice: res.fallbackNotice,
      });
      setEditedNoteTitle(res.title || lectureTitle.trim() || 'Ghi chú bài giảng');
      setSelectedCards((res.cards || []).map(() => true));
      setTargetDeckId('new');
      setNewDeckTitle(res.suggestedDeckTitle || `Flashcards: ${res.title || 'Bài giảng'}`);
      playSuccessChime();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Không thể tóm tắt bài giảng lúc này. Anh thử lại sau vài giây nhé.'
      );
    } finally {
      setSummarizing(false);
    }
  };

  const handleSave = (includeCards: boolean) => {
    if (!result) return;
    playSuccessChime();

    const now = new Date().toISOString();
    const todayStr = getTodayDateStr();
    const chosenCards = includeCards
      ? result.cards.filter((_, idx) => selectedCards[idx])
      : [];

    const newNote: Note = {
      id: createId('note'),
      title: editedNoteTitle.trim() || result.title || 'Ghi chú bài giảng',
      domain,
      tags: Array.from(new Set(['bai-giang', ...result.tags.map((t) => t.replace(/^#/, '').trim()).filter(Boolean)])).slice(0, 6),
      content: result.markdown,
      pinned: false,
      nextReviewDate: addDaysToDateStr(todayStr, 2),
      reviewIntervalDays: 2,
      createdAt: now,
      updatedAt: now,
    };

    onSaveNoteAndCards({
      note: newNote,
      saveCards: includeCards && chosenCards.length > 0,
      deckIdOrNew: targetDeckId,
      deckTitle: newDeckTitle.trim() || result.suggestedDeckTitle || newNote.title,
      cards: chosenCards,
    });

    // Reset modal state cleanly after save
    setResult(null);
    setTranscript('');
    setInterimText('');
    setLectureTitle('');
    setElapsedSeconds(0);
    setErrorMsg(null);
    setSpeechNotice(null);
    onClose();
  };

  if (!open) return null;

  const selectedCardCount = selectedCards.filter(Boolean).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Chép lời bài giảng"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#181715] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#1C1917] dark:bg-[#F2EFE9] text-[#FAF9F6] dark:text-[#141312] flex items-center justify-center shrink-0">
              <Mic className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-serif text-base sm:text-lg font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                Chép lời bài giảng 🎙️
              </h2>
              <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] truncate">
                Ghi âm liên tục (Việt / Anh) hoặc dán transcript — {em.toLowerCase()} biến thành Ghi chú chuẩn KaTeX &amp; Flashcards SM-2
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={summarizing}
            onClick={() => {
              stopRecording(true);
              onClose();
            }}
            className="p-1.5 rounded-lg text-[#6B655E] dark:text-[#9B958C] hover:bg-[#EAE6DE] dark:hover:bg-[#262422] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] transition-colors cursor-pointer disabled:opacity-40"
            aria-label="Đóng cửa sổ chép lời bài giảng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        {!result ? (
          <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
            {/* Recording Controls Row */}
            <div className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleToggleRecording}
                  disabled={!speechSupported || summarizing}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    isRecording
                      ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
                      : 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] hover:opacity-90'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>Dừng ghi âm</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5" />
                      <span>Bắt đầu chép lời</span>
                    </>
                  )}
                </button>

                {/* Language Switch */}
                <div className="inline-flex p-0.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#141312]">
                  {(
                    [
                      { id: 'vi-VN', label: 'Tiếng Việt' },
                      { id: 'en-US', label: 'English' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleChangeLang(item.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] transition-colors cursor-pointer ${
                        lang === item.id
                          ? 'bg-[#FFFFFF] dark:bg-[#262422] text-[#1C1917] dark:text-[#F2EFE9] font-semibold'
                          : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {/* Live Recording Timer */}
                <div
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-mono tabular-nums ${
                    isRecording
                      ? 'border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2A1414] text-[#B91C1C] dark:text-[#FCA5A5]'
                      : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#6B655E] dark:text-[#9B958C]'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isRecording ? 'bg-[#DC2626] animate-pulse' : 'bg-[#A8A29E]'
                    }`}
                  />
                  <span>{formatDuration(elapsedSeconds)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePasteFromClipboard}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] transition-colors cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span>Dán văn bản</span>
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={!transcript && !interimText}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-[11px] text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] disabled:opacity-40 transition-colors cursor-pointer"
                  title="Xóa lời bài giảng hiện tại"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Xóa</span>
                </button>
              </div>
            </div>

            {!speechSupported && (
              <div className="p-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#1C1B19] flex items-start gap-2.5 text-xs text-[#6B655E] dark:text-[#9B958C]">
                <MicOff className="w-4 h-4 shrink-0 mt-0.5 text-[#A16207] dark:text-[#FBBF24]" />
                <span>
                  Trình duyệt này chưa hỗ trợ ghi âm Web Speech API (Chrome / Edge hỗ trợ tốt nhất). Anh vẫn có thể{' '}
                  <strong className="text-[#1C1917] dark:text-[#F2EFE9]">dán transcript bài giảng</strong> vào khung dưới và để {em.toLowerCase()} tóm tắt ngay nhé.
                </span>
              </div>
            )}

            {speechNotice && (
              <div className="p-3 rounded-xl border border-[#FDE68A] dark:border-[#78350F] bg-[#FFFBEB] dark:bg-[#291F0F] flex items-start gap-2 text-xs text-[#92400E] dark:text-[#FDE68A]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{speechNotice}</span>
              </div>
            )}

            {/* Metadata Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C] mb-1">
                  Tên bài giảng / Chủ đề (không bắt buộc)
                </label>
                <input
                  type="text"
                  value={lectureTitle}
                  onChange={(e) => setLectureTitle(e.target.value)}
                  placeholder="Ví dụ: Chương 3 - Tích phân bội & Ma trận nghịch đảo"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9B958C] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C] mb-1">
                  Lĩnh vực lưu Sổ tay
                </label>
                <select
                  value={domain}
                  onChange={(e) => setDomain(e.target.value as DomainId)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                >
                  {DOMAINS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Transcript Textarea + Live Interim Banner */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                <span>Nội dung lời bài giảng (chỉnh sửa trực tiếp hoặc dán transcript)</span>
                <span className="font-mono tabular-nums">{wordCount} từ</span>
              </div>

              <textarea
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                rows={10}
                placeholder={
                  isRecording
                    ? 'Đang lắng nghe bài giảng... lời nói sẽ tự động hiện ra tại đây.'
                    : 'Bấm "Bắt đầu chép lời" để thu âm trực tiếp từ bài giảng, hoặc dán (Ctrl+V) toàn bộ transcript từ YouTube / Zoom / ghi chú lớp học vào đây...'
                }
                className="w-full px-3.5 py-3 text-sm leading-relaxed rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9B958C] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9] resize-y"
              />

              {interimText && (
                <div className="px-3 py-2 rounded-lg border border-dashed border-[#D8D3C8] dark:border-[#3A3834] bg-[#F5F3EE] dark:bg-[#1A1917] text-xs text-[#6B655E] dark:text-[#B5AFA6] italic">
                  Đang nghe: &ldquo;{interimText}&rdquo;
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl border border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2A1414] flex items-start gap-2 text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>
        ) : (
          /* Result Preview Step */
          <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  setResult(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Quay lại chỉnh lời giảng</span>
              </button>

              {result.usedModel && (
                <span className="text-[11px] font-mono text-[#6B655E] dark:text-[#9B958C]">
                  Đã tổng hợp bằng {getGeminiModelShortLabel(result.usedModel as GeminiModelId)}
                </span>
              )}
            </div>

            {result.fallbackNotice && (
              <div className="px-3 py-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#1C1B19] text-xs text-[#6B655E] dark:text-[#9B958C]">
                {result.fallbackNotice}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Structured Note Preview */}
              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  <BookOpen className="w-4 h-4" />
                  <span>Ghi chú bài giảng (chuẩn Markdown &amp; KaTeX)</span>
                </div>

                <input
                  type="text"
                  value={editedNoteTitle}
                  onChange={(e) => setEditedNoteTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-serif font-semibold rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                />

                {result.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {result.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-[#EAE6DE] dark:bg-[#262422] text-[#44403C] dark:text-[#D6D3CD]"
                      >
                        #{tag.replace(/^#/, '')}
                      </span>
                    ))}
                  </div>
                )}

                <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] max-h-[340px] overflow-y-auto">
                  <MarkdownRenderer content={result.markdown} compact />
                </div>
              </div>

              {/* Right: Extracted Flashcards */}
              <div className="lg:col-span-5 space-y-3 flex flex-col">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    <Layers className="w-4 h-4" />
                    <span>Flashcards SM-2 ({selectedCardCount}/{result.cards.length})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const allSelected = selectedCards.every(Boolean);
                      setSelectedCards(result.cards.map(() => !allSelected));
                    }}
                    className="text-[11px] text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] underline cursor-pointer"
                  >
                    {selectedCards.every(Boolean) ? 'Bỏ chọn hết' : 'Chọn tất cả'}
                  </button>
                </div>

                <div className="space-y-2">
                  <select
                    value={targetDeckId}
                    onChange={(e) => setTargetDeckId(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                  >
                    <option value="new">+ Tạo bộ thẻ mới</option>
                    {decks.map((d) => (
                      <option key={d.id} value={d.id}>
                        Thêm vào: {d.title}
                      </option>
                    ))}
                  </select>

                  {targetDeckId === 'new' && (
                    <input
                      type="text"
                      value={newDeckTitle}
                      onChange={(e) => setNewDeckTitle(e.target.value)}
                      placeholder="Tên bộ thẻ mới..."
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                    />
                  )}
                </div>

                <div className="flex-1 max-h-[300px] overflow-y-auto divide-y divide-[#E6E2DA] dark:divide-[#2D2B28] rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                  {result.cards.map((card, idx) => (
                    <div key={idx} className="p-3 flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCards((prev) => prev.map((v, i) => (i === idx ? !v : v)));
                        }}
                        className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                          selectedCards[idx]
                            ? 'bg-[#1C1917] border-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:border-[#F2EFE9] dark:text-[#141312]'
                            : 'border-[#A8A29E]'
                        }`}
                      >
                        {selectedCards[idx] && <Check className="w-3 h-3 stroke-[2.5]" />}
                      </button>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                          {card.front}
                        </p>
                        <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E] leading-snug">
                          {card.back}
                        </p>
                        {card.example && (
                          <p className="text-[11px] italic text-[#78716C] dark:text-[#8A847C]">
                            VD: {card.example}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#181715] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
            Model đang dùng: <strong className="text-[#1C1917] dark:text-[#F2EFE9]">{getGeminiModelShortLabel(aiModel)}</strong>
          </span>

          {!result ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={summarizing}
                onClick={() => {
                  stopRecording(true);
                  onClose();
                }}
                className="px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EAE6DE] dark:hover:bg-[#262422] transition-colors cursor-pointer disabled:opacity-40"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={summarizing || wordCount < 3}
                onClick={() => void handleSummarize()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {summarizing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{em} đang tóm tắt &amp; tạo Flashcards...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{em} tóm tắt thành Ghi chú &amp; Flashcards ✨</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleSave(false)}
                className="px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EAE6DE] dark:hover:bg-[#262422] transition-colors cursor-pointer"
              >
                Chỉ lưu Ghi chú
              </button>
              <button
                type="button"
                onClick={() => handleSave(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  Lưu Ghi chú{selectedCardCount > 0 ? ` & ${selectedCardCount} Flashcards` : ''} ✨
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

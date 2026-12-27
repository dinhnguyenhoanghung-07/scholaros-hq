import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  Check,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import type { ActiveTab, DomainId, Note } from '../types';
import {
  STUDY_METHODS,
  StudyMethodCategory,
  StudyMethodDef,
  StudyMethodId,
  StudyMethodTimerPreset,
  generateInterleavingPlan,
} from '../data/studyMethodsData';
import { createId } from '../utils/helpers';
import { playSoftTap, playSuccessChime } from '../utils/audio';

interface StudyMethodsPanelProps {
  activeFocusMinutes: number;
  isFlowMode: boolean;
  initialMethodId?: StudyMethodId | null;
  onApplyTimerPreset: (preset: StudyMethodTimerPreset, methodName: string) => void;
  onSaveNote?: (note: Note, openAfter?: boolean) => void;
  onQuickAskTutor?: (prompt: string) => void;
  onNavigate?: (tab: ActiveTab) => void;
  onClose?: () => void;
}

const DRAFT_KEY = 'scholaros_study_methods_drafts_v1';

interface MethodDrafts {
  feynmanTopic: string;
  feynmanExplain: string;
  feynmanGap: string;
  blurtingTopic: string;
  blurtingText: string;
  cornellTitle: string;
  cornellCues: string;
  cornellNotes: string;
  cornellSummary: string;
  sq3rTitle: string;
  sq3rNotes: Record<string, string>;
}

const EMPTY_DRAFTS: MethodDrafts = {
  feynmanTopic: '',
  feynmanExplain: '',
  feynmanGap: '',
  blurtingTopic: '',
  blurtingText: '',
  cornellTitle: '',
  cornellCues: '',
  cornellNotes: '',
  cornellSummary: '',
  sq3rTitle: '',
  sq3rNotes: {},
};

function loadDrafts(): MethodDrafts {
  if (typeof window === 'undefined') return EMPTY_DRAFTS;
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return EMPTY_DRAFTS;
    return { ...EMPTY_DRAFTS, ...JSON.parse(raw) };
  } catch {
    return EMPTY_DRAFTS;
  }
}

function saveDrafts(drafts: MethodDrafts): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts));
  } catch {
    // Ignore storage quota safely
  }
}

const CATEGORY_TABS: Array<{ id: 'all' | StudyMethodCategory; label: string }> = [
  { id: 'all', label: 'Tất cả (12)' },
  { id: 'rhythm', label: 'Nhịp thời gian (5)' },
  { id: 'active_tool', label: 'Công cụ tương tác (4)' },
  { id: 'strategy', label: 'Chiến lược ôn thi (3)' },
];

const SQ3R_STEPS = [
  { key: 'survey', label: 'S · Survey (Lướt)', placeholder: 'Tiêu đề chính, biểu đồ, công thức nổi bật...' },
  { key: 'question', label: 'Q · Question (Đặt câu hỏi)', placeholder: 'Mình cần trả lời được 2–3 câu hỏi nào sau khi đọc?' },
  { key: 'read', label: 'R · Read (Đọc chủ động)', placeholder: 'Ghi ý trả lời trực tiếp cho câu hỏi trên...' },
  { key: 'recite', label: 'R · Recite (Tự kể lại)', placeholder: 'Gấp sách và tóm bằng lời của mình...' },
  { key: 'review', label: 'R · Review (Chốt ôn)', placeholder: '1 điểm quan trọng nhất + 1 bẫy cần tránh...' },
];

export const StudyMethodsPanel: React.FC<StudyMethodsPanelProps> = ({
  activeFocusMinutes,
  isFlowMode,
  initialMethodId = null,
  onApplyTimerPreset,
  onSaveNote,
  onQuickAskTutor,
  onNavigate,
  onClose,
}) => {
  const [catFilter, setCatFilter] = useState<'all' | StudyMethodCategory>('all');
  const [selectedId, setSelectedId] = useState<StudyMethodId>(
    initialMethodId || 'feynman'
  );
  const [drafts, setDrafts] = useState<MethodDrafts>(() => loadDrafts());
  const [savedToast, setSavedToast] = useState<string | null>(null);

  // Blurting standalone micro-timer
  const [blurtMins, setBlurtMins] = useState<number>(3);
  const [blurtSecLeft, setBlurtSecLeft] = useState<number>(180);
  const [blurtRunning, setBlurtRunning] = useState<boolean>(false);

  // Interleaving random mixer
  const [mixSeed, setMixSeed] = useState<number>(() => Date.now() % 10000);
  const mixPlan = useMemo(() => generateInterleavingPlan(mixSeed), [mixSeed]);

  useEffect(() => {
    if (initialMethodId) setSelectedId(initialMethodId);
  }, [initialMethodId]);

  useEffect(() => {
    saveDrafts(drafts);
  }, [drafts]);

  useEffect(() => {
    if (!blurtRunning) return;
    const t = window.setInterval(() => {
      setBlurtSecLeft((prev) => {
        if (prev <= 1) {
          setBlurtRunning(false);
          playSuccessChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [blurtRunning]);

  const visibleMethods = useMemo(
    () =>
      catFilter === 'all'
        ? STUDY_METHODS
        : STUDY_METHODS.filter((m) => m.category === catFilter),
    [catFilter]
  );

  const activeMethod: StudyMethodDef = useMemo(
    () => STUDY_METHODS.find((m) => m.id === selectedId) || STUDY_METHODS[0],
    [selectedId]
  );

  const flashSaved = (msg: string) => {
    setSavedToast(msg);
    playSuccessChime();
    window.setTimeout(() => setSavedToast(null), 2600);
  };

  const saveMarkdownNote = (title: string, content: string, domain: DomainId, tag: string) => {
    if (!onSaveNote) return;
    const nowIso = new Date().toISOString();
    onSaveNote(
      {
        id: createId('note'),
        title: title.trim() || 'Ghi chép phương pháp học',
        content,
        domain,
        tags: ['phuong-phap-hoc', tag],
        pinned: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      false
    );
    flashSaved('Đã lưu vào Sổ tay Tri thức ✨');
  };

  const blurtClock = `${String(Math.floor(blurtSecLeft / 60)).padStart(2, '0')}:${String(
    blurtSecLeft % 60
  ).padStart(2, '0')}`;

  return (
    <section
      aria-label="Kho 12 phương pháp học tập"
      className="rounded-2xl border border-[#E2DDD4] dark:border-[#2E2C28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 sm:p-6 space-y-4 shadow-[0_2px_12px_rgba(28,25,23,0.04)]"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <h2 className="text-base sm:text-lg font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
            Kho 12 Phương pháp Học tập Khoa học
          </h2>
          <p className="text-xs text-stone-600 dark:text-stone-300">
            Chọn nhịp thời gian áp dụng thẳng vào đồng hồ Focus, hoặc dùng ngay 4 công cụ tương tác Feynman · Blurting · Cornell · SQ3R.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {savedToast && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EDF5EF] dark:bg-[#193227] border border-[#CBE0D1] dark:border-[#284E3C] text-[11px] font-medium text-[#2F6B48] dark:text-[#86C9A3]">
              <Check className="w-3 h-3" /> {savedToast}
            </span>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bảng phương pháp học"
              className="p-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-stone-600 dark:text-stone-300 hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5">
        {CATEGORY_TABS.map((t) => {
          const active = catFilter === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                playSoftTap();
                setCatFilter(t.id);
              }}
              aria-pressed={active}
              className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                  : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#171614] text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 2-Column Layout: Method Cards List | Active Method Detail & Interactive Tool */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2 max-h-[520px] overflow-y-auto pr-0.5">
          {visibleMethods.map((m) => {
            const selected = m.id === activeMethod.id;
            const isTimerActive =
              m.timerPreset &&
              (m.timerPreset.mode === 'flow'
                ? isFlowMode
                : !isFlowMode && activeFocusMinutes === m.timerPreset.focusMinutes);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  playSoftTap();
                  setSelectedId(m.id);
                }}
                aria-pressed={selected}
                className={`text-left p-3 rounded-xl border transition-all cursor-pointer space-y-1 ${
                  selected
                    ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#FAF9F6] dark:bg-[#24221F] shadow-xs'
                    : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#181715] hover:bg-[#FAF9F6] dark:hover:bg-[#201E1B]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                    <span className="mr-1.5" aria-hidden="true">{m.emoji}</span>
                    {m.name}
                  </span>
                  {isTimerActive && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-[10px] font-semibold text-emerald-800 dark:text-emerald-300 shrink-0">
                      Đang dùng
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-stone-600 dark:text-stone-300 line-clamp-2 leading-relaxed">
                  {m.tagline}
                </p>
              </button>
            );
          })}
        </div>

        {/* Right: Active Detail & Live Mini-Tool */}
        <div className="lg:col-span-7 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#161514] p-4 sm:p-5 space-y-4 min-w-0">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                <span className="mr-1.5" aria-hidden="true">{activeMethod.emoji}</span>
                {activeMethod.name}
              </h3>

              {activeMethod.timerPreset && (
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    onApplyTimerPreset(activeMethod.timerPreset!, activeMethod.name);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Áp dụng vào đồng hồ</span>
                </button>
              )}

              {activeMethod.targetTab && onNavigate && (
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    onNavigate(activeMethod.targetTab!);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 whitespace-nowrap cursor-pointer"
                >
                  <span>{activeMethod.targetLabel || 'Mở ngay'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
              {activeMethod.tagline}
            </p>
            <p className="text-[11.5px] text-amber-800 dark:text-amber-300">
              <strong>Hợp nhất cho:</strong> {activeMethod.bestFor}
            </p>
          </div>

          {/* Step-by-step protocol */}
          <ol className="space-y-1.5 text-xs text-[#1C1917] dark:text-[#F2EFE9] list-decimal pl-5">
            {activeMethod.steps.map((s, idx) => (
              <li key={idx} className="leading-relaxed">
                {s}
              </li>
            ))}
          </ol>

          {/* === LIVE INTERACTIVE TOOL: FEYNMAN === */}
          {activeMethod.interactiveTool === 'feynman' && (
            <div className="pt-3 border-t border-[#E6E2DA] dark:border-[#2D2B28] space-y-2.5 text-xs">
              <p className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                Thực hành Feynman nhanh (tự lưu nháp)
              </p>
              <input
                type="text"
                value={drafts.feynmanTopic}
                onChange={(e) => setDrafts((d) => ({ ...d, feynmanTopic: e.target.value }))}
                placeholder="Chủ đề (vd: Tham chiếu & trong C++, Tích phân tọa độ cực...)"
                className="w-full px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
              />
              <textarea
                rows={3}
                value={drafts.feynmanExplain}
                onChange={(e) => setDrafts((d) => ({ ...d, feynmanExplain: e.target.value }))}
                placeholder="Tự giải thích lại bằng ngôn ngữ đời thường dễ hiểu nhất..."
                className="w-full px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
              />
              <textarea
                rows={2}
                value={drafts.feynmanGap}
                onChange={(e) => setDrafts((d) => ({ ...d, feynmanGap: e.target.value }))}
                placeholder="Đoạn nào mình còn bị vấp hoặc chưa chắc?"
                className="w-full px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
              />
              <div className="flex flex-wrap gap-2">
                {onSaveNote && (
                  <button
                    type="button"
                    disabled={!drafts.feynmanExplain.trim()}
                    onClick={() =>
                      saveMarkdownNote(
                        `[Feynman] ${drafts.feynmanTopic || 'Giải thích chủ đề'}`,
                        `## Giải thích bằng lời đơn giản\n${drafts.feynmanExplain}\n\n## Lỗ hổng / Chỗ cần xem lại\n${drafts.feynmanGap || '(Chưa ghi)'}`,
                        'reading',
                        'feynman'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#22201E] text-[#1C1917] dark:text-[#F2EFE9] font-medium disabled:opacity-45 cursor-pointer"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" /> Lưu Sổ tay
                  </button>
                )}
                {onQuickAskTutor && (
                  <button
                    type="button"
                    disabled={!drafts.feynmanExplain.trim()}
                    onClick={() =>
                      onQuickAskTutor(
                        `Em soi giúp anh bản giải thích Feynman về "${drafts.feynmanTopic || 'chủ đề này'}" xem có sai bản chất hay thiếu ý nào không nhé:\n\n${drafts.feynmanExplain}\n\nChỗ anh đang mơ hồ: ${drafts.feynmanGap || '(chưa rõ)'}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium disabled:opacity-45 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Nhờ Em soi lỗ hổng
                  </button>
                )}
              </div>
            </div>
          )}

          {/* === LIVE INTERACTIVE TOOL: BLURTING === */}
          {activeMethod.interactiveTool === 'blurting' && (
            <div className="pt-3 border-t border-[#E6E2DA] dark:border-[#2D2B28] space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {[2, 3, 5].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setBlurtRunning(false);
                        setBlurtMins(m);
                        setBlurtSecLeft(m * 60);
                      }}
                      className={`px-2 py-1 rounded-md border text-[11px] font-medium cursor-pointer ${
                        blurtMins === m
                          ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                          : 'border-[#D8D3C8] dark:border-[#34322E] text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      {m}p
                    </button>
                  ))}
                  <span className="ml-1 font-mono text-sm font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                    {blurtClock}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBlurtRunning((v) => !v)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium cursor-pointer"
                  >
                    {blurtRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    <span>{blurtRunning ? 'Tạm dừng' : 'Bắt đầu xả'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBlurtRunning(false);
                      setBlurtSecLeft(blurtMins * 60);
                    }}
                    className="p-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] cursor-pointer"
                    aria-label="Đặt lại đồng hồ Blurting"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={drafts.blurtingTopic}
                onChange={(e) => setDrafts((d) => ({ ...d, blurtingTopic: e.target.value }))}
                placeholder="Chương / bài đang kiểm tra trí nhớ (vd: Chương Mảng 2D, PTVP tuyến tính...)"
                className="w-full px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
              />
              <textarea
                rows={4}
                value={drafts.blurtingText}
                onChange={(e) => setDrafts((d) => ({ ...d, blurtingText: e.target.value }))}
                placeholder="Gấp sách lại và gõ nhanh mọi công thức, ý chính, ví dụ anh nhớ được..."
                className="w-full px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
              />
              <div className="flex flex-wrap gap-2">
                {onSaveNote && (
                  <button
                    type="button"
                    disabled={!drafts.blurtingText.trim()}
                    onClick={() =>
                      saveMarkdownNote(
                        `[Blurting] ${drafts.blurtingTopic || 'Xả trí nhớ nhanh'}`,
                        `## Toàn bộ nội dung nhớ lại trong ${blurtMins} phút\n${drafts.blurtingText}`,
                        'reading',
                        'blurting'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#22201E] text-[#1C1917] dark:text-[#F2EFE9] font-medium disabled:opacity-45 cursor-pointer"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" /> Lưu Sổ tay
                  </button>
                )}
                {onQuickAskTutor && (
                  <button
                    type="button"
                    disabled={!drafts.blurtingText.trim()}
                    onClick={() =>
                      onQuickAskTutor(
                        `Anh vừa làm Blurting ${blurtMins} phút về "${drafts.blurtingTopic || 'chủ đề này'}". Em chấm giúp anh nhớ được bao nhiêu ý cốt lõi và còn thiếu những ý/bẫy nào quan trọng nhé:\n\n${drafts.blurtingText}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium disabled:opacity-45 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Em kiểm tra ý thiếu
                  </button>
                )}
              </div>
            </div>
          )}

          {/* === LIVE INTERACTIVE TOOL: CORNELL 3-ZONE === */}
          {activeMethod.interactiveTool === 'cornell' && (
            <div className="pt-3 border-t border-[#E6E2DA] dark:border-[#2D2B28] space-y-2.5 text-xs">
              <input
                type="text"
                value={drafts.cornellTitle}
                onChange={(e) => setDrafts((d) => ({ ...d, cornellTitle: e.target.value }))}
                placeholder="Tiêu đề trang Cornell (vd: Toán CC · C05 PTVP toàn phần)"
                className="w-full px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <textarea
                  rows={4}
                  value={drafts.cornellCues}
                  onChange={(e) => setDrafts((d) => ({ ...d, cornellCues: e.target.value }))}
                  placeholder="Từ khóa / Câu hỏi gợi nhớ..."
                  className="sm:col-span-4 px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                />
                <textarea
                  rows={4}
                  value={drafts.cornellNotes}
                  onChange={(e) => setDrafts((d) => ({ ...d, cornellNotes: e.target.value }))}
                  placeholder="Ghi chú chi tiết, công thức & ví dụ..."
                  className="sm:col-span-8 px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                />
              </div>
              <textarea
                rows={2}
                value={drafts.cornellSummary}
                onChange={(e) => setDrafts((d) => ({ ...d, cornellSummary: e.target.value }))}
                placeholder="Tóm tắt 2–3 dòng cốt lõi nhất cuối trang..."
                className="w-full px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
              />
              {onSaveNote && (
                <button
                  type="button"
                  disabled={!drafts.cornellNotes.trim() && !drafts.cornellSummary.trim()}
                  onClick={() =>
                    saveMarkdownNote(
                      `[Cornell] ${drafts.cornellTitle || 'Trang ghi chép Cornell'}`,
                      `## Câu hỏi / Từ khóa gợi nhớ\n${drafts.cornellCues || '(Chưa ghi)'}\n\n## Ghi chú chính\n${drafts.cornellNotes || '(Chưa ghi)'}\n\n## Tóm tắt cốt lõi\n${drafts.cornellSummary || '(Chưa ghi)'}`,
                      'reading',
                      'cornell'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium disabled:opacity-45 cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" /> Xuất sang Sổ tay
                </button>
              )}
            </div>
          )}

          {/* === LIVE INTERACTIVE TOOL: SQ3R === */}
          {activeMethod.interactiveTool === 'sq3r' && (
            <div className="pt-3 border-t border-[#E6E2DA] dark:border-[#2D2B28] space-y-2 text-xs">
              <input
                type="text"
                value={drafts.sq3rTitle}
                onChange={(e) => setDrafts((d) => ({ ...d, sq3rTitle: e.target.value }))}
                placeholder="Tên chương / tài liệu đang đọc..."
                className="w-full px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
              />
              {SQ3R_STEPS.map((st) => (
                <div key={st.key} className="space-y-1">
                  <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-300">
                    {st.label}
                  </label>
                  <input
                    type="text"
                    value={drafts.sq3rNotes[st.key] || ''}
                    onChange={(e) =>
                      setDrafts((d) => ({
                        ...d,
                        sq3rNotes: { ...d.sq3rNotes, [st.key]: e.target.value },
                      }))
                    }
                    placeholder={st.placeholder}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                  />
                </div>
              ))}
              {onSaveNote && (
                <button
                  type="button"
                  disabled={!Object.values(drafts.sq3rNotes).some((v) => v?.trim())}
                  onClick={() =>
                    saveMarkdownNote(
                      `[SQ3R] ${drafts.sq3rTitle || 'Tóm tắt đọc sâu'}`,
                      SQ3R_STEPS.map(
                        (st) => `### ${st.label}\n${drafts.sq3rNotes[st.key] || '(Chưa ghi)'}`
                      ).join('\n\n'),
                      'reading',
                      'sq3r'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium disabled:opacity-45 cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" /> Lưu tóm tắt SQ3R
                </button>
              )}
            </div>
          )}

          {/* === LIVE INTERACTIVE TOOL: INTERLEAVING MIXER === */}
          {activeMethod.interactiveTool === 'interleaving' && (
            <div className="pt-3 border-t border-[#E6E2DA] dark:border-[#2D2B28] space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  Bộ trộn 3 khối xen kẽ (45 phút)
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    setMixSeed((s) => s + 17);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#22201E] text-[#1C1917] dark:text-[#F2EFE9] font-medium cursor-pointer"
                >
                  <Shuffle className="w-3 h-3" /> Trộn lịch khác
                </button>
              </div>
              <div className="space-y-1.5">
                {mixPlan.map((blk, i) => (
                  <div
                    key={`${blk.label}-${i}`}
                    className="p-2.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                        Khối {i + 1} · {blk.minutes}p · {blk.emoji} {blk.label}
                      </p>
                      <p className="text-[11px] text-stone-600 dark:text-stone-300 truncate">
                        {blk.prompt}
                      </p>
                    </div>
                    {i === 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onApplyTimerPreset(
                            {
                              mode: 'countdown',
                              focusMinutes: 15,
                              shortBreakMinutes: 3,
                              longBreakMinutes: 15,
                              sessionsPerCycle: 3,
                              autoCycleEnabled: true,
                            },
                            `Xen kẽ (${blk.label})`
                          )
                        }
                        className="shrink-0 px-2.5 py-1 rounded-md bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-[11px] font-medium cursor-pointer"
                      >
                        Chạy 15p
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

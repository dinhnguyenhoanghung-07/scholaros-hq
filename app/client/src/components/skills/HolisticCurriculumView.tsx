import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Compass,
  ExternalLink,
  Layers,
  ShieldAlert,
  Sparkles,
  Timer,
  Trophy,
} from 'lucide-react';
import {
  HOLISTIC_CLUSTERS,
  HOLISTIC_LESSONS,
  HolisticClusterMeta,
  HolisticLesson,
  HolisticPillar,
} from '../../data/holisticDevelopmentData';
import {
  DEVELOPMENT_PROGRESS_UPDATED_EVENT,
  DEVELOPMENT_PROGRESS_STORAGE_KEY,
  canTakeTransferCheck,
  HolisticProgressLevel,
  computeHolisticLessonLevel,
  loadDevelopmentProgressSafe,
  recordHolisticQuizScore,
  recordHolisticTransferCheck,
  saveHolisticChallengeEvidence,
  toggleHolisticChallengeDay,
} from '../../utils/developmentProgressStorage';
import {
  PROGRESS_V3_UPDATED_EVENT,
  PROGRESS_V3_STORAGE_KEY,
  ProgressV3State,
  loadProgressV3State,
  saveProgressV3State,
  upsertMistakeRecordV3,
} from '../../utils/progressV3Storage';
import { getVietnamDateKey, addDaysToDateKey } from '../../utils/vietnamDate';
import { DomainId } from '../../types';
import { playSoftTap, playSuccessChime } from '../../utils/audio';
import { AskTrapButton, buildTrapPrompt } from '../learning/AskTrapButton';
import { InlineRichText } from '../RichText';
import {
  getOriginalOptionIndex,
  normalizeLegacyQuestion,
  shuffleAssessmentQuestion,
} from '../../utils/assessmentCore';
import { LessonMicroStepper } from '../learning/LessonMicroStepper';

export interface HolisticCurriculumViewProps {
  userName: string;
  companionName: string;
  onAskTutorForSkill: (prompt: string) => void;
  onStartFocusForSkill: (skillName: string) => void;
  onAddFlashcardsDirect?: (input: {
    deckId: string;
    deckTitle: string;
    deckDescription: string;
    domain: DomainId;
    isLanguageDeck?: boolean;
    speechLang?: string;
    cards: Array<{
      front: string;
      back: string;
      ipa?: string;
      example?: string;
      tags?: string[];
    }>;
  }) => { added: number; skippedDuplicates: number };
}

const LEVEL_BADGE: Record<HolisticProgressLevel, { label: string; cls: string }> = {
  not_started: {
    label: 'Chưa bắt đầu',
    cls: 'border-[#E6E2DA] dark:border-[#34322E] text-[#6B655E] dark:text-[#9B958C] bg-[#FAF9F6] dark:bg-[#141312]',
  },
  learned: {
    label: '📖 Đã học',
    cls: 'border-sky-300/80 dark:border-sky-800/60 text-sky-900 dark:text-sky-200 bg-sky-50/75 dark:bg-sky-950/30',
  },
  practiced: {
    label: '🛠️ Đã thực hành',
    cls: 'border-amber-300/80 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 bg-amber-50/75 dark:bg-amber-950/30',
  },
  applied: {
    label: '🏆 Đã vận dụng',
    cls: 'border-emerald-400/80 dark:border-emerald-700/70 text-emerald-900 dark:text-emerald-200 bg-emerald-50/80 dark:bg-emerald-950/35',
  },
};

export const HolisticCurriculumView: React.FC<HolisticCurriculumViewProps> = ({
  companionName,
  onAskTutorForSkill,
  onStartFocusForSkill,
  onAddFlashcardsDirect,
}) => {
  const [progress, setProgress] = useState(loadDevelopmentProgressSafe);
  const devState = progress.state;
  const [saveError, setSaveError] = useState(false);
  const [today, setToday] = useState(() => getVietnamDateKey());
  const warning = (progress.corruptedRaw !== null || progress.unavailable || saveError) && (
    <p role="alert" className="sticky top-0 z-10 bg-rose-50 p-3 text-sm text-rose-900">
      {progress.corruptedRaw !== null
        ? 'Dữ liệu tiến độ bị hỏng. Hệ thống giữ nguyên bản gốc và tạm khóa lưu tiến độ.'
        : 'Không thể lưu đầy đủ tiến độ. Hãy kiểm tra dung lượng và quyền lưu trữ.'}
    </p>
  );
  const [v3State, setV3State] = useState<ProgressV3State>(() => loadProgressV3State());
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);

  // Per-lesson interactive quiz, transfer check & SM-2 selection
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizGraded, setQuizGraded] = useState<Record<string, boolean>>({});
  const [quizAttemptNonce, setQuizAttemptNonce] = useState<Record<string, number>>({});
  const [transferAnswers, setTransferAnswers] = useState<Record<string, number>>({});
  const [transferGraded, setTransferGraded] = useState<Record<string, boolean>>({});
  const [transferAttemptNonce, setTransferAttemptNonce] = useState<Record<string, number>>({});
  const [evidenceDrafts, setEvidenceDrafts] = useState<Record<string, string>>({});
  const [selectedCardIndices, setSelectedCardIndices] = useState<number[]>([0, 1, 2]);
  const [sm2Notice, setSm2Notice] = useState<string | null>(null);

  useEffect(() => {
    const syncDev = () => setProgress(loadDevelopmentProgressSafe());
    const syncStorage = (event: StorageEvent) => {
      if (!event.key || event.key === DEVELOPMENT_PROGRESS_STORAGE_KEY) syncDev();
      if (!event.key || event.key === PROGRESS_V3_STORAGE_KEY) syncV3();
    };
    const timer = window.setInterval(() => setToday(getVietnamDateKey()), 60_000);
    window.addEventListener('storage', syncStorage);
    const syncV3 = () => setV3State(loadProgressV3State());
    window.addEventListener(DEVELOPMENT_PROGRESS_UPDATED_EVENT, syncDev);
    window.addEventListener(PROGRESS_V3_UPDATED_EVENT, syncV3);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('storage', syncStorage);
      window.removeEventListener(DEVELOPMENT_PROGRESS_UPDATED_EVENT, syncDev);
      window.removeEventListener(PROGRESS_V3_UPDATED_EVENT, syncV3);
    };
  }, []);

  const activeCluster: HolisticClusterMeta | null = useMemo(
    () => HOLISTIC_CLUSTERS.find((c) => c.id === selectedClusterId) || null,
    [selectedClusterId]
  );

  const clusterLessons = useMemo(
    () =>
      activeCluster
        ? HOLISTIC_LESSONS.filter((l) => l.clusterId === activeCluster.id).sort(
            (a, b) => a.order - b.order
          )
        : [],
    [activeCluster]
  );

  const activeLesson: HolisticLesson | null = useMemo(() => {
    if (!activeCluster) return null;
    return clusterLessons.find((l) => l.id === selectedLessonId) || clusterLessons[0] || null;
  }, [activeCluster, clusterLessons, selectedLessonId]);

  useEffect(() => {
    if (!activeLesson) return;
    setSelectedCardIndices(activeLesson.sm2Cards.map((_, i) => i));
    setSm2Notice(null);
  }, [activeLesson?.id]);

  // Weekly Spotlight suggestion (1 topic + 1 challenge to avoid overwhelm)
  const weeklySpotlightLesson = useMemo(() => {
    if (devState.activeChallengeLessonId) {
      const found = HOLISTIC_LESSONS.find((l) => l.id === devState.activeChallengeLessonId);
      if (found && devState.lessons[found.id]?.challenge?.completedDayIds.length &&
          computeHolisticLessonLevel(v3State.microSteps[found.id], devState.lessons[found.id]) !== 'applied') return found;
    }
    const firstUnfinished = HOLISTIC_LESSONS.find(
      (l) => computeHolisticLessonLevel(v3State.microSteps[l.id], devState.lessons[l.id]) !== 'applied'
    );
    return firstUnfinished || HOLISTIC_LESSONS[0];
  }, [devState, v3State.microSteps]);

  const progressStats = useMemo(() => {
    let learned = 0;
    let practiced = 0;
    let applied = 0;
    for (const l of HOLISTIC_LESSONS) {
      const lvl = computeHolisticLessonLevel(v3State.microSteps[l.id], devState.lessons[l.id]);
      if (lvl !== 'not_started') learned += 1;
      if (lvl === 'practiced' || lvl === 'applied') practiced += 1;
      if (lvl === 'applied') applied += 1;
    }
    return { total: HOLISTIC_LESSONS.length, learned, practiced, applied };
  }, [devState.lessons, v3State.microSteps]);

  const openLesson = (lesson: HolisticLesson) => {
    playSoftTap();
    setSelectedClusterId(lesson.clusterId);
    setSelectedLessonId(lesson.id);
  };

  const toggleLessonMicroStep = (lesson: HolisticLesson, idx: 0 | 1 | 2 | 3) => {
    if (idx >= 2) {
      document.getElementById(idx === 2 ? 'holistic-quiz' : 'holistic-challenge')?.scrollIntoView();
      return;
    }
    const cur = loadProgressV3State();
    const steps: [boolean, boolean, boolean, boolean] = [
      ...(cur.microSteps[lesson.id] || [false, false, false, false]),
    ] as [boolean, boolean, boolean, boolean];
    steps[idx] = !steps[idx];
    setSaveError(!saveProgressV3State({
      ...cur,
      microSteps: { ...cur.microSteps, [lesson.id]: steps },
    }));
  };

  const handleGradeQuiz = (lesson: HolisticLesson) => {
    if (!lesson.quiz.every(item => typeof quizAnswers[item.id] === 'number')) return;
    let correct = 0;
    const curV3 = loadProgressV3State();
    let nextBank = curV3.mistakeBank;

    for (const item of lesson.quiz) {
      const picked = quizAnswers[item.id];
      if (picked === item.correctIndex) {
        correct += 1;
      } else {
        nextBank = upsertMistakeRecordV3(nextBank, {
          subject: 'other',
          questionId: item.id,
          skillId: lesson.clusterId,
          trapType: item.trapType,
          prompt: `[Phát triển toàn diện · ${lesson.shortTitle}] ${item.prompt}`,
          wrongAnswer:
            typeof picked === 'number' ? item.options[picked] : '(Chưa chọn đáp án)',
          correctAnswer: item.options[item.correctIndex],
          explanation: item.optionExplanations[item.correctIndex],
        });
      }
    }

    const steps: [boolean, boolean, boolean, boolean] = [
      ...(curV3.microSteps[lesson.id] || [true, true, false, false]),
    ] as [boolean, boolean, boolean, boolean];
    steps[0] = true;
    steps[1] = true;
    const saved = recordHolisticQuizScore(lesson.id, lesson.contentVersion, correct, lesson.quiz.length);
    if (!saved) {
      setSaveError(true);
      return;
    }
    steps[2] = (saved.lessons[lesson.id].quizBestScore ?? correct) / lesson.quiz.length >= 0.6;

    const latest = loadProgressV3State();
    setSaveError(!saveProgressV3State({
      ...latest,
      microSteps: { ...latest.microSteps, [lesson.id]: steps },
      mistakeBank: nextBank,
    }));
    setQuizGraded((prev) => ({ ...prev, [lesson.id]: true }));
    if (correct / lesson.quiz.length >= 0.6) playSuccessChime();
    else playSoftTap();
  };

  const handlePushSelectedSm2 = (lesson: HolisticLesson) => {
    if (!onAddFlashcardsDirect) return;
    const picked = lesson.sm2Cards.filter((_, i) => selectedCardIndices.includes(i));
    if (picked.length === 0) return;
    const res = onAddFlashcardsDirect({
      deckId: 'deck-holistic-development-v3',
      deckTitle: 'Phát triển toàn diện · Mô hình & Quy tắc (V3)',
      deckDescription: 'Thẻ tư duy cốt lõi đẩy trực tiếp sang SM-2 (không tính là lỗi sai).',
      domain: 'reading',
      isLanguageDeck: false,
      speechLang: 'vi-VN',
      cards: picked.map((c) => ({
        front: c.front,
        back: c.back,
        example: `Gợi ý: ${c.hint}`,
        tags: ['phat-trien-toan-dien', lesson.clusterId],
      })),
    });
    playSuccessChime();
    setSm2Notice(
      res.added > 0
        ? `Đã thêm ${res.added} thẻ vào SM-2 (bỏ qua ${res.skippedDuplicates} thẻ trùng).`
        : 'Các thẻ đã chọn đều đã có sẵn trong SM-2.'
    );
  };

  const renderPillarSection = (pillar: HolisticPillar, title: string, desc: string) => {
    const clusters = HOLISTIC_CLUSTERS.filter((c) => c.pillar === pillar);
    const p0Clusters = clusters.filter((c) => c.tier === 'P0');
    const p1Clusters = clusters.filter((c) => c.tier === 'P1');

    return (
      <details className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden">
        <summary className="px-4 sm:px-5 py-4 cursor-pointer flex flex-wrap items-center justify-between gap-2 bg-[#FAF9F6] dark:bg-[#161513] list-none">
          <div className="space-y-0.5">
            <h2 className="text-sm sm:text-base font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              {title}
            </h2>
            <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">{desc}</p>
          </div>
          <span className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
            {p0Clusters.length} cụm sẵn sàng · {p1Clusters.length} cụm P1 mở rộng
          </span>
        </summary>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {p0Clusters.map((cluster) => {
              const lessons = HOLISTIC_LESSONS.filter((l) => l.clusterId === cluster.id);
              const doneCount = lessons.filter(
                (l) => computeHolisticLessonLevel(v3State.microSteps[l.id], devState.lessons[l.id]) !== 'not_started'
              ).length;
              const appliedCount = lessons.filter(
                (l) => computeHolisticLessonLevel(v3State.microSteps[l.id], devState.lessons[l.id]) === 'applied'
              ).length;

              return (
                <button
                  key={cluster.id}
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    setSelectedClusterId(cluster.id);
                    setSelectedLessonId(lessons[0]?.id || null);
                  }}
                  className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6]/75 dark:bg-[#141312] hover:border-amber-500/80 text-left flex flex-col justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xl">{cluster.icon}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#6B655E] dark:text-[#C7C2BA]">
                        {lessons.length} bài · {cluster.b1Depth === 'deep' ? 'Làm sâu' : 'Nhập môn'}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      {cluster.title}
                    </h3>
                    <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
                      {cluster.subtitle}
                    </p>
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C] line-clamp-2">
                      {cluster.description}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-[#EFECE6] dark:border-[#262422] flex items-center justify-between text-[11px] text-[#57534E] dark:text-[#B5AFA6] tabular-nums">
                    <span>Đã chạm: {doneCount}/{lessons.length} · Vận dụng: {appliedCount}</span>
                    <span className="inline-flex items-center gap-0.5 font-semibold text-indigo-700 dark:text-indigo-300">
                      Mở <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {p1Clusters.length > 0 && (
            <details className="rounded-xl border border-dashed border-[#D8D3C8] dark:border-[#34322E] p-3 text-xs">
              <summary className="cursor-pointer font-semibold text-[#57534E] dark:text-[#C7C2BA]">
                Chủ đề mở rộng (P1 — Sắp phát hành đợt B2: {p1Clusters.map((p) => p.title).join(', ')})
              </summary>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {p1Clusters.map((c) => (
                  <div key={c.id} className="p-3 rounded-lg bg-[#FAF9F6] dark:bg-[#141312] border border-[#EFECE6] dark:border-[#262422] space-y-1">
                    <p className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">{c.icon} {c.title}</p>
                    <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">{c.b2Note || c.description}</p>
                  </div>
                ))}
              </div>
              </details>
          )}
        </div>
      </details>
    );
  };

  // DETAIL VIEW FOR SELECTED CLUSTER & LESSON
  if (activeCluster && activeLesson) {
    const entry = devState.lessons[activeLesson.id];
    const evidenceDraft = evidenceDrafts[activeLesson.id] ?? entry?.challenge?.evidence ?? '';
    const quizComplete = activeLesson.quiz.every(item => typeof quizAnswers[item.id] === 'number');
    const transferComplete = activeLesson.transferCheck.every(item => typeof transferAnswers[item.id] === 'number');
    const level = computeHolisticLessonLevel(v3State.microSteps[activeLesson.id], entry, today);
    const rawSteps = v3State.microSteps[activeLesson.id] || [!!entry?.quizTotal, !!entry?.quizTotal, false, false];
    const badge = LEVEL_BADGE[level];
    const isQuizGraded = Boolean(quizGraded[activeLesson.id]);
    const quizScoreNow = activeLesson.quiz.filter((it) => quizAnswers[it.id] === it.correctIndex).length;
    const challengeDaysDone = entry?.challenge?.completedDayIds || [];
    const isTransferGraded = Boolean(transferGraded[activeLesson.id]);
    const transferScoreNow = activeLesson.transferCheck.filter(
      (it) => transferAnswers[it.id] === it.correctIndex
    ).length;

    return (
      <div className="space-y-5">
        {warning}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedClusterId(null);
              setSelectedLessonId(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] dark:text-[#B5AFA6] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại 2 Phần Phát triển toàn diện</span>
          </button>
          <span className={`px-2.5 py-1 rounded-full border text-xs font-semibold ${badge.cls}`}>
            Trạng thái thật: {badge.label}
          </span>
        </div>

        {/* Cluster Lesson Switcher */}
        <div className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                {activeCluster.pillar === 'skills' ? 'Phần 1 · Phát triển Kỹ năng' : 'Phần 2 · Kiến thức nền tảng'}
              </p>
              <h2 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                {activeCluster.icon} {activeCluster.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onStartFocusForSkill(activeLesson.shortTitle)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700/70 bg-amber-50/70 dark:bg-amber-950/30 text-xs font-semibold text-amber-900 dark:text-amber-200 cursor-pointer"
            >
              <Timer className="w-3.5 h-3.5" />
              <span>Focus 25p</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {clusterLessons.map((l) => {
              const lvl = computeHolisticLessonLevel(v3State.microSteps[l.id], devState.lessons[l.id]);
              const isCur = l.id === activeLesson.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setSelectedLessonId(l.id)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                    isCur
                      ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                      : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]'
                  }`}
                >
                  {l.shortTitle} · {LEVEL_BADGE[lvl].label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4-Step Stepper */}
        <LessonMicroStepper
          isHolistic
          stepsDone={[
            rawSteps[0], rawSteps[1],
            Boolean(entry?.quizTotal && (entry.quizBestScore ?? 0) / entry.quizTotal >= 0.6),
            challengeDaysDone.length >= 5,
          ]}
          onToggleStep={(idx) => toggleLessonMicroStep(activeLesson, idx)}
        />

        {/* Step 1 & 2: Hook, Myth, Verification Sources, Mental Model */}
        <article className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 sm:p-6 space-y-5">
          <div className="space-y-1.5">
            <h3 className="text-lg sm:text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              {activeLesson.title}
            </h3>
            <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
              ⏱️ ~{activeLesson.estimatedMinutes} phút · {activeLesson.summary}
            </p>
          </div>

          {activeLesson.sources && activeLesson.sources.length > 0 && (
            <div className="p-3 rounded-xl border border-sky-200 dark:border-sky-800/60 bg-sky-50/50 dark:bg-sky-950/20 text-xs space-y-1">
              <p className="font-semibold text-sky-900 dark:text-sky-200 inline-flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Nguồn tham chiếu &amp; Kiểm chứng (cập nhật: {activeLesson.lastVerifiedAt || '2026-12-13'})</span>
              </p>
              <ul className="list-disc pl-5 text-sky-950 dark:text-sky-100 space-y-0.5">
                {activeLesson.sources.map((src, i) => (
                  <li key={i}>{src}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="p-4 rounded-xl border border-amber-200/80 dark:border-amber-800/60 bg-amber-50/45 dark:bg-amber-950/20 space-y-1.5">
              <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                1. Tình huống thật &amp; Câu hỏi mở
              </p>
              <p className="text-xs sm:text-[13px] text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed">
                {activeLesson.hook}
              </p>
            </div>
            <div className="p-4 rounded-xl border border-rose-200/80 dark:border-rose-800/60 bg-rose-50/40 dark:bg-rose-950/20 space-y-1.5">
              <p className="text-xs font-semibold text-rose-900 dark:text-rose-200">
                ⚠️ Ngộ nhận hay mắc phải
              </p>
              <p className="text-xs sm:text-[13px] text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed">
                {activeLesson.commonMyth}
              </p>
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-xl border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/35 dark:bg-indigo-950/15 space-y-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                2. Mô hình cốt lõi: {activeLesson.mentalModel.title}
              </p>
              <p className="text-xs sm:text-[13.5px] text-[#1C1917] dark:text-[#E5E0D8] leading-relaxed">
                {activeLesson.mentalModel.summary}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {activeLesson.mentalModel.wrongVsRight.map((pair, idx) => (
                <React.Fragment key={idx}>
                  <div className="p-2.5 rounded-lg bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200/70 dark:border-rose-900/50">
                    <span className="font-semibold text-rose-800 dark:text-rose-300">Làm sai: </span>
                    <span>{pair.wrong}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50">
                    <span className="font-semibold text-emerald-800 dark:text-emerald-300">Làm đúng: </span>
                    <span>{pair.right}</span>
                  </div>
                </React.Fragment>
              ))}
            </div>
            <p className="text-xs text-[#57534E] dark:text-[#C7C2BA]">
              <strong>Ví dụ sinh viên:</strong> {activeLesson.mentalModel.studentExample}
            </p>
          </div>

          {/* Continuous Companion & SM-2 Bar */}
          <div className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onAskTutorForSkill(activeLesson.tutorRoleplayPrompt)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>💬 Hỏi {companionName} đóng vai / thực hành</span>
              </button>
              <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C] inline-flex items-center gap-1">
                <ExternalLink className="w-3 h-3" />
                <span>{activeLesson.notebookLmHint}</span>
              </span>
            </div>

            {onAddFlashcardsDirect && (
              <div className="pt-2 border-t border-[#EFECE6] dark:border-[#262422] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    Chọn thẻ cốt lõi đẩy thẳng sang SM-2 (không lẫn Sổ lỗi sai):
                  </span>
                  <button
                    type="button"
                    disabled={selectedCardIndices.length === 0}
                    onClick={() => handlePushSelectedSm2(activeLesson)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Đẩy {selectedCardIndices.length} thẻ → SM-2</span>
                  </button>
                </div>
                <div className="space-y-1">
                  {activeLesson.sm2Cards.map((c, idx) => {
                    const checked = selectedCardIndices.includes(idx);
                    return (
                      <label key={idx} className="flex items-start gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedCardIndices((prev) =>
                              prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
                            )
                          }
                          className="mt-0.5"
                        />
                        <span>
                          <strong>{c.front}</strong> — {c.back}
                        </span>
                      </label>
                    );
                  })}
                </div>
                {sm2Notice && (
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">{sm2Notice}</p>
                )}
              </div>
            )}
          </div>
        </article>

        {/* Step 3: Situational Trap Quiz */}
        <section id="holistic-quiz" className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                3. Quiz Tình huống Bẫy ({activeLesson.quiz.length} câu · Đạt ≥ 60% để mở mốc Thực hành)
              </h4>
              <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                Câu làm sai tự lưu vào Sổ lỗi sai (Mistake Bank) theo đúng mã bẫy.
              </p>
            </div>
            {typeof entry?.quizBestScore === 'number' && typeof entry?.quizTotal === 'number' && (
              <span className="text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                Điểm cao nhất: {entry.quizBestScore}/{entry.quizTotal}
              </span>
            )}
          </div>

          <div className="space-y-3">
            {activeLesson.quiz.map((qItem, idx) => {
              const picked = quizAnswers[qItem.id];
              const shuffled = shuffleAssessmentQuestion(
                normalizeLegacyQuestion({
                  id: qItem.id,
                  source: 'holistic_quiz',
                  prompt: qItem.prompt,
                  options: qItem.options,
                  correctIndex: qItem.correctIndex,
                  optionExplanations: qItem.optionExplanations,
                }),
                `holistic-quiz::${activeLesson.id}::${quizAttemptNonce[activeLesson.id] ?? 0}`
              );
              return (
                <div key={qItem.id} className="p-3.5 rounded-xl border border-[#EFECE6] dark:border-[#262422] bg-[#FAF9F6]/60 dark:bg-[#141312] space-y-2.5">
                  <p className="text-xs sm:text-[13px] font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    Câu {idx + 1}. <InlineRichText text={qItem.prompt} />
                  </p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {shuffled.orderedOptions.map((optItem, displayIdx) => {
                      const origIdx = getOriginalOptionIndex(optItem.id);
                      const active = picked === origIdx;
                      const isCorrectOpt = origIdx === qItem.correctIndex;
                      return (
                        <button
                          key={optItem.id}
                          type="button"
                          disabled={isQuizGraded}
                          onClick={() => setQuizAnswers((p) => ({ ...p, [qItem.id]: origIdx }))}
                          className={`px-3 py-2 rounded-lg border text-left text-xs cursor-pointer transition-colors ${
                            isQuizGraded
                              ? isCorrectOpt
                                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-100'
                                : active
                                  ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'
                                  : 'border-[#E6E2DA] dark:border-[#2D2B28]'
                              : active
                                ? 'border-[#1C1917] bg-[#1C1917]/5 dark:border-[#F2EFE9] dark:bg-[#F2EFE9]/10 font-medium'
                                : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]'
                          }`}
                        >
                          {String.fromCharCode(65 + displayIdx)}. <InlineRichText text={optItem.text} />
                        </button>
                      );
                    })}
                  </div>
                  {isQuizGraded && (
                    <div className="pt-1 space-y-1.5 text-xs">
                      <p className="text-[#57534E] dark:text-[#C7C2BA]">
                        <strong>Giải thích:</strong>{' '}
                        {typeof picked === 'number' && picked !== qItem.correctIndex ? (
                          <>
                            <InlineRichText text={qItem.optionExplanations[picked]} /> → Đáp án đúng:{' '}
                            <InlineRichText text={qItem.optionExplanations[qItem.correctIndex]} />
                          </>
                        ) : (
                          <InlineRichText text={qItem.optionExplanations[qItem.correctIndex]} />
                        )}
                      </p>
                      <AskTrapButton
                        onAsk={() =>
                          onAskTutorForSkill(
                            buildTrapPrompt({
                              questionId: qItem.id,
                              skillId: activeLesson.clusterId,
                              trapType: qItem.trapType,
                              prompt: qItem.prompt,
                              wrongAnswer: typeof picked === 'number' ? qItem.options[picked] : '(Chưa chọn)',
                              correctAnswer: qItem.options[qItem.correctIndex],
                              explanation: qItem.optionExplanations[qItem.correctIndex],
                            })
                          )
                        }
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {!isQuizGraded ? (
              <button
                type="button"
                disabled={!quizComplete}
                onClick={() => handleGradeQuiz(activeLesson)}
                className="px-4 py-2 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold cursor-pointer"
              >
                {quizComplete ? 'Chấm điểm Quiz tình huống' : 'Trả lời đủ câu hỏi để chấm Quiz'}
              </button>
            ) : (
              <>
                <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  Kết quả lượt này: {quizScoreNow}/{activeLesson.quiz.length} câu ({Math.round((quizScoreNow / activeLesson.quiz.length) * 100)}%)
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const next = { ...quizAnswers };
                    for (const item of activeLesson.quiz) delete next[item.id];
                    setQuizAnswers(next);
                    setQuizGraded((p) => ({ ...p, [activeLesson.id]: false }));
                    setQuizAttemptNonce((p) => ({ ...p, [activeLesson.id]: (p[activeLesson.id] ?? 0) + 1 }));
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-semibold cursor-pointer"
                >
                  Làm lại Quiz
                </button>
              </>
            )}
          </div>
        </section>

        {/* Step 4: 7-Day Action Challenge & Transfer Check */}
        <section id="holistic-challenge" className="rounded-2xl border border-emerald-200/80 dark:border-emerald-800/60 bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                4. Thử thách Hành động 7 ngày: {activeLesson.challenge7Days.title}
              </h4>
              <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                Đạt ≥ 60% Quiz và ≥ 5/7 ngày (minh chứng tùy chọn) để mở mức 🛠️ Đã thực hành; hoàn tất bài kiểm tra vận dụng (≥ 4/5) sau 7 ngày để đạt 🏆 Đã vận dụng.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/35 text-xs font-semibold text-emerald-800 dark:text-emerald-200 tabular-nums">
              {challengeDaysDone.length}/7 ngày
            </span>
          </div>

          <div className="space-y-1.5">
            {activeLesson.challenge7Days.days.map((dayLabel, i) => {
              const dayId = `d${i + 1}`;
              const checked = challengeDaysDone.includes(dayId);
              return (
                <button
                  key={dayId}
                  aria-pressed={checked}
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    setSaveError(!toggleHolisticChallengeDay(activeLesson.id, activeLesson.contentVersion, dayId));
                  }}
                  className={`w-full px-3 py-2 rounded-lg border text-left text-xs flex items-center gap-2.5 cursor-pointer transition-colors ${
                    checked
                      ? 'border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-100'
                      : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]'
                  }`}
                >
                  <CheckCircle2 className={`w-4 h-4 shrink-0 ${checked ? 'text-emerald-600' : 'text-[#9B958C]'}`} />
                  <span>{dayLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              {activeLesson.challenge7Days.evidencePrompt}
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={evidenceDraft}
                onChange={(e) => setEvidenceDrafts({ ...evidenceDrafts, [activeLesson.id]: e.target.value })}
                placeholder="Ghi ngắn kết quả/bài học thực tế của bạn..."
                className="flex-1 px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]"
              />
              <button
                type="button"
                onClick={() => {
                  const saved = saveHolisticChallengeEvidence(activeLesson.id, activeLesson.contentVersion, evidenceDraft.trim());
                  setSaveError(!saved);
                  if (saved) {
                    const next = { ...evidenceDrafts };
                    delete next[activeLesson.id];
                    setEvidenceDrafts(next);
                    playSuccessChime();
                  }
                }}
                className="px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer shrink-0"
              >
                Lưu ghi nhận thực hành
              </button>
            </div>
          </div>

          {/* Transfer Check (Kiểm tra vận dụng tình huống mới) */}
          {!canTakeTransferCheck(entry, today) ? (
            <p className="text-xs">
              Bài kiểm tra vận dụng mở sau 7 ngày khi đạt ≥ 60% Quiz và ≥ 5/7 ngày thực hành.
              {entry?.challenge && ` Sớm nhất từ ${addDaysToDateKey(entry.challenge.startedDate, 7)} (giờ Việt Nam).`}
            </p>
          ) : (
            <details key={activeLesson.id} className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] p-4 space-y-3">
            <summary className="text-xs font-semibold cursor-pointer text-[#1C1917] dark:text-[#F2EFE9] flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-amber-500" />
                <span>Bài kiểm tra Vận dụng Tình huống mới (đạt ≥ 4/5 để chốt 🏆 Đã vận dụng)</span>
              </span>
              {level === 'applied' && (
                <span className="text-emerald-700 dark:text-emerald-300">Đã đạt ✓</span>
              )}
            </summary>

            <div className="space-y-3 pt-2">
              {activeLesson.transferCheck.map((item, idx) => {
                const picked = transferAnswers[item.id];
                const shuffled = shuffleAssessmentQuestion(
                  normalizeLegacyQuestion({
                    id: item.id,
                    source: 'holistic_transfer',
                    prompt: item.prompt,
                    options: item.options,
                    correctIndex: item.correctIndex,
                    explanation: item.explanation,
                  }),
                  `holistic-transfer::${activeLesson.id}::${transferAttemptNonce[activeLesson.id] ?? 0}`
                );
                return (
                  <div key={item.id} className="p-3 rounded-lg bg-[#FAF9F6] dark:bg-[#141312] border border-[#EFECE6] dark:border-[#262422] space-y-2">
                    <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Tình huống {idx + 1}. <InlineRichText text={item.prompt} />
                    </p>
                    <div className="space-y-1">
                      {shuffled.orderedOptions.map((optItem, displayIdx) => {
                        const origIdx = getOriginalOptionIndex(optItem.id);
                        return (
                          <button
                            key={optItem.id}
                            type="button"
                            disabled={isTransferGraded}
                            onClick={() => setTransferAnswers((p) => ({ ...p, [item.id]: origIdx }))}
                            className={`w-full px-2.5 py-1.5 rounded-md border text-left text-xs cursor-pointer ${
                              isTransferGraded
                                ? origIdx === item.correctIndex
                                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30'
                                  : picked === origIdx
                                    ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/25'
                                    : 'border-[#E6E2DA] dark:border-[#2D2B28]'
                                : picked === origIdx
                                  ? 'border-[#1C1917] bg-[#1C1917]/5 dark:border-[#F2EFE9]'
                                  : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]'
                            }`}
                          >
                            {String.fromCharCode(65 + displayIdx)}. <InlineRichText text={optItem.text} />
                          </button>
                        );
                      })}
                    </div>
                    {isTransferGraded && (
                      <p className="text-[11px] text-[#57534E] dark:text-[#C7C2BA]">
                        <InlineRichText text={item.explanation} />
                      </p>
                    )}
                  </div>
                );
              })}

              <div className="flex items-center justify-between gap-2">
                {!isTransferGraded ? (
                  <button
                    type="button"
                    disabled={!transferComplete}
                    onClick={() => {
                      const saved = recordHolisticTransferCheck(
                        activeLesson.id,
                        activeLesson.contentVersion,
                        transferScoreNow,
                        activeLesson.transferCheck.length
                      );
                      setSaveError(!saved);
                      if (!saved) return;
                      setTransferGraded((p) => ({ ...p, [activeLesson.id]: true }));
                      if (transferScoreNow >= 4) playSuccessChime();
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold cursor-pointer"
                  >
                    {transferComplete ? 'Chấm bài kiểm tra Vận dụng' : 'Trả lời đủ câu hỏi để chấm bài'}
                  </button>
                ) : (
                  <div className="flex items-center justify-between w-full text-xs">
                    <span className="font-semibold">
                      Kết quả vận dụng: {transferScoreNow}/{activeLesson.transferCheck.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = { ...transferAnswers };
                        for (const item of activeLesson.transferCheck) delete next[item.id];
                        setTransferAnswers(next);
                        setTransferGraded((p) => ({ ...p, [activeLesson.id]: false }));
                        setTransferAttemptNonce((p) => ({ ...p, [activeLesson.id]: (p[activeLesson.id] ?? 0) + 1 }));
                      }}
                      className="underline cursor-pointer"
                    >
                      Thử lại
                    </button>
                  </div>
                )}
              </div>
            </div>
            </details>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {warning}

      {/* Weekly Spotlight (Anti-overwhelm: 1 focus topic + 1 challenge at a time) */}
      <section className="rounded-2xl border border-amber-300/80 dark:border-amber-800/60 bg-gradient-to-br from-[#FFFDF7] via-amber-50/45 to-[#FFFFFF] dark:from-[#1D1B17] dark:via-amber-950/20 dark:to-[#181715] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
            <Compass className="w-3.5 h-3.5" />
            <span>TIÊU ĐIỂM TUẦN NÀY (CHỐNG NGỢP · 1 CHỦ ĐỀ / TUẦN)</span>
          </div>
          <h2 className="text-base sm:text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            {weeklySpotlightLesson.title}
          </h2>
          <p className="text-xs text-[#57534E] dark:text-[#B5AFA6]">
            {weeklySpotlightLesson.summary}
          </p>
          <p className="text-[11px] font-medium tabular-nums text-[#6B655E] dark:text-[#9B958C]">
            Tiến độ thật (24 bài B1): 📖 Đã học {progressStats.learned}/{progressStats.total} · 🛠️ Thực hành {progressStats.practiced} · 🏆 Vận dụng {progressStats.applied}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openLesson(weeklySpotlightLesson)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold shrink-0 cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Học bài tiêu điểm ngay →</span>
        </button>
      </section>

      {renderPillarSection(
        'skills',
        'Phần 1 · Phát triển Kỹ năng ("Tôi làm được gì?")',
        'Tư duy phản biện, thuyết phục, Dopamine & Kỷ luật, Sức khỏe & Endorphin, Nấu ăn sinh viên, Prompt AI, An toàn mạng & Tài chính cá nhân.'
      )}

      {renderPillarSection(
        'foundations',
        'Phần 2 · Phát triển Kiến thức nền tảng ("Tôi hiểu quy luật gì?")',
        'Pháp luật & Thuế VN (kèm nguồn cập nhật), Kinh tế học, Lịch sử VN & Thế giới, Triết học, Tâm lý học hành vi & Xác suất thống kê.'
      )}
    </div>
  );
};

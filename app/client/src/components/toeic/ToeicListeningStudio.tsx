import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Headphones,
  Layers,
  Lock,
  Play,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import {
  TOEIC_LISTENING_DRILLS,
  TOEIC_MINI_TEST_01,
  TOEIC_V3_FOUNDATION_VOCAB,
  ToeicVocabFoundationItem,
} from '../../data/toeicV3FoundationData';
import type { ToeicListeningB1Set } from '../../data/toeicPhaB1ListeningData';
import type { ToeicVocabPack } from '../../data/toeicPhaB1VocabData';
import type { ToeicCatalogTest, ToeicReadingPracticeItem } from '../../data/toeicPhaB1TestsData';
import {
  buildCloze,
  type DictationScoreResult,
  scoreDictationAnswer,
  toeicAudioController,
} from '../../utils/toeicAudioAndDictation';
import {
  loadProgressV3State,
  recordStudyEvidence,
  saveProgressV3State,
  upsertMistakeRecordV3,
} from '../../utils/progressV3Storage';
import { computeHonestToeicTestResult } from '../../utils/toeicScoring';
import { playSoftTap, playSuccessChime } from '../../utils/audio';
import { AskTrapButton, buildTrapPrompt } from '../learning/AskTrapButton';
import {
  getOriginalOptionIndex,
  normalizeLegacyQuestion,
  shuffleAssessmentQuestion,
} from '../../utils/assessmentCore';
import { resolveToeicPart1Scene } from '../../data/toeicImageManifest';
import {
  buildIibcExamAudioScript,
  formatIibcMaskedOptionLabel,
  formatIibcMaskedPrompt,
} from '../../utils/toeicAudioSource';

export type StudioTab = 'learn' | 'dictation' | 'reading' | 'exam';

function secondsUntil(endsAt: number) {
  return Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
}

const MINITEST_DRAFT_KEY = 'scholaros_toeic_minitest_01_v3';

function draftKeyForTest(testId: string): string {
  return testId === TOEIC_MINI_TEST_01.id
    ? MINITEST_DRAFT_KEY
    : `scholaros_toeic_test_draft_${testId}_v3`;
}

function loadDraftForTest(test: ToeicCatalogTest): MiniTestSessionDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(draftKeyForTest(test.id));
    if (!raw) return null;
    const draft = JSON.parse(raw) as MiniTestSessionDraft;
    if (
      !Number.isSafeInteger(draft.endsAt) || draft.endsAt <= 0 ||
      draft.endsAt > Date.now() + test.durationSeconds * 1000 ||
      typeof draft.submitted !== 'boolean' ||
      !draft.answers ||
      typeof draft.answers !== 'object' || Array.isArray(draft.answers)
    ) {
      return null;
    }
    const answers: Record<string, number> = {};
    const played: Record<string, boolean> = {};
    for (const q of test.questions) {
      const choice = draft.answers[q.id];
      if (Number.isInteger(choice) && choice >= 0 && choice < q.options.length) answers[q.id] = choice;
      const key = q.audioGroupId || q.id;
      if (draft.played?.[key] === true) played[key] = true;
    }
    return { endsAt: draft.endsAt, submitted: draft.submitted, answers, played };
  } catch {
    return null;
  }
}

interface MiniTestSessionDraft {
  endsAt: number;
  answers: Record<string, number>;
  submitted: boolean;
  played?: Record<string, boolean>;
}

const FALLBACK_LISTENING_SETS: ToeicListeningB1Set[] = TOEIC_LISTENING_DRILLS.map((d) => ({
  id: d.id,
  part: d.part,
  title: d.title,
  accentHint: d.accentHint,
  audioText: d.audioText,
  audioUrl: d.audioUrl,
  clozeKeywords: d.clozeKeywords,
  translationVi: d.translationVi,
  paraphraseTrap: d.paraphraseTrap,
  questions: [
    {
      id: `${d.id}-q1`,
      prompt: d.question,
      options: d.options,
      correctIndex: d.correctIndex,
      explanation: d.paraphraseTrap,
      skillId: d.skillId,
      trapType: d.trapType,
    },
  ],
}));

const FALLBACK_VOCAB_PACKS: ToeicVocabPack[] = [
  {
    id: 'pack-1-office-core',
    order: 1,
    title: 'Pack 1 · Công sở cốt lõi (Pha A)',
    subtitle: 'Đang nạp đầy đủ 8 Pack (144 từ)...',
    topic: 'Văn phòng',
    words: TOEIC_V3_FOUNDATION_VOCAB,
  },
];

const FALLBACK_CATALOG: ToeicCatalogTest[] = [
  {
    id: TOEIC_MINI_TEST_01.id,
    title: TOEIC_MINI_TEST_01.title,
    subtitle: 'Bài kiểm tra nhanh 14 câu (10 phút)',
    badge: 'Diagnostic · 14 câu',
    durationSeconds: TOEIC_MINI_TEST_01.durationSeconds,
    questions: TOEIC_MINI_TEST_01.questions,
  },
];

export interface ToeicListeningStudioProps {
  initialTab?: StudioTab;
  initialTabRequestKey?: number;
  initialTestId?: string | null;
  onConsumeInitialTestId?: () => void;
  onAskTutor: (prompt: string) => void;
  onPushVocabToSm2?: (item: ToeicVocabFoundationItem) => void;
  onPushVocabPackToSm2?: (
    items: ToeicVocabFoundationItem[],
    packTitle: string
  ) => { added: number; skippedDuplicates: number } | void;
}

export const ToeicListeningStudio: React.FC<ToeicListeningStudioProps> = ({
  initialTab = 'learn',
  initialTabRequestKey,
  initialTestId = null,
  onConsumeInitialTestId,
  onAskTutor,
  onPushVocabToSm2,
  onPushVocabPackToSm2,
}) => {
  const [studioTab, setStudioTab] = useState<StudioTab>(initialTab);

  // Dynamically loaded B1 packs (keeps initial JS <= 400 kB gzip)
  const [listeningSets, setListeningSets] = useState<ToeicListeningB1Set[]>(FALLBACK_LISTENING_SETS);
  const [vocabPacks, setVocabPacks] = useState<ToeicVocabPack[]>(FALLBACK_VOCAB_PACKS);
  const [readingBank, setReadingBank] = useState<ToeicReadingPracticeItem[]>([]);
  const [testCatalog, setTestCatalog] = useState<ToeicCatalogTest[]>(FALLBACK_CATALOG);
  const [b1Loaded, setB1Loaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [draftError, setDraftError] = useState(false);
  const [progressError, setProgressError] = useState(false);

  // Listening & Dictation state
  const [listeningPartFilter, setListeningPartFilter] = useState<'all' | 1 | 2 | 3 | 4>('all');
  const [selectedSetId, setSelectedSetId] = useState<string>(FALLBACK_LISTENING_SETS[0].id);
  const [rate, setRate] = useState<0.8 | 1.0 | 1.2>(1.0);
  const [showTranscript, setShowTranscript] = useState(false);
  const [learnPickedByQ, setLearnPickedByQ] = useState<Record<string, number>>({});
  const [clozeMode, setClozeMode] = useState(true);
  const [dictationInput, setDictationInput] = useState('');
  const [dictationResult, setDictationResult] = useState<DictationScoreResult | null>(null);

  // Vocab pack state
  const [selectedPackId, setSelectedPackId] = useState<string>(FALLBACK_VOCAB_PACKS[0].id);
  const [pushedVocabIds, setPushedVocabIds] = useState<Record<string, boolean>>({});
  const [packPushFeedback, setPackPushFeedback] = useState<string | null>(null);

  // Reading Practice state (75 questions)
  const [readingPartFilter, setReadingPartFilter] = useState<'all' | 5 | 6 | 7>('all');
  const [readingIdx, setReadingIdx] = useState(0);
  const [readingPicked, setReadingPicked] = useState<Record<string, number>>({});

  // Audio state
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState<string>('');
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [v3Snapshot, setV3Snapshot] = useState(() => loadProgressV3State());

  // Exam Catalog state (4 tests)
  const [selectedTestId, setSelectedTestId] = useState<string>(TOEIC_MINI_TEST_01.id);
  const [miniTestSession, setMiniTestSession] = useState<MiniTestSessionDraft | null>(() =>
    loadDraftForTest(FALLBACK_CATALOG[0])
  );
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [reviewWrong, setReviewWrong] = useState(false);
  const [iibcStrictMode, setIibcStrictMode] = useState(true);
  const [audioTierLabel, setAudioTierLabel] = useState<string>(() => toeicAudioController.lastPlanLabel);
  const [submitWarning, setSubmitWarning] = useState<string | null>(null);
  const submittedRef = useRef(false);
  const unmountedRef = useRef(false);

  // Lazy-load B1 data modules cleanly
  useEffect(() => {
    let active = true;
    Promise.allSettled([
      import('../../data/toeicPhaB1ListeningData'),
      import('../../data/toeicPhaB1VocabData'),
      import('../../data/toeicPhaB1TestsData'),
    ])
      .then(([listen, vocab, tests]) => {
        if (!active) return;
        setLoadFailed([listen, vocab, tests].some(result => result.status === 'rejected'));
        if (listen.status === 'fulfilled' && listen.value.TOEIC_B1_LISTENING_SETS.length > 0) {
          const listenMod = listen.value;
          setListeningSets(listenMod.TOEIC_B1_LISTENING_SETS);
          setSelectedSetId((prev) =>
            listenMod.TOEIC_B1_LISTENING_SETS.some((s) => s.id === prev)
              ? prev
              : listenMod.TOEIC_B1_LISTENING_SETS[0].id
          );
        }
        if (vocab.status === 'fulfilled' && vocab.value.TOEIC_B1_VOCAB_PACKS.length > 0) {
          const vocabMod = vocab.value;
          setPackPushFeedback(null);
          setVocabPacks(vocabMod.TOEIC_B1_VOCAB_PACKS);
          setSelectedPackId((prev) =>
            vocabMod.TOEIC_B1_VOCAB_PACKS.some((p) => p.id === prev)
              ? prev
              : vocabMod.TOEIC_B1_VOCAB_PACKS[0].id
          );
        }
        if (tests.status === 'fulfilled') {
          setReadingBank(tests.value.TOEIC_B1_READING_BANK);
          if (tests.value.TOEIC_MINI_TEST_CATALOG.length > 0) {
            setTestCatalog(tests.value.TOEIC_MINI_TEST_CATALOG);
          }
        }
        setB1Loaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (initialTabRequestKey === undefined) return;
    setStudioTab(initialTab);
  }, [initialTab, initialTabRequestKey]);

  useEffect(() => {
    if (!initialTestId || !b1Loaded) return;
    const target = testCatalog.find((t) => t.id === initialTestId);
    if (target) {
      setStudioTab('exam');
      if (target.id !== selectedTestId) {
        setAudioError(null);
        toeicAudioController.stop();
        submittedRef.current = false;
        setReviewWrong(false);
        setSelectedTestId(target.id);
        setMiniTestSession(loadDraftForTest(target));
        setV3Snapshot(loadProgressV3State());
      }
    }
    onConsumeInitialTestId?.();
  }, [initialTestId, b1Loaded, testCatalog, selectedTestId, onConsumeInitialTestId]);

  const filteredListeningSets = useMemo(() => {
    if (listeningPartFilter === 'all') return listeningSets;
    return listeningSets.filter((s) => s.part === listeningPartFilter);
  }, [listeningSets, listeningPartFilter]);

  const curSet = useMemo(
    () =>
      filteredListeningSets.find((s) => s.id === selectedSetId) ||
      filteredListeningSets[0] ||
      listeningSets[0],
    [filteredListeningSets, selectedSetId, listeningSets]
  );

  useEffect(() => {
    setShowTranscript(false);
    setDictationInput('');
    setDictationResult(null);
    if (studioTab === 'learn' || studioTab === 'dictation') {
      toeicAudioController.stop();
      setAudioError(null);
    }
  }, [curSet]);

  const cloze = useMemo(
    () => buildCloze(curSet.audioText, curSet.clozeKeywords),
    [curSet]
  );
  const dictationTarget = clozeMode ? cloze.target : curSet.audioText;
  const speechSupported = toeicAudioController.hasWebSpeechSupport();

  const activePack = useMemo(
    () => vocabPacks.find((p) => p.id === selectedPackId) || vocabPacks[0],
    [vocabPacks, selectedPackId]
  );

  const filteredReading = useMemo(() => {
    if (readingPartFilter === 'all') return readingBank;
    return readingBank.filter((q) => q.part === readingPartFilter);
  }, [readingBank, readingPartFilter]);

  const curReading = filteredReading[readingIdx] || filteredReading[0] || null;
  const solvedReadingCount = useMemo(
    () =>
      readingBank.filter(
        (q) => typeof readingPicked[q.id] === 'number' && readingPicked[q.id] === q.correctIndex
      ).length,
    [readingBank, readingPicked]
  );

  const activeTest = useMemo(
    () => testCatalog.find((t) => t.id === selectedTestId) || testCatalog[0],
    [testCatalog, selectedTestId]
  );

  // Single Audio Controller subscription + cleanup on unmount
  useEffect(() => {
    unmountedRef.current = false;
    const unsub = toeicAudioController.subscribe(() => {
      if (!unmountedRef.current) {
        setAudioPlaying(toeicAudioController.isPlaying);
        setAudioTierLabel(toeicAudioController.lastPlanLabel);
      }
    });

    const loadVoices = () => {
      const list = toeicAudioController.getEnglishVoices();
      setVoices(list);
      if (list.length > 0) {
        setSelectedVoiceUri((prev) =>
          list.some((v) => v.voiceURI === prev)
            ? prev
            : (list.find((v) => /^en[-_](US|GB)$/i.test(v.lang)) ?? list[0]).voiceURI
        );
      }
    };
    loadVoices();
    if (speechSupported) {
      window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    }

    return () => {
      unmountedRef.current = true;
      unsub();
      if (speechSupported) {
        window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
      }
      toeicAudioController.stop();
    };
  }, [speechSupported]);

  // Persist active Mini-Test session
  useEffect(() => {
    setDraftError(false);
    if (!miniTestSession) return;
    try {
      window.localStorage.setItem(draftKeyForTest(activeTest.id), JSON.stringify(miniTestSession));
    } catch {
      setDraftError(true);
    }
  }, [miniTestSession, activeTest.id]);

  // Keep deadline stable while reading latest answers on timeout (React 18/19.0-compatible ref pattern)
  const submitOnTimeoutRef = useRef<() => void>(() => {});
  submitOnTimeoutRef.current = () => handleSubmitMiniTest(true);
  useEffect(() => {
    if (!miniTestSession || miniTestSession.submitted) {
      setRemainingSeconds(0);
      return;
    }
    const tick = () => {
      const secs = secondsUntil(miniTestSession.endsAt);
      setRemainingSeconds(secs);
      if (secs === 0) {
        submitOnTimeoutRef.current();
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activeTest.id, miniTestSession?.endsAt, miniTestSession?.submitted]);

  const playSentence = (
    text: string,
    speed: number,
    audioUrl?: string,
    onFailure?: () => void,
    accentHint?: string
  ) => {
    setAudioError(null);
    const plan = toeicAudioController.play({
      text,
      audioUrl,
      accentHint,
      rate: speed,
      voiceURI: selectedVoiceUri || undefined,
      onError: (msg) => {
        setAudioError(msg);
        onFailure?.();
      },
    });
    setAudioTierLabel(plan.labelVi);
  };

  const handleSelectTestCatalog = (test: ToeicCatalogTest) => {
    if (test.id === selectedTestId) return;
    setAudioError(null);
    playSoftTap();
    toeicAudioController.stop();
    submittedRef.current = false;
    setReviewWrong(false);
    setSelectedTestId(test.id);
    setMiniTestSession(loadDraftForTest(test));
    setV3Snapshot(loadProgressV3State());
  };

  const dictationContext = {
    questionId: curSet.id,
    skillId: curSet.questions[0]?.skillId || `toeic.part${curSet.part}.dictation`,
    trapType: curSet.questions[0]?.trapType || 'listening-dictation',
    prompt: clozeMode
      ? `[Cloze] ${cloze.prompt}`
      : `[Dictation P${curSet.part}] ${curSet.title}`,
    wrongAnswer: dictationInput.trim(),
    correctAnswer: dictationTarget,
    explanation: `${curSet.translationVi} — Bẫy: ${curSet.paraphraseTrap}`,
  };

  const handleGradeDictation = () => {
    if (!dictationInput.trim() || dictationResult) return;
    const res = scoreDictationAnswer(dictationInput, dictationTarget);
    setDictationResult(res);
    const curState = loadProgressV3State();
    if (res.accuracyPercent >= 80) {
      playSuccessChime();
      if (clozeMode) return;
      const passed = Array.from(
        new Set([...curState.toeicAnalytics.dictationPassedIds, curSet.id])
      );
      const next = {
        ...curState,
        toeicAnalytics: {
          ...curState.toeicAnalytics,
          dictationPassedIds: passed,
        },
      };
      setProgressError(!saveProgressV3State(next));
      setV3Snapshot(next);
    } else {
      playSoftTap();
      const nextBank = upsertMistakeRecordV3(curState.mistakeBank, {
        subject: 'toeic',
        ...dictationContext,
      });
      const next = { ...curState, mistakeBank: nextBank };
      setProgressError(!saveProgressV3State(next));
      setV3Snapshot(next);
    }
  };

  const handleStartMiniTest = () => {
    if (miniTestSession && !miniTestSession.submitted) return;
    setAudioError(null);
    setSubmitWarning(null);
    playSoftTap();
    toeicAudioController.stop();
    submittedRef.current = false;
    setReviewWrong(false);
    setMiniTestSession({
      endsAt: Date.now() + activeTest.durationSeconds * 1000,
      answers: {},
      submitted: false,
    });
  };

  const handleSubmitMiniTest = (fromTimeout = false) => {
    if (!miniTestSession || miniTestSession.submitted || submittedRef.current) return;

    const scored = computeHonestToeicTestResult(activeTest.questions, miniTestSession.answers);
    if (!scored.canSubmit) {
      setSubmitWarning(
        'Anh cần chọn đáp án ít nhất 1 câu trước khi nộp bài vào lịch sử thi.'
      );
      if (fromTimeout) {
        toeicAudioController.stop();
        setMiniTestSession(null);
      }
      return;
    }

    setSubmitWarning(null);
    submittedRef.current = true;
    toeicAudioController.stop();

    const curState = loadProgressV3State();
    // The deadline remains stable across reloads and tabs for this attempt.
    const resultId = `${activeTest.id}-attempt-${miniTestSession.endsAt}`;
    if (curState.toeicAnalytics.miniTestHistory.some(result => result.id === resultId)) {
      setMiniTestSession({ ...miniTestSession, submitted: true });
      setV3Snapshot(curState);
      return;
    }
    let nextBank = curState.mistakeBank;

    for (const q of activeTest.questions) {
      const picked = miniTestSession.answers[q.id];
      const isRight = picked === q.correctIndex;
      if (typeof picked === 'number' && !isRight) {
        nextBank = upsertMistakeRecordV3(nextBank, {
          subject: 'toeic',
          questionId: q.id,
          skillId: q.skillId,
          trapType: q.trapType,
          prompt: q.prompt,
          wrongAnswer: q.options[picked] || 'Chưa chọn',
          correctAnswer: q.options[q.correctIndex],
          explanation: q.explanation,
        });
      }
    }

    const updatedSession: MiniTestSessionDraft = {
      ...miniTestSession,
      submitted: true,
    };
    setMiniTestSession(updatedSession);

    const withHistory = {
      ...curState,
      mistakeBank: nextBank,
      toeicAnalytics: {
        ...curState.toeicAnalytics,
        miniTestHistory: [
          {
            id: resultId,
            completedAt: new Date().toISOString(),
            durationSeconds: Math.max(
              0,
              activeTest.durationSeconds - secondsUntil(miniTestSession.endsAt)
            ),
            correctCount: scored.correctCount,
            totalCount: scored.totalCount,
            partBreakdown: scored.partBreakdown,
          },
          ...curState.toeicAnalytics.miniTestHistory,
        ].slice(0, 20),
      },
    };
    const nextV3 = recordStudyEvidence(withHistory, `toeic-test:${resultId}`);
    const saved = saveProgressV3State(nextV3);
    setProgressError(!saved);
    setV3Snapshot(nextV3);
    playSuccessChime();
  };

  const wrongQuestions = activeTest.questions.filter(
    (q) => miniTestSession?.answers[q.id] !== q.correctIndex
  );
  const latestMock = v3Snapshot.toeicAnalytics.miniTestHistory.find(
    result => result.id.startsWith(activeTest.id + '-')
  );
  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-5">
      {/* Studio Mode Switcher */}
      <div className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-2">
              <Headphones className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>TOEIC Listening &amp; Practice Studio (V3 Pha B1)</span>
            </h3>
            <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
              30 bài nghe 48 câu (Part 2 chuẩn 3 đáp án A/B/C, Part 3–4 ghép 3 câu/audio), 144 từ vựng (8 Pack SM-2), 75 câu Reading &amp; 4 đề Mini-Test.
            </p>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]">
            {(
              [
                { id: 'learn', label: '1. Learn Mode' },
                { id: 'dictation', label: '2. Dictation' },
                { id: 'reading', label: '3. Reading (75)' },
                { id: 'exam', label: '4. Exam Catalog' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playSoftTap();
                  toeicAudioController.stop();
                  setAudioError(null);
                  setStudioTab(tab.id);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  studioTab === tab.id
                    ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]'
                    : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Voice Selector & Audio Fallback Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Volume2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            {speechSupported && voices.length > 0 ? (
              <select
                value={selectedVoiceUri}
                onChange={(e) => setSelectedVoiceUri(e.target.value)}
                aria-label="Chọn giọng đọc tiếng Anh"
                className="max-w-[260px] px-2 py-1 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs text-[#1C1917] dark:text-[#F2EFE9]"
              >
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-[#6B655E] dark:text-[#9B958C]">
                Thiết bị chưa nạp sẵn giọng Web Speech tiếng Anh — hỗ trợ luyện qua Transcript/Audio khi có.
              </span>
            )}
          </div>

          {!b1Loaded && (
            <span className="text-[11px] text-emerald-700 dark:text-emerald-300">
              Đang nạp gói dữ liệu TOEIC B1...
            </span>
          )}

          {audioPlaying && (
            <button
              type="button"
              onClick={() => toeicAudioController.stop()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 text-[11px] font-semibold cursor-pointer"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>Dừng phát</span>
            </button>
          )}
        </div>

        {loadFailed && <p role="alert">Không tải được một số gói B1. Hãy kiểm tra kết nối và tải lại trang.</p>}
        {draftError && <p role="alert">Không thể lưu bài thi. Tải lại hoặc đổi đề có thể mất câu trả lời.</p>}
        {progressError && <p role="alert">Không thể lưu tiến độ. Hãy kiểm tra quyền lưu trữ và dung lượng.</p>}
        {audioError && (
          <div className="px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200 inline-flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{audioError}</span>
          </div>
        )}

        {/* TAB 1 & TAB 2: LEARN & DICTATION */}
        {(studioTab === 'learn' || studioTab === 'dictation') && (
          <div className="space-y-4">
            {/* Part Filter */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `Tất cả (${listeningSets.length} bài)` },
                  { id: 1, label: 'Part 1 (6)' },
                  { id: 2, label: 'Part 2 · 3 đáp án (15)' },
                  { id: 3, label: 'Part 3 · 3 câu/audio (5)' },
                  { id: 4, label: 'Part 4 · 3 câu/audio (4)' },
                ] as const
              ).map((pf) => (
                <button
                  key={String(pf.id)}
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    toeicAudioController.stop();
                    setAudioError(null);
                    setListeningPartFilter(pf.id);
                    const nextList =
                      pf.id === 'all'
                        ? listeningSets
                        : listeningSets.filter((s) => s.part === pf.id);
                    if (nextList[0]) {
                      setSelectedSetId(nextList[0].id);
                      setShowTranscript(false);
                      setDictationInput('');
                      setDictationResult(null);
                    }
                  }}
                  className={`px-3 py-1 rounded-full border text-[11px] font-semibold cursor-pointer ${
                    listeningPartFilter === pf.id
                      ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                      : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C]'
                  }`}
                >
                  {pf.label}
                </button>
              ))}
            </div>

            {/* Set selector pills */}
            <div className="flex flex-wrap items-center gap-1.5 max-h-28 overflow-y-auto pr-1">
              {filteredListeningSets.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    toeicAudioController.stop();
                    setAudioError(null);
                    setSelectedSetId(s.id);
                    setShowTranscript(false);
                    setDictationInput('');
                    setDictationResult(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer ${
                    curSet.id === s.id
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                      : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C]'
                  }`}
                >
                  P{s.part} · Bài {i + 1}
                  {s.questions.length > 1 ? ` (${s.questions.length} câu)` : ''}
                </button>
              ))}
            </div>

            <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    {curSet.title} · {curSet.accentHint} · {curSet.questions.length} câu hỏi
                  </span>
                  <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] mt-0.5">
                    {studioTab === 'learn'
                      ? curSet.questions.length > 1
                        ? 'Nghe 1 đoạn hội thoại/bài nói chung rồi trả lời cả 3 câu bên dưới:'
                        : curSet.questions[0]?.prompt
                      : 'Nghe và gõ lại nguyên văn / từ khóa vừa nghe:'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {([0.8, 1.0, 1.2] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setRate(spd)}
                      className={`px-2 py-1 rounded-md border text-[11px] font-mono cursor-pointer ${
                        rate === spd
                          ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                          : 'border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E]'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      playSentence(curSet.audioText, rate, curSet.audioUrl, undefined, curSet.accentHint)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Phát đoạn nghe</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                <span>Nguồn phát: <strong className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">{audioTierLabel}</strong></span>
              </div>

              {curSet.part === 1 && (() => {
                const scene = resolveToeicPart1Scene(curSet.id, curSet.audioText);
                return (
                  <figure className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-3 space-y-1.5">
                    <img
                      src={scene.svgDataUri}
                      alt={scene.altVi}
                      className="w-full max-w-md mx-auto h-44 object-contain rounded-lg"
                    />
                    <figcaption className="text-[11px] text-center text-[#6B655E] dark:text-[#9B958C]">
                      Tranh minh họa Part 1 · {scene.titleVi}
                    </figcaption>
                  </figure>
                );
              })()}

              {studioTab === 'learn' ? (
                <div className="space-y-4">
                  {curSet.questions.map((qItem, qIdx) => {
                    const pickedVal = learnPickedByQ[qItem.id] ?? null;
                    const qContext = (ans: number) => ({
                      questionId: qItem.id,
                      skillId: qItem.skillId,
                      trapType: qItem.trapType,
                      prompt: `[Listening P${curSet.part}] ${curSet.audioText} | ${qItem.prompt}`,
                      wrongAnswer: qItem.options[ans] ?? 'Chưa chọn',
                      correctAnswer: qItem.options[qItem.correctIndex],
                      explanation: qItem.explanation,
                    });
                    const shuffledListen = shuffleAssessmentQuestion(
                      normalizeLegacyQuestion({
                        id: qItem.id,
                        source: 'toeic_listening',
                        prompt: qItem.prompt,
                        options: qItem.options,
                        correctIndex: qItem.correctIndex,
                        explanation: qItem.explanation,
                        part: curSet.part,
                        preserveOptionOrder: curSet.part === 1 || curSet.part === 2,
                      }),
                      `toeic-listen::${curSet.id}`
                    );
                    return (
                      <div
                        key={qItem.id}
                        className="p-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-2.5"
                      >
                        {curSet.questions.length > 1 && (
                          <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                            Câu {qIdx + 1}/{curSet.questions.length}: {qItem.prompt}
                          </p>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {shuffledListen.orderedOptions.map((optItem, displayIdx) => {
                            const origIdx = getOriginalOptionIndex(optItem.id);
                            const picked = pickedVal === origIdx;
                            const isRight = origIdx === qItem.correctIndex;
                            return (
                              <button
                                key={optItem.id}
                                type="button"
                                onClick={() => {
                                  setLearnPickedByQ((prev) => ({ ...prev, [qItem.id]: origIdx }));
                                  if (isRight) {
                                    playSuccessChime();
                                  } else {
                                    playSoftTap();
                                    const cur = loadProgressV3State();
                                    const nextBank = upsertMistakeRecordV3(cur.mistakeBank, {
                                      subject: 'toeic',
                                      ...qContext(origIdx),
                                    });
                                    const next = { ...cur, mistakeBank: nextBank };
                                    setProgressError(!saveProgressV3State(next));
                                    setV3Snapshot(next);
                                  }
                                }}
                                className={`p-2.5 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                                  pickedVal !== null
                                    ? isRight
                                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100 font-medium'
                                      : picked
                                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
                                        : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] opacity-70'
                                    : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] hover:border-emerald-400'
                                }`}
                              >
                                {String.fromCharCode(65 + displayIdx)}. {optItem.text}
                              </button>
                            );
                          })}
                        </div>
                        {pickedVal !== null && (
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534E] dark:text-[#C7C2BA]">
                            <span>💡 {qItem.explanation}</span>
                            {pickedVal !== qItem.correctIndex && (
                              <AskTrapButton
                                onAsk={() => onAskTutor(buildTrapPrompt(qContext(pickedVal)))}
                              />
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => setShowTranscript((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
                  >
                    {showTranscript ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {showTranscript
                        ? 'Ẩn Transcript & Bẫy Paraphrase'
                        : 'Hiện Transcript & Bẫy Paraphrase'}
                    </span>
                  </button>

                  {showTranscript && (
                    <div className="p-3 rounded-lg border border-indigo-200 dark:border-indigo-800/60 bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-1.5 text-xs">
                      <p className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        “{curSet.audioText}”
                      </p>
                      <p className="text-[#57534E] dark:text-[#C7C2BA]">
                        Dịch: {curSet.translationVi}
                      </p>
                      <p className="text-amber-800 dark:text-amber-300 font-medium">
                        🎯 {curSet.paraphraseTrap}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {[true, false].map((guided) => (
                      <button
                        type="button"
                        key={String(guided)}
                        aria-pressed={guided === clozeMode}
                        className="rounded-lg border px-3 py-2 text-xs aria-pressed:bg-emerald-700 aria-pressed:text-white cursor-pointer"
                        onClick={() => {
                          if (guided === clozeMode) return;
                          setClozeMode(guided);
                          setDictationInput('');
                          setDictationResult(null);
                        }}
                      >
                        {guided ? 'Cloze Dictation · Điền từ khóa' : 'Gõ cả câu'}
                      </button>
                    ))}
                  </div>
                  {clozeMode && (
                    <div className="space-y-1 text-sm">
                      <p lang="en">{cloze.prompt}</p>
                      <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                        Nghe rồi gõ {cloze.count} từ còn thiếu theo thứ tự, cách nhau bằng dấu cách.
                      </p>
                    </div>
                  )}
                  <textarea
                    maxLength={500}
                    aria-label={clozeMode ? 'Điền các từ còn thiếu' : 'Gõ cả câu vừa nghe'}
                    rows={2}
                    value={dictationInput}
                    onChange={(e) => {
                      setDictationInput(e.target.value);
                      setDictationResult(null);
                    }}
                    placeholder={
                      clozeMode
                        ? 'Nhập các từ khóa…'
                        : 'Gõ cả câu, có thể bỏ qua dấu câu và chữ hoa…'
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={!dictationInput.trim() || Boolean(dictationResult)}
                      onClick={handleGradeDictation}
                      className="px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Chấm Dictation
                    </button>
                  </div>

                  {dictationResult && (
                    <div className="p-3 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-2 text-xs">
                      <p className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        Khớp đúng theo thứ tự: {dictationResult.matchedCount}/
                        {dictationResult.totalWords} từ ({dictationResult.accuracyPercent}%)
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {dictationResult.tokenStatuses.map((tok, tIdx) => (
                          <span
                            key={tIdx}
                            className={`px-1.5 py-0.5 rounded font-mono text-[11px] ${
                              tok.hit
                                ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'
                                : 'bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200 underline'
                            }`}
                          >
                            {tok.word}
                          </span>
                        ))}
                      </div>
                      <p className="text-[#57534E] dark:text-[#C7C2BA]">
                        Dịch: {curSet.translationVi}
                      </p>
                      <AskTrapButton
                        onAsk={() => onAskTutor(buildTrapPrompt(dictationContext))}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 8 Vocab Packs (144 words) -> Direct SM-2 (never pollutes Mistake Bank) */}
            <div className="space-y-3 pt-2 border-t border-[#EFECE6] dark:border-[#2A2825]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    Kho {vocabPacks.length} Pack Từ vựng TOEIC ({vocabPacks.reduce((s, p) => s + p.words.length, 0)} từ) · Đẩy thẳng vào SM-2
                  </p>
                  <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                    {activePack.subtitle}
                  </p>
                </div>
                {onPushVocabPackToSm2 && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = onPushVocabPackToSm2(activePack.words, activePack.title);
                      if (res) {
                        setPackPushFeedback(
                          `Đã đồng bộ ${activePack.title}: +${res.added} thẻ mới (${res.skippedDuplicates} đã có trong SM-2).`
                        );
                      } else {
                        setPackPushFeedback(
                          `Đã đồng bộ ${activePack.words.length} từ của ${activePack.title} sang SM-2!`
                        );
                      }
                      const nextFlags: Record<string, boolean> = {};
                      for (const w of activePack.words) nextFlags[w.id] = true;
                      setPushedVocabIds((prev) => ({ ...prev, ...nextFlags }));
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>+ Đẩy cả {activePack.words.length} từ vào SM-2</span>
                  </button>
                )}
              </div>

              {packPushFeedback && (
                <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  ✓ {packPushFeedback}
                </p>
              )}

              <div className="flex flex-wrap gap-1.5">
                {vocabPacks.map((pack) => (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setSelectedPackId(pack.id);
                      setPackPushFeedback(null);
                    }}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                      activePack.id === pack.id
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 font-semibold'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C]'
                    }`}
                  >
                    Pack {pack.order}: {pack.topic} ({pack.words.length})
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {activePack.words.map((v) => {
                  const pushed = Boolean(pushedVocabIds[v.id]);
                  return (
                    <div
                      key={v.id}
                      className="p-2.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          {v.word}
                        </span>
                        <button
                          type="button"
                          onClick={() => playSentence(`${v.word}. ${v.example}`, 0.95)}
                          className="p-1 rounded text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/60 cursor-pointer"
                          title="Nghe phát âm & câu ví dụ"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-[10.5px] font-mono text-[#6B655E] dark:text-[#9B958C]">
                        {v.ipa}
                      </p>
                      <p className="text-[11px] text-[#292524] dark:text-[#E5E0D8]">
                        {v.meaningVi}
                      </p>
                      {onPushVocabToSm2 && (
                        <button
                          type="button"
                          onClick={() => {
                            playSoftTap();
                            onPushVocabToSm2(v);
                            setPushedVocabIds((prev) => ({ ...prev, [v.id]: true }));
                          }}
                          className="mt-1 inline-flex items-center gap-1 text-[10.5px] font-semibold text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
                        >
                          <Layers className="w-3 h-3" />
                          <span>{pushed ? 'Đã thêm vào SM-2 ✓' : '+ Đẩy sang SM-2'}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: READING PRACTICE BANK (75 QUESTIONS) */}
        {studioTab === 'reading' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: `Tất cả (${readingBank.length} câu)` },
                    { id: 5, label: 'Part 5 · Từ loại & Ngữ pháp (35)' },
                    { id: 6, label: 'Part 6 · Điền đoạn văn (20)' },
                    { id: 7, label: 'Part 7 · Đọc hiểu đơn/kép (20)' },
                  ] as const
                ).map((rf) => (
                  <button
                    key={String(rf.id)}
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setReadingPartFilter(rf.id);
                      setReadingIdx(0);
                    }}
                    className={`px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer ${
                      readingPartFilter === rf.id
                        ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C]'
                    }`}
                  >
                    {rf.label}
                  </button>
                ))}
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Đã làm đúng: {solvedReadingCount}/{readingBank.length}</span>
              </span>
            </div>

            {!curReading ? (
              <div className="p-6 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] text-xs text-[#6B655E]">
                {b1Loaded ? 'Ngân hàng Reading chưa khả dụng.' : 'Đang nạp ngân hàng 75 câu Reading...'}
              </div>
            ) : (
              <div className="space-y-3">
                {/* Question grid jumper */}
                <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto pr-1">
                  {filteredReading.map((rq, idx) => {
                    const ans = readingPicked[rq.id];
                    const hasAns = typeof ans === 'number';
                    const right = hasAns && ans === rq.correctIndex;
                    return (
                      <button
                        key={rq.id}
                        type="button"
                        onClick={() => setReadingIdx(idx)}
                        className={`min-w-[2.1rem] px-2 py-1 rounded border text-[11px] font-mono cursor-pointer ${
                          idx === readingIdx
                            ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                            : hasAns
                              ? right
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                                : 'border-rose-400 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
                              : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E]'
                        }`}
                      >
                        P{rq.part}#{idx + 1}
                      </button>
                    );
                  })}
                </div>

                <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                      Câu {readingIdx + 1}/{filteredReading.length} · Part {curReading.part}
                      {curReading.passageTitle ? ` · ${curReading.passageTitle}` : ''}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={readingIdx === 0}
                        onClick={() => setReadingIdx((i) => Math.max(0, i - 1))}
                        className="px-2.5 py-1 rounded border border-[#E6E2DA] dark:border-[#2D2B28] disabled:opacity-40 cursor-pointer"
                      >
                        ← Câu trước
                      </button>
                      <button
                        type="button"
                        disabled={readingIdx >= filteredReading.length - 1}
                        onClick={() =>
                          setReadingIdx((i) => Math.min(filteredReading.length - 1, i + 1))
                        }
                        className="px-2.5 py-1 rounded border border-[#E6E2DA] dark:border-[#2D2B28] disabled:opacity-40 cursor-pointer"
                      >
                        Câu tiếp →
                      </button>
                    </div>
                  </div>

                  {curReading.passage && (
                    <div className="p-3 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] whitespace-pre-line leading-relaxed text-[#292524] dark:text-[#E5E0D8]">
                      {curReading.passage}
                    </div>
                  )}

                  <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    {curReading.prompt}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {shuffleAssessmentQuestion(
                      normalizeLegacyQuestion({
                        id: curReading.id,
                        source: 'toeic_reading',
                        prompt: curReading.prompt,
                        options: curReading.options,
                        correctIndex: curReading.correctIndex,
                        explanation: curReading.explanation,
                        part: curReading.part,
                      }),
                      `toeic-reading::${curReading.id}`
                    ).orderedOptions.map((optItem, displayIdx) => {
                      const origIdx = getOriginalOptionIndex(optItem.id);
                      const picked = readingPicked[curReading.id];
                      const hasAns = typeof picked === 'number';
                      const isRight = origIdx === curReading.correctIndex;
                      return (
                        <button
                          key={optItem.id}
                          type="button"
                          onClick={() => {
                            setReadingPicked((prev) => ({ ...prev, [curReading.id]: origIdx }));
                            if (isRight) {
                              playSuccessChime();
                            } else {
                              playSoftTap();
                              const cur = loadProgressV3State();
                              const nextBank = upsertMistakeRecordV3(cur.mistakeBank, {
                                subject: 'toeic',
                                questionId: curReading.id,
                                skillId: curReading.skillId,
                                trapType: curReading.trapType,
                                prompt: curReading.prompt,
                                wrongAnswer: optItem.text,
                                correctAnswer: curReading.options[curReading.correctIndex],
                                explanation: curReading.explanation,
                              });
                              const next = { ...cur, mistakeBank: nextBank };
                              setProgressError(!saveProgressV3State(next));
                              setV3Snapshot(next);
                            }
                          }}
                          className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                            hasAns
                              ? isRight
                                ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100 font-semibold'
                                : picked === origIdx
                                  ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
                                  : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] opacity-70'
                              : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] hover:border-emerald-400'
                          }`}
                        >
                          {String.fromCharCode(65 + displayIdx)}. {optItem.text}
                        </button>
                      );
                    })}
                  </div>

                  {typeof readingPicked[curReading.id] === 'number' && (
                    <div className="p-3 rounded-lg border border-emerald-200 dark:border-emerald-800/60 bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[#292524] dark:text-[#E5E0D8]">
                        💡 {curReading.explanation}
                      </span>
                      {readingPicked[curReading.id] !== curReading.correctIndex && (
                        <AskTrapButton
                          onAsk={() =>
                            onAskTutor(
                              buildTrapPrompt({
                                questionId: curReading.id,
                                skillId: curReading.skillId,
                                trapType: curReading.trapType,
                                prompt: [curReading.passage, curReading.prompt]
                                  .filter(Boolean)
                                  .join('\n'),
                                wrongAnswer: curReading.options[readingPicked[curReading.id]],
                                correctAnswer: curReading.options[curReading.correctIndex],
                                explanation: curReading.explanation,
                              })
                            )
                          }
                        />
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: EXAM CATALOG (4 TESTS: 14q + 28q + 28q + 40q) & 7-PART RADAR */}
        {studioTab === 'exam' && (
          <div className="space-y-4">
            {/* Catalog selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {testCatalog.map((t) => {
                const active = t.id === activeTest.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSelectTestCatalog(t)}
                    className={`p-3 rounded-xl border text-left space-y-1 transition-colors cursor-pointer ${
                      active
                        ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/30'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] hover:border-emerald-400'
                    }`}
                  >
                    <span className="inline-block px-2 py-0.5 rounded-full bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-[10px] font-semibold">
                      {t.badge}
                    </span>
                    <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] line-clamp-2">
                      {t.title}
                    </p>
                    <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] line-clamp-2">
                      {Math.round(t.durationSeconds / 60)} phút · {t.questions.length} câu
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                  <span>{activeTest.title}</span>
                </p>
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                  {activeTest.subtitle} — Exam Mode khóa 1.0x, ẩn Transcript và giữ hạn nộp qua reload.
                </p>
                <label className="mt-1 inline-flex items-center gap-2 text-xs text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={iibcStrictMode}
                    onChange={(e) => setIibcStrictMode(e.target.checked)}
                    className="rounded border-[#C8C2B8]"
                  />
                  <span>Thi thật IIBC (Ẩn chữ câu hỏi Part 2 & đáp án Part 1–2 trước khi nộp)</span>
                </label>
              </div>
              <div className="flex items-center gap-2">
                {miniTestSession && !miniTestSession.submitted && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-xs font-mono font-semibold text-amber-900 dark:text-amber-200 tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{formatTime(remainingSeconds)}</span>
                  </span>
                )}
                <button
                  type="button"
                  disabled={Boolean(miniTestSession && !miniTestSession.submitted)}
                  onClick={handleStartMiniTest}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>
                    {miniTestSession
                      ? (miniTestSession.submitted ? 'Làm lượt mới' : 'Đang làm bài')
                      : `Bắt đầu (${Math.round(activeTest.durationSeconds / 60)}p)`}
                  </span>
                </button>
              </div>
            </div>

            {submitWarning && (
              <div
                role="alert"
                className="px-3 py-2 rounded-xl border border-amber-300/90 dark:border-amber-800/70 bg-amber-50/85 dark:bg-amber-950/35 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{submitWarning}</span>
              </div>
            )}
            {!latestMock && !miniTestSession && (
              <p className="text-sm">
                Chọn đề phía trên và bấm Bắt đầu để mở Radar 7 Part thực tế nhé!
              </p>
            )}
            {latestMock && (
              <div className="p-3.5 rounded-xl border border-emerald-300/80 dark:border-emerald-800/60 bg-emerald-50/45 dark:bg-emerald-950/20 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-emerald-950 dark:text-emerald-100">
                    Kết quả gần nhất của đề này: {latestMock.correctCount}/{latestMock.totalCount} câu (
                    {Math.round(
                      (latestMock.correctCount / Math.max(1, latestMock.totalCount)) * 100
                    )}
                    %)
                  </span>
                  <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                    Tỷ lệ % đúng thật theo từng Part (không nội suy điểm giả)
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 7].map((partNum) => {
                    const stat = latestMock.partBreakdown?.[partNum];
                    const hasData = stat && stat.total > 0;
                    const pct = hasData ? Math.round((stat.correct / stat.total) * 100) : null;
                    return (
                      <div
                        key={partNum}
                        className="px-2.5 py-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-center space-y-1"
                      >
                        <p className="text-[10.5px] font-semibold text-[#6B655E] dark:text-[#9B958C]">
                          Part {partNum}
                        </p>
                        <p
                          className={`text-sm font-mono font-semibold tabular-nums ${
                            pct === null
                              ? 'text-[#9B958C]'
                              : pct >= 80
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : pct >= 60
                                  ? 'text-amber-700 dark:text-amber-300'
                                  : 'text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {pct === null ? '—' : `${pct}%`}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {miniTestSession?.submitted &&
              (reviewWrong ? (
                <button
                  type="button"
                  onClick={() => setReviewWrong(false)}
                  className="text-xs underline cursor-pointer"
                >
                  Xem lại toàn bộ bài
                </button>
              ) : (
                wrongQuestions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setReviewWrong(true)}
                    className="rounded-lg bg-emerald-700 text-white text-xs font-semibold px-3 py-2 cursor-pointer"
                  >
                    Ôn nhanh {wrongQuestions.length} câu sai ở lượt này
                  </button>
                )
              ))}

            {/* Questions List when test is active */}
            {miniTestSession && (
              <div className="space-y-3">
                {activeTest.questions.map((q, qIdx) => {
                  const picked = miniTestSession.answers[q.id];
                  const playKey = q.audioGroupId || q.id;
                  const lockedAudio = !miniTestSession.submitted && miniTestSession.played?.[playKey];
                  const examAudioText =
                    iibcStrictMode && (q.part === 1 || q.part === 2)
                      ? buildIibcExamAudioScript({
                          part: q.part,
                          prompt: q.prompt,
                          options: q.options,
                          audioOptionsEn: q.audioOptionsEn,
                          script: q.audioText,
                        })
                      : q.audioText || '';
                  if (reviewWrong && picked === q.correctIndex) return null;
                  return (
                    <div
                      key={q.id}
                      className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          Câu {qIdx + 1} · Part {q.part}
                          {q.part === 2 ? ' (3 đáp án A/B/C)' : ''}
                          {q.audioGroupId ? ' · Nhóm nghe chung' : ''}
                        </span>
                        {examAudioText && (
                          <button
                            type="button"
                            disabled={lockedAudio || (!miniTestSession.submitted && audioPlaying)}
                            onClick={() => {
                              const markPlayed = (played: boolean) => {
                                setMiniTestSession((prev) =>
                                  prev && !prev.submitted
                                    ? { ...prev, played: { ...prev.played, [playKey]: played } }
                                    : prev
                                );
                              };
                              markPlayed(true);
                              playSentence(examAudioText, 1.0, undefined, () =>
                                markPlayed(false)
                              );
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 text-white text-[11px] font-semibold disabled:opacity-45 cursor-pointer"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>
                              {lockedAudio ? 'Đã nghe (1.0x Exam)' : 'Nghe 1 lần (1.0x)'}
                            </span>
                          </button>
                        )}
                      </div>

                      {q.part === 1 && (() => {
                        const scene = resolveToeicPart1Scene(q.id, q.audioText);
                        return (
                          <figure className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-2.5 space-y-1">
                            <img
                              src={scene.svgDataUri}
                              alt={scene.altVi}
                              className="w-full max-w-sm mx-auto h-36 object-contain rounded"
                            />
                            <figcaption className="text-[10.5px] text-center text-[#6B655E] dark:text-[#9B958C]">
                              Tranh Part 1 · {scene.titleVi}
                            </figcaption>
                          </figure>
                        );
                      })()}

                      {q.passage && (
                        <p className="p-2.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#292524] dark:text-[#E5E0D8] whitespace-pre-line leading-relaxed">
                          {q.passage}
                        </p>
                      )}
                      <p className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                        {formatIibcMaskedPrompt(
                          q.part,
                          iibcStrictMode,
                          miniTestSession.submitted,
                          q.prompt
                        )}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {shuffleAssessmentQuestion(
                          normalizeLegacyQuestion({
                            id: q.id,
                            source: 'toeic_test',
                            prompt: q.prompt,
                            options: q.options,
                            correctIndex: q.correctIndex,
                            explanation: q.explanation,
                            part: q.part,
                            testId: activeTest.id,
                            preserveOptionOrder: q.part === 1 || q.part === 2,
                          }),
                          `toeic-exam::${activeTest.id}::${miniTestSession.endsAt}`
                        ).orderedOptions.map((optItem, displayIdx) => {
                          const origIdx = getOriginalOptionIndex(optItem.id);
                          const selected = picked === origIdx;
                          const isRight = origIdx === q.correctIndex;
                          const showStatus = miniTestSession.submitted;
                          return (
                            <button
                              key={optItem.id}
                              type="button"
                              disabled={miniTestSession.submitted}
                              onClick={() => {
                                setSubmitWarning(null);
                                setMiniTestSession((prev) =>
                                  prev && !prev.submitted && Date.now() < prev.endsAt
                                    ? { ...prev, answers: { ...prev.answers, [q.id]: origIdx } }
                                    : prev
                                );
                              }}
                              className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                                showStatus
                                  ? isRight
                                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100 font-semibold'
                                    : selected
                                      ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100'
                                      : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] opacity-70'
                                  : selected
                                    ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                                    : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]'
                              }`}
                            >
                              {formatIibcMaskedOptionLabel(
                                displayIdx,
                                q.part,
                                iibcStrictMode,
                                miniTestSession.submitted,
                                optItem.text
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {miniTestSession.submitted && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[11px] text-[#57534E] dark:text-[#C7C2BA] inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>{q.explanation}</span>
                          </p>
                          <AskTrapButton
                            onAsk={() =>
                              onAskTutor(
                                buildTrapPrompt({
                                  questionId: q.id,
                                  skillId: q.skillId,
                                  trapType: q.trapType,
                                  prompt: [q.audioText, q.passage, q.prompt]
                                    .filter(Boolean)
                                    .join(' '),
                                  wrongAnswer: q.options[picked] ?? 'Chưa chọn',
                                  correctAnswer: q.options[q.correctIndex],
                                  explanation: q.explanation,
                                })
                              )
                            }
                          />
                        </div>
                      )}
                    </div>
                  );
                })}

                {!miniTestSession.submitted && (
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    {submitWarning && (
                      <span className="text-xs text-amber-700 dark:text-amber-300 font-medium">
                        {submitWarning}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleSubmitMiniTest(false)}
                      className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
                    >
                      Nộp bài &amp; Cập nhật Radar
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

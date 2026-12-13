import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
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
import {
  scoreDictationAnswer,
  toeicAudioController,
} from '../../utils/toeicAudioAndDictation';
import {
  loadProgressV3State,
  saveProgressV3State,
  upsertMistakeRecordV3,
} from '../../utils/progressV3Storage';
import { playSoftTap, playSuccessChime } from '../../utils/audio';

type StudioTab = 'learn' | 'dictation' | 'exam';

const MINITEST_DRAFT_KEY = 'scholaros_toeic_minitest_01_v3';

interface MiniTestSessionDraft {
  endsAt: number;
  answers: Record<string, number>;
  submitted: boolean;
}

export interface ToeicListeningStudioProps {
  onPushVocabToSm2?: (item: ToeicVocabFoundationItem) => void;
  onSyncMistakesToSm2?: () => void;
}

export const ToeicListeningStudio: React.FC<ToeicListeningStudioProps> = ({
  onPushVocabToSm2,
}) => {
  const [studioTab, setStudioTab] = useState<StudioTab>('learn');
  const [drillIdx, setDrillIdx] = useState(0);
  const [rate, setRate] = useState<0.8 | 1.0 | 1.2>(1.0);
  const [showTranscript, setShowTranscript] = useState(false);
  const [learnPicked, setLearnPicked] = useState<number | null>(null);
  const [dictationInput, setDictationInput] = useState('');
  const [dictationGraded, setDictationGraded] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState<string>('');
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [pushedVocabIds, setPushedVocabIds] = useState<Record<string, boolean>>({});
  const [v3Snapshot, setV3Snapshot] = useState(() => loadProgressV3State());

  // Exam Mini-Test state (persisted endsAt survives reload)
  const [miniTestSession, setMiniTestSession] = useState<MiniTestSessionDraft | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(MINITEST_DRAFT_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as MiniTestSessionDraft;
    } catch {
      return null;
    }
  });
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [examAudioLockedPlayed, setExamAudioLockedPlayed] = useState<Record<string, boolean>>({});
  const unmountedRef = useRef(false);

  const curDrill = TOEIC_LISTENING_DRILLS[drillIdx] || TOEIC_LISTENING_DRILLS[0];
  const speechSupported = toeicAudioController.hasWebSpeechSupport();

  // Single Audio Controller subscription + cleanup on unmount
  useEffect(() => {
    unmountedRef.current = false;
    const unsub = toeicAudioController.subscribe(() => {
      if (!unmountedRef.current) {
        setAudioPlaying(toeicAudioController.isPlaying);
      }
    });

    const loadVoices = () => {
      const list = toeicAudioController.getEnglishVoices();
      setVoices(list);
      if (list.length > 0) {
        setSelectedVoiceUri((prev) => prev || list[0].voiceURI);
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

  // Persist Mini-Test session
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (miniTestSession) {
        window.localStorage.setItem(MINITEST_DRAFT_KEY, JSON.stringify(miniTestSession));
      } else {
        window.localStorage.removeItem(MINITEST_DRAFT_KEY);
      }
    } catch {
      // Ignore quota
    }
  }, [miniTestSession]);

  // Countdown tick based on absolute endsAt
  useEffect(() => {
    if (!miniTestSession || miniTestSession.submitted) {
      setRemainingSeconds(0);
      return;
    }
    const tick = () => {
      const secs = Math.max(0, Math.floor((miniTestSession.endsAt - Date.now()) / 1000));
      setRemainingSeconds(secs);
      if (secs === 0) {
        handleSubmitMiniTest();
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [miniTestSession?.endsAt, miniTestSession?.submitted]);

  const playSentence = (text: string, speed: number, audioUrl?: string) => {
    setAudioError(null);
    toeicAudioController.play({
      text,
      audioUrl,
      rate: speed,
      voiceURI: selectedVoiceUri || undefined,
      onError: (msg) => setAudioError(msg),
    });
  };

  const dictationResult = useMemo(() => {
    if (!dictationGraded) return null;
    return scoreDictationAnswer(dictationInput, curDrill.audioText);
  }, [curDrill.audioText, dictationGraded, dictationInput]);

  const handleGradeDictation = () => {
    if (!dictationInput.trim()) return;
    const res = scoreDictationAnswer(dictationInput, curDrill.audioText);
    setDictationGraded(true);
    const curState = loadProgressV3State();
    if (res.accuracyPercent >= 80) {
      playSuccessChime();
      const passed = Array.from(
        new Set([...curState.toeicAnalytics.dictationPassedIds, curDrill.id])
      );
      const next = {
        ...curState,
        toeicAnalytics: {
          ...curState.toeicAnalytics,
          dictationPassedIds: passed,
        },
      };
      saveProgressV3State(next);
      setV3Snapshot(next);
    } else {
      playSoftTap();
      const nextBank = upsertMistakeRecordV3(curState.mistakeBank, {
        subject: 'toeic',
        questionId: curDrill.id,
        skillId: curDrill.skillId,
        trapType: curDrill.trapType,
        prompt: `[Dictation P${curDrill.part}] ${curDrill.title}`,
        wrongAnswer: dictationInput.trim(),
        correctAnswer: curDrill.audioText,
        explanation: `${curDrill.translationVi} — Bẫy: ${curDrill.paraphraseTrap}`,
      });
      const next = { ...curState, mistakeBank: nextBank };
      saveProgressV3State(next);
      setV3Snapshot(next);
    }
  };

  const handleStartMiniTest = () => {
    playSoftTap();
    toeicAudioController.stop();
    setExamAudioLockedPlayed({});
    setMiniTestSession({
      endsAt: Date.now() + TOEIC_MINI_TEST_01.durationSeconds * 1000,
      answers: {},
      submitted: false,
    });
  };

  const handleSubmitMiniTest = () => {
    if (!miniTestSession || miniTestSession.submitted) return;
    toeicAudioController.stop();

    const partBreakdown: Record<number, { correct: number; total: number }> = {};
    let correctCount = 0;
    const curState = loadProgressV3State();
    let nextBank = curState.mistakeBank;

    for (const q of TOEIC_MINI_TEST_01.questions) {
      const picked = miniTestSession.answers[q.id];
      const isRight = picked === q.correctIndex;
      if (isRight) correctCount += 1;
      if (typeof picked === 'number') {
        if (!partBreakdown[q.part]) {
          partBreakdown[q.part] = { correct: 0, total: 0 };
        }
        partBreakdown[q.part].total += 1;
        if (isRight) partBreakdown[q.part].correct += 1;

        if (!isRight) {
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
    }

    const updatedSession: MiniTestSessionDraft = {
      ...miniTestSession,
      submitted: true,
    };
    setMiniTestSession(updatedSession);

    const nextV3 = {
      ...curState,
      mistakeBank: nextBank,
      toeicAnalytics: {
        ...curState.toeicAnalytics,
        miniTestHistory: [
          {
            id: `mt-${Date.now()}`,
            completedAt: new Date().toISOString(),
            durationSeconds: TOEIC_MINI_TEST_01.durationSeconds - remainingSeconds,
            correctCount,
            totalCount: TOEIC_MINI_TEST_01.questions.length,
            partBreakdown,
          },
          ...curState.toeicAnalytics.miniTestHistory,
        ].slice(0, 20),
      },
    };
    saveProgressV3State(nextV3);
    setV3Snapshot(nextV3);
    playSuccessChime();
  };

  const latestMock = v3Snapshot.toeicAnalytics.miniTestHistory[0] || null;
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
              <span>TOEIC Listening Studio &amp; Mini-Test (V3)</span>
            </h3>
            <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
              Tách riêng 3 chế độ: Học chậm soi bẫy · Chép chính tả Dictation · Thi thử bấm giờ &amp; Radar 7 Part (N/A khi chưa làm).
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]">
            {(
              [
                { id: 'learn', label: '1. Learn Mode' },
                { id: 'dictation', label: '2. Dictation' },
                { id: 'exam', label: '3. Exam & Mini-Test' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playSoftTap();
                  toeicAudioController.stop();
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
                {voices.slice(0, 12).map((v) => (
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

        {audioError && (
          <div className="px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200 inline-flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{audioError}</span>
          </div>
        )}

        {/* TAB 1 & TAB 2: LEARN & DICTATION */}
        {(studioTab === 'learn' || studioTab === 'dictation') && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {TOEIC_LISTENING_DRILLS.map((d, i) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    toeicAudioController.stop();
                    setDrillIdx(i);
                    setLearnPicked(null);
                    setShowTranscript(false);
                    setDictationInput('');
                    setDictationGraded(false);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                    drillIdx === i
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                      : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C]'
                  }`}
                >
                  Part {d.part} · Câu {i + 1}
                </button>
              ))}
            </div>

            <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    {curDrill.title} · {curDrill.accentHint}
                  </span>
                  <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] mt-0.5">
                    {studioTab === 'learn' ? curDrill.question : 'Nghe và gõ lại nguyên văn câu tiếng Anh:'}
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
                    onClick={() => playSentence(curDrill.audioText, rate, curDrill.audioUrl)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Phát câu nghe</span>
                  </button>
                </div>
              </div>

              {studioTab === 'learn' ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {curDrill.options.map((opt, idx) => {
                      const picked = learnPicked === idx;
                      const isRight = idx === curDrill.correctIndex;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setLearnPicked(idx);
                            if (isRight) {
                              playSuccessChime();
                            } else {
                              playSoftTap();
                              const cur = loadProgressV3State();
                              const nextBank = upsertMistakeRecordV3(cur.mistakeBank, {
                                subject: 'toeic',
                                questionId: curDrill.id,
                                skillId: curDrill.skillId,
                                trapType: curDrill.trapType,
                                prompt: `[Listening P${curDrill.part}] ${curDrill.question}`,
                                wrongAnswer: opt,
                                correctAnswer: curDrill.options[curDrill.correctIndex],
                                explanation: curDrill.paraphraseTrap,
                              });
                              const next = { ...cur, mistakeBank: nextBank };
                              saveProgressV3State(next);
                              setV3Snapshot(next);
                            }
                          }}
                          className={`px-3 py-2 rounded-lg border text-left text-xs cursor-pointer transition-colors ${
                            picked
                              ? isRight
                                ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100 font-semibold'
                                : 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100'
                              : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]'
                          }`}
                        >
                          {String.fromCharCode(65 + idx)}. {opt}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowTranscript((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
                  >
                    {showTranscript ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showTranscript ? 'Ẩn Transcript & Bẫy Paraphrase' : 'Hiện Transcript & Bẫy Paraphrase'}</span>
                  </button>

                  {showTranscript && (
                    <div className="p-3 rounded-lg border border-indigo-200 dark:border-indigo-800/60 bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-1.5 text-xs">
                      <p className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        “{curDrill.audioText}”
                      </p>
                      <p className="text-[#57534E] dark:text-[#C7C2BA]">Dịch: {curDrill.translationVi}</p>
                      <p className="text-amber-800 dark:text-amber-300 font-medium">
                        🎯 {curDrill.paraphraseTrap}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <textarea
                    rows={2}
                    value={dictationInput}
                    onChange={(e) => {
                      setDictationInput(e.target.value);
                      setDictationGraded(false);
                    }}
                    placeholder="Gõ lại câu tiếng Anh bạn vừa nghe được (hệ thống tự bỏ qua dấu chấm/hoa thường)..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={!dictationInput.trim()}
                      onClick={handleGradeDictation}
                      className="px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Chấm Dictation
                    </button>
                  </div>

                  {dictationResult && (
                    <div className="p-3 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-2 text-xs">
                      <p className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        Khớp đúng theo thứ tự: {dictationResult.matchedCount}/{dictationResult.totalWords} từ ({dictationResult.accuracyPercent}%)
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
                      <p className="text-[#57534E] dark:text-[#C7C2BA]">Dịch: {curDrill.translationVi}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Survival Vocabulary Quick Push to SM-2 */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                Bộ 16 từ vựng công sở cốt lõi Chặng 0 (Nghe & Đẩy SM-2 1 chạm):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {TOEIC_V3_FOUNDATION_VOCAB.map((v) => {
                  const pushed = Boolean(pushedVocabIds[v.id]);
                  return (
                    <div
                      key={v.id}
                      className="p-2.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">{v.word}</span>
                        <button
                          type="button"
                          onClick={() => playSentence(`${v.word}. ${v.example}`, 0.95)}
                          className="p-1 rounded text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/60 cursor-pointer"
                          title="Nghe phát âm & câu ví dụ"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-[10.5px] font-mono text-[#6B655E] dark:text-[#9B958C]">{v.ipa}</p>
                      <p className="text-[11px] text-[#292524] dark:text-[#E5E0D8]">{v.meaningVi}</p>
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

        {/* TAB 3: EXAM MODE & TIMED MINI-TEST + 7-PART RADAR */}
        {studioTab === 'exam' && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                  <span>{TOEIC_MINI_TEST_01.title}</span>
                </p>
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                  Exam Mode khóa tốc độ 1.0x, ẩn Transcript và khóa tua lại — giữ đúng hạn nộp khi reload trang.
                </p>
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
                  onClick={handleStartMiniTest}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{miniTestSession ? 'Làm lượt Mini-Test mới' : 'Bắt đầu bấm giờ 25p'}</span>
                </button>
              </div>
            </div>

            {/* 7-Part Radar Profile (shows N/A when untested, never fake 10-990) */}
            {latestMock && (
              <div className="p-3.5 rounded-xl border border-emerald-300/80 dark:border-emerald-800/60 bg-emerald-50/45 dark:bg-emerald-950/20 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-emerald-950 dark:text-emerald-100">
                    Kết quả Mini-Test gần nhất: {latestMock.correctCount}/{latestMock.totalCount} câu ({Math.round((latestMock.correctCount / Math.max(1, latestMock.totalCount)) * 100)}%)
                  </span>
                  <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                    Chỉ hiện tỷ lệ thật từng Part (thang TOEIC chính thức 10–990 cần Full Mock hiệu chuẩn ở Pha B)
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 7].map((partNum) => {
                    const stat = latestMock.partBreakdown[partNum];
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
                              : pct >= 70
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {pct === null ? 'N/A' : `${pct}%`}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Questions List when Mini-Test active */}
            {miniTestSession && (
              <div className="space-y-3">
                {TOEIC_MINI_TEST_01.questions.map((q, qIdx) => {
                  const picked = miniTestSession.answers[q.id];
                  const lockedAudio = !miniTestSession.submitted && examAudioLockedPlayed[q.id];
                  return (
                    <div
                      key={q.id}
                      className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          Câu {qIdx + 1} · Part {q.part}
                        </span>
                        {q.audioText && (
                          <button
                            type="button"
                            disabled={lockedAudio}
                            onClick={() => {
                              setExamAudioLockedPlayed((prev) => ({ ...prev, [q.id]: true }));
                              playSentence(q.audioText!, 1.0);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 text-white text-[11px] font-semibold disabled:opacity-45 cursor-pointer"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>{lockedAudio ? 'Đã nghe (1.0x Exam)' : 'Nghe 1 lần (1.0x)'}</span>
                          </button>
                        )}
                      </div>

                      {q.passage && (
                        <p className="p-2.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#292524] dark:text-[#E5E0D8] leading-relaxed">
                          {q.passage}
                        </p>
                      )}
                      <p className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">{q.prompt}</p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {q.options.map((opt, optIdx) => {
                          const selected = picked === optIdx;
                          const isRight = optIdx === q.correctIndex;
                          const showStatus = miniTestSession.submitted;
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={miniTestSession.submitted}
                              onClick={() =>
                                setMiniTestSession((prev) =>
                                  prev
                                    ? { ...prev, answers: { ...prev.answers, [q.id]: optIdx } }
                                    : prev
                                )
                              }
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
                              {String.fromCharCode(65 + optIdx)}. {opt}
                            </button>
                          );
                        })}
                      </div>

                      {miniTestSession.submitted && (
                        <p className="text-[11px] text-[#57534E] dark:text-[#C7C2BA] inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{q.explanation}</span>
                        </p>
                      )}
                    </div>
                  );
                })}

                {!miniTestSession.submitted && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleSubmitMiniTest}
                      className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
                    >
                      Nộp bài Mini-Test &amp; Cập nhật Radar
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

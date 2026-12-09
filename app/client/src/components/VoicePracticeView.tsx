import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookmarkPlus,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  GraduationCap,
  HelpCircle,
  History,
  Languages,
  Lightbulb,
  Loader2,
  Mic,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DomainId,
  Flashcard,
  MistakeItem,
  VoiceAudioModel,
  VoiceCoachResponse,
  VoiceCoachScenario,
  VoicePracticeSession,
  VoicePracticeTurn,
  VoiceRubricReport,
} from '../types';
import { createId } from '../utils/helpers';
import { playReceiveChime, playSendWhoosh, playSoftTap, playSuccessChime } from '../utils/audio';
import { triggerCelebration } from '../utils/celebration';
import { generateVoiceRubricAI, getScholarAuthHeaders, resolveAiUrl } from '../services/aiClient';
import {
  deleteVoiceSessionAudios,
  getVoiceTurnAudio,
  listStoredVoiceTurnIds,
  saveVoiceTurnAudio,
} from '../utils/voiceAudioDb';

const STORAGE_KEY = 'scholaros_voice_practice_v1';
const WAVE_BAR_COUNT = 28;

interface ScenarioMeta {
  id: VoiceCoachScenario;
  title: string;
  shortTitle: string;
  subtitle: string;
  roleLabel: string;
  domain: DomainId;
  speechLang: 'en-US' | 'vi-VN';
  starterPrompt: string;
  presetTopics: string[];
  icon: React.FC<{ className?: string }>;
}

const SCENARIOS: ScenarioMeta[] = [
  {
    id: 'eng101_speaking',
    title: 'Luyện nói Tiếng Anh TOEIC',
    shortTitle: 'ENG101 / TOEIC',
    subtitle: 'Chấm phát âm, ngữ pháp & phản xạ giao tiếp công sở theo chuẩn ENG101 / TOEIC Speaking',
    roleLabel: 'Giám khảo TOEIC Speaking',
    domain: 'language',
    speechLang: 'en-US',
    starterPrompt:
      'Good morning! Please introduce yourself briefly, mention your major or current role, and describe how you organize your daily schedule effectively.',
    presetTopics: [
      'TOEIC Speaking · Express an opinion: Remote work vs Office work',
      'TOEIC Speaking · Propose a solution to a delayed client shipment',
      'TOEIC Speaking · Respond to a colleague requesting a schedule change',
      'TOEIC Workplace · Describe a productive team meeting or project update',
    ],
    icon: Languages,
  },
  {
    id: 'project_defense',
    title: 'Tập bảo vệ đồ án',
    shortTitle: 'WEB202 / CS101',
    subtitle: 'Giảng viên hội đồng phản biện kiến trúc, edge case & độ phức tạp thuật toán',
    roleLabel: 'Giảng viên Hội đồng',
    domain: 'it',
    speechLang: 'vi-VN',
    starterPrompt:
      'Mời bạn trình bày ngắn gọn kiến trúc hệ thống, bài toán cốt lõi bạn giải quyết và lý do chọn công nghệ trong đồ án của mình.',
    presetTopics: [
      'WEB202 · Kiến trúc React + REST API & xác thực',
      'CS101 · Cấu trúc dữ liệu & tối ưu độ phức tạp O(n log n)',
      'Thiết kế cơ sở dữ liệu & xử lý truy vấn lớn',
      'Xử lý lỗi, bảo mật đầu vào & edge cases',
    ],
    icon: GraduationCap,
  },
  {
    id: 'feynman_oral',
    title: 'Vấn đáp hiểu bài',
    shortTitle: 'Feynman Oral',
    subtitle: 'Giải thích khái niệm bằng lời của bạn để phát hiện ngay chỗ hổng kiến thức',
    roleLabel: 'Vấn đáp Feynman',
    domain: 'exam',
    speechLang: 'vi-VN',
    starterPrompt:
      'Hãy thử giảng lại một khái niệm bạn vừa học bằng ngôn ngữ đơn giản nhất kèm một ví dụ đời thực nhé.',
    presetTopics: [
      'Con trỏ, bộ nhớ Stack và Heap trong C++',
      'Đạo hàm, tích phân và ý nghĩa hình học',
      'Đệ quy, quy hoạch động & tránh tính lặp',
      'Nguyên lý hoạt động của HTTP, Cookie & Session',
    ],
    icon: Lightbulb,
  },
  {
    id: 'free_qa',
    title: 'Hỏi bài rảnh tay',
    shortTitle: 'Hỏi đáp nhanh',
    subtitle: 'Đặt câu hỏi trực tiếp bằng giọng nói, nhận giải đáp súc tích và nghe lại ngay',
    roleLabel: 'Gia sư giọng nói',
    domain: 'it',
    speechLang: 'vi-VN',
    starterPrompt:
      'Bạn đang vướng bài tập, khái niệm hay lỗi code nào? Bấm micro và nói thẳng câu hỏi nhé.',
    presetTopics: [
      'Hỏi nhanh định lý & công thức ôn thi',
      'Gỡ rối lỗi logic code đang làm',
      'So sánh 2 khái niệm dễ nhầm lẫn',
    ],
    icon: HelpCircle,
  },
];

const SCENARIO_MAP: Record<VoiceCoachScenario, ScenarioMeta> = {
  eng101_speaking: SCENARIOS[0],
  project_defense: SCENARIOS[1],
  feynman_oral: SCENARIOS[2],
  free_qa: SCENARIOS[3],
};

function loadRealVoiceSessions(): VoicePracticeSession[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (s): s is VoicePracticeSession =>
        Boolean(
          s &&
            typeof s === 'object' &&
            typeof s.id === 'string' &&
            typeof s.scenario === 'string' &&
            Array.isArray(s.turns)
        )
    );
  } catch {
    return [];
  }
}

function saveRealVoiceSessions(sessions: VoicePracticeSession[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions.slice(0, 40)));
    window.dispatchEvent(new Event('scholaros:activity-updated'));
  } catch {
    // Ignore localStorage quota errors cleanly
  }
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatSessionDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function getScoreTier(score: number): { label: string; barClass: string; textClass: string } {
  if (score >= 85) {
    return {
      label: 'Tốt',
      barClass: 'bg-emerald-600 dark:bg-emerald-400',
      textClass: 'text-emerald-700 dark:text-emerald-300',
    };
  }
  if (score >= 65) {
    return {
      label: 'Khá',
      barClass: 'bg-amber-600 dark:bg-amber-400',
      textClass: 'text-amber-700 dark:text-amber-300',
    };
  }
  return {
    label: 'Cần rèn',
    barClass: 'bg-rose-600 dark:bg-rose-400',
    textClass: 'text-rose-700 dark:text-rose-300',
  };
}

function pickSupportedRecorderMime(): string {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4;codecs=mp4a.40.2',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    } catch {
      // Try next codec
    }
  }
  return '';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Không thể đọc dữ liệu âm thanh vừa ghi.'));
    reader.readAsDataURL(blob);
  });
}

export interface VoiceImprovementSavePayload {
  scenario: VoiceCoachScenario;
  scenarioTitle: string;
  scenarioShortTitle: string;
  domain: DomainId;
  topic: string;
  said: string;
  better: string;
  why: string;
}

function buildCorrectionDedupeKey(said: string, better: string): string {
  return `${said.trim().toLowerCase()}__${better.trim().toLowerCase()}`;
}

interface VoicePracticeViewProps {
  userName: string;
  companionName: string;
  customApiKey?: string;
  initialScenario?: VoiceCoachScenario | null;
  onConsumeInitialScenario?: () => void;
  existingMistakes?: MistakeItem[];
  existingCards?: Flashcard[];
  onSaveImprovementToStudy?: (
    payload: VoiceImprovementSavePayload
  ) => { saved: boolean; duplicate: boolean };
  onSaveToNote?: (payload: {
    title: string;
    content: string;
    domain: DomainId;
    tags: string[];
  }) => void;
  onNotify?: (msg: string) => void;
}

export const VoicePracticeView: React.FC<VoicePracticeViewProps> = ({
  userName,
  companionName,
  customApiKey,
  initialScenario,
  onConsumeInitialScenario,
  existingMistakes = [],
  existingCards = [],
  onSaveImprovementToStudy,
  onSaveToNote,
  onNotify,
}) => {
  const anh = userName || 'Anh';
  const em = companionName || 'Em';

  const [sessions, setSessions] = useState<VoicePracticeSession[]>(() => loadRealVoiceSessions());
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [scenario, setScenario] = useState<VoiceCoachScenario>(initialScenario || 'eng101_speaking');
  const [topic, setTopic] = useState<string>('');
  const [audioModel, setAudioModel] = useState<VoiceAudioModel>('gemini-4-hydrogen');
  const [autoSpeak, setAutoSpeak] = useState<boolean>(true);
  const [speakingTurnId, setSpeakingTurnId] = useState<string | null>(null);
  const [mobilePanel, setMobilePanel] = useState<'practice' | 'history'>('practice');
  const [savedCorrectionKeys, setSavedCorrectionKeys] = useState<Record<string, boolean>>({});

  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [waveLevels, setWaveLevels] = useState<number[]>(() =>
    Array.from({ length: WAVE_BAR_COUNT }, () => 8)
  );
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // IndexedDB user voice replay (up to 10 recent clips) & University Rubric 10 state
  const [storedAudioTurnIds, setStoredAudioTurnIds] = useState<Set<string>>(() => new Set());
  const [playingAudioTurnId, setPlayingAudioTurnId] = useState<string | null>(null);
  const [rubricLoading, setRubricLoading] = useState(false);
  const [rubricError, setRubricError] = useState<string | null>(null);
  const [rubricSavedNotice, setRubricSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (initialScenario && SCENARIO_MAP[initialScenario]) {
      setScenario(initialScenario);
      setActiveSessionId(null);
      setErrorMsg(null);
      setMobilePanel('practice');
      onConsumeInitialScenario?.();
    }
  }, [initialScenario, onConsumeInitialScenario]);

  const persistedCorrectionKeySet = useMemo(() => {
    const set = new Set<string>();
    for (const m of existingMistakes) {
      if (m.userWrongAnswer && m.correctAnswer) {
        set.add(buildCorrectionDedupeKey(m.userWrongAnswer, m.correctAnswer));
      }
      if (m.prompt && m.correctAnswer) {
        const cleanedPrompt = m.prompt.replace(/^Sửa câu luyện nói:\s*/i, '');
        set.add(buildCorrectionDedupeKey(cleanedPrompt, m.correctAnswer));
      }
    }
    for (const c of existingCards) {
      if (c.front && c.back) {
        const cleanedFront = c.front.replace(/^Sửa câu luyện nói:\s*/i, '');
        set.add(buildCorrectionDedupeKey(cleanedFront, c.back));
      }
    }
    return set;
  }, [existingMistakes, existingCards]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const elapsedRef = useRef<number>(0);
  const discardOnStopRef = useRef<boolean>(false);
  const userAudioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const audioObjectUrlCacheRef = useRef<Map<string, string>>(new Map());

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) || null,
    [sessions, activeSessionId]
  );

  const activeScenarioMeta = SCENARIO_MAP[scenario];

  // Hydrate list of turns that have persisted user audio clips in IndexedDB
  useEffect(() => {
    let cancelled = false;
    void listStoredVoiceTurnIds().then((ids) => {
      if (!cancelled) {
        setStoredAudioTurnIds(new Set(ids));
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    saveRealVoiceSessions(sessions);
  }, [sessions]);

  const stopUserAudioPlayback = useCallback(() => {
    const player = userAudioPlayerRef.current;
    if (player) {
      try {
        player.pause();
        player.currentTime = 0;
      } catch {
        // Ignore audio element stop errors
      }
    }
    setPlayingAudioTurnId(null);
  }, []);

  const stopSpeechOutput = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }
    }
    setSpeakingTurnId(null);
  }, []);

  const speakText = useCallback(
    (text: string, lang: 'en-US' | 'vi-VN', turnId: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) return;
      stopUserAudioPlayback();
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = lang;
        utter.rate = lang === 'en-US' ? 0.96 : 1.02;
        const voices = window.speechSynthesis.getVoices();
        const langPrefix = lang.slice(0, 2).toLowerCase();
        const matchedVoice =
          voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
          voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
        if (matchedVoice) {
          utter.voice = matchedVoice;
        }
        utter.onstart = () => setSpeakingTurnId(turnId);
        utter.onend = () => setSpeakingTurnId((cur) => (cur === turnId ? null : cur));
        utter.onerror = () => setSpeakingTurnId((cur) => (cur === turnId ? null : cur));
        window.speechSynthesis.speak(utter);
      } catch {
        setSpeakingTurnId(null);
      }
    },
    [stopUserAudioPlayback]
  );

  const togglePlayUserAudio = useCallback(
    async (turnId: string) => {
      playSoftTap();
      if (playingAudioTurnId === turnId) {
        stopUserAudioPlayback();
        return;
      }

      stopSpeechOutput();
      stopUserAudioPlayback();

      try {
        let objectUrl = audioObjectUrlCacheRef.current.get(turnId);
        if (!objectUrl) {
          const blob = await getVoiceTurnAudio(turnId);
          if (!blob) {
            setStoredAudioTurnIds((prev) => {
              const next = new Set(prev);
              next.delete(turnId);
              return next;
            });
            onNotify?.('Đoạn ghi âm này đã quá giới hạn 10 lượt lưu gần nhất nên không còn trên máy.');
            return;
          }
          objectUrl = URL.createObjectURL(blob);
          audioObjectUrlCacheRef.current.set(turnId, objectUrl);
        }

        const audio = new Audio(objectUrl);
        userAudioPlayerRef.current = audio;
        setPlayingAudioTurnId(turnId);

        audio.onended = () => {
          setPlayingAudioTurnId((cur) => (cur === turnId ? null : cur));
        };
        audio.onerror = () => {
          setPlayingAudioTurnId((cur) => (cur === turnId ? null : cur));
          onNotify?.('Trình duyệt không phát được đoạn ghi âm này.');
        };

        await audio.play();
      } catch {
        setPlayingAudioTurnId(null);
        onNotify?.('Không thể phát lại đoạn ghi âm lúc này.');
      }
    },
    [onNotify, playingAudioTurnId, stopSpeechOutput, stopUserAudioPlayback]
  );

  const cleanupRecordingResources = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
    setWaveLevels(Array.from({ length: WAVE_BAR_COUNT }, () => 8));
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    const cache = audioObjectUrlCacheRef.current;
    return () => {
      discardOnStopRef.current = true;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore
        }
      }
      cleanupRecordingResources();
      stopSpeechOutput();
      stopUserAudioPlayback();
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, [cleanupRecordingResources, stopSpeechOutput, stopUserAudioPlayback]);

  // Recording elapsed timer
  useEffect(() => {
    if (!isRecording) return;
    elapsedRef.current = 0;
    setElapsedSeconds(0);
    const id = window.setInterval(() => {
      elapsedRef.current += 1;
      setElapsedSeconds(elapsedRef.current);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRecording]);

  const sendAudioToCoach = useCallback(
    async (audioBlob: Blob, recordedSeconds: number) => {
      if (audioBlob.size < 600) {
        setErrorMsg('Đoạn ghi âm hơi ngắn. Anh giữ mic nói tối thiểu 2 giây rồi bấm Dừng nhé.');
        return;
      }

      setAnalyzing(true);
      setErrorMsg(null);
      playSendWhoosh();

      try {
        const audioBase64 = await blobToBase64(audioBlob);
        const mimeType = audioBlob.type || 'audio/webm';
        const currentTurns = activeSession?.turns || [];
        const historyPayload = currentTurns.slice(-6).map((t) => ({
          transcript: t.transcript,
          reply: t.reply,
        }));

        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          ...getScholarAuthHeaders(),
        };
        if (customApiKey?.trim()) {
          headers['x-gemini-api-key'] = customApiKey.trim().split(/[\r\n,;]+/)[0]?.trim() || '';
          headers['x-gemini-api-keys'] = customApiKey.trim();
        }

        const response = await fetch(resolveAiUrl('/api/ai/voice-coach'), {
          method: 'POST',
          headers,
          body: JSON.stringify({
            audioBase64,
            mimeType,
            scenario,
            topic: topic.trim() || undefined,
            history: historyPayload,
            model: audioModel,
            customApiKey: customApiKey?.trim() || undefined,
            userName: anh,
            companionName: em,
          }),
        });

        const payload = (await response.json()) as VoiceCoachResponse & { error?: string };
        if (!response.ok) {
          throw new Error(payload.error || `Lỗi máy chủ (${response.status})`);
        }

        const nowIso = new Date().toISOString();
        const usedModel: VoiceAudioModel =
          payload.usedModel === 'gemini-4-neon' || payload.usedModel === 'gemini-4-hydrogen'
            ? payload.usedModel
            : audioModel;

        const newTurn: VoicePracticeTurn = {
          id: createId('vturn'),
          timestamp: nowIso,
          durationSeconds: Math.max(1, recordedSeconds),
          model: usedModel,
          transcript: payload.transcript,
          reply: payload.reply,
          followUpQuestion: payload.followUpQuestion,
          feedback: payload.feedback,
        };

        const targetSessionId = activeSession ? activeSession.id : createId('vsess');

        if (activeSession) {
          const updatedTopic = topic.trim() || activeSession.topic;
          setSessions((prev) =>
            prev.map((s) =>
              s.id === activeSession.id
                ? {
                    ...s,
                    topic: updatedTopic,
                    updatedAt: nowIso,
                    turns: [newTurn, ...s.turns],
                  }
                : s
            )
          );
        } else {
          const derivedTopic =
            topic.trim() ||
            payload.transcript.slice(0, 64).trim() ||
            SCENARIO_MAP[scenario].title;
          const newSession: VoicePracticeSession = {
            id: targetSessionId,
            scenario,
            topic: derivedTopic,
            createdAt: nowIso,
            updatedAt: nowIso,
            turns: [newTurn],
          };
          setSessions((prev) => [newSession, ...prev]);
          setActiveSessionId(targetSessionId);
        }

        // Persist user's real audio Blob in IndexedDB (auto-pruned to 10 most recent clips)
        void saveVoiceTurnAudio(
          newTurn.id,
          targetSessionId,
          audioBlob,
          Math.max(1, recordedSeconds)
        ).then((saved) => {
          if (saved) {
            void listStoredVoiceTurnIds().then((ids) => {
              setStoredAudioTurnIds(new Set(ids));
            });
          }
        });

        playReceiveChime();

        if (autoSpeak) {
          const spoken = payload.followUpQuestion
            ? `${payload.reply} ${payload.followUpQuestion}`
            : payload.reply;
          speakText(spoken, SCENARIO_MAP[scenario].speechLang, newTurn.id);
        }
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Chưa kết nối được với Gemini 4 Audio lúc này. Anh thử lại nhé.'
        );
      } finally {
        setAnalyzing(false);
      }
    },
    [activeSession, anh, audioModel, autoSpeak, customApiKey, em, scenario, speakText, topic]
  );

  const startRecording = async () => {
    if (analyzing || isRecording) return;
    setErrorMsg(null);
    stopSpeechOutput();
    stopUserAudioPlayback();

    if (
      typeof window === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setErrorMsg(
        'Trình duyệt này chưa hỗ trợ ghi âm MediaRecorder. Anh hãy dùng Chrome, Edge hoặc Safari bản mới nhé.'
      );
      return;
    }

    try {
      playSoftTap();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      discardOnStopRef.current = false;

      // Setup live Web Audio waveform analyser
      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtxCtor) {
        const ctx = new AudioCtxCtor();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        analyser.smoothingTimeConstant = 0.78;
        source.connect(analyser);

        const freqData = new Uint8Array(analyser.frequencyBinCount);
        const updateWave = () => {
          analyser.getByteFrequencyData(freqData);
          const nextBars: number[] = [];
          const step = Math.max(1, Math.floor(freqData.length / WAVE_BAR_COUNT));
          for (let i = 0; i < WAVE_BAR_COUNT; i++) {
            const idx = Math.min(freqData.length - 1, i * step);
            const raw = freqData[idx] || 0;
            nextBars.push(Math.max(10, Math.min(100, Math.round((raw / 255) * 100))));
          }
          setWaveLevels(nextBars);
          rafRef.current = window.requestAnimationFrame(updateWave);
        };
        rafRef.current = window.requestAnimationFrame(updateWave);
      }

      const preferredMime = pickSupportedRecorderMime();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const finalDuration = elapsedRef.current;
        const shouldDiscard = discardOnStopRef.current;
        const mime = recorder.mimeType || preferredMime || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mime });
        chunksRef.current = [];
        setIsRecording(false);
        cleanupRecordingResources();
        if (!shouldDiscard) {
          void sendAudioToCoach(blob, finalDuration);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);
    } catch (err) {
      cleanupRecordingResources();
      const msg =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Anh cần cấp quyền sử dụng Micro cho trình duyệt để bắt đầu luyện nói nhé.'
          : 'Không thể khởi động Micro lúc này. Anh kiểm tra thiết bị thu âm rồi thử lại nhé.';
      setErrorMsg(msg);
    }
  };

  const stopRecording = (discard = false) => {
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') return;
    discardOnStopRef.current = discard;
    playSoftTap();
    try {
      mediaRecorderRef.current.stop();
    } catch {
      setIsRecording(false);
      cleanupRecordingResources();
    }
  };

  const handleSelectScenario = (nextScenario: VoiceCoachScenario) => {
    if (isRecording || analyzing || rubricLoading) return;
    playSoftTap();
    stopSpeechOutput();
    stopUserAudioPlayback();
    setScenario(nextScenario);
    setActiveSessionId(null);
    setTopic('');
    setErrorMsg(null);
    setRubricError(null);
    setRubricSavedNotice(null);
  };

  const handleStartNewSession = () => {
    if (isRecording || analyzing || rubricLoading) return;
    playSoftTap();
    stopSpeechOutput();
    stopUserAudioPlayback();
    setActiveSessionId(null);
    setErrorMsg(null);
    setRubricError(null);
    setRubricSavedNotice(null);
    setMobilePanel('practice');
  };

  const handleOpenSession = (session: VoicePracticeSession) => {
    if (isRecording || analyzing || rubricLoading) return;
    playSoftTap();
    stopSpeechOutput();
    stopUserAudioPlayback();
    setActiveSessionId(session.id);
    setScenario(session.scenario);
    setTopic(session.topic);
    setErrorMsg(null);
    setRubricError(null);
    setRubricSavedNotice(null);
    setMobilePanel('practice');
  };

  const handleDeleteSession = (sessionId: string) => {
    playSoftTap();
    stopUserAudioPlayback();
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    if (activeSessionId === sessionId) {
      setActiveSessionId(null);
    }
    void deleteVoiceSessionAudios(sessionId).then(() => {
      void listStoredVoiceTurnIds().then((ids) => {
        setStoredAudioTurnIds(new Set(ids));
      });
    });
  };

  const handleGenerateSessionRubric = async () => {
    if (!activeSession || activeSession.turns.length === 0 || rubricLoading || isRecording || analyzing) {
      return;
    }
    playSoftTap();
    setRubricLoading(true);
    setRubricError(null);
    setRubricSavedNotice(null);

    try {
      const meta = SCENARIO_MAP[activeSession.scenario] || SCENARIOS[0];
      const chronologicalTurns = [...activeSession.turns].reverse().map((t) => ({
        transcript: t.transcript,
        reply: t.reply,
        followUpQuestion: t.followUpQuestion,
        feedback: {
          pronunciationScore: t.feedback.pronunciationScore,
          grammarScore: t.feedback.grammarScore,
          contentScore: t.feedback.contentScore,
        },
      }));

      const res = await generateVoiceRubricAI({
        scenario: activeSession.scenario,
        topic: activeSession.topic || meta.title,
        turns: chronologicalTurns,
        userName: anh,
        companionName: em,
      });

      const rubricReport: VoiceRubricReport = {
        id: createId('rubric'),
        overallScore10: res.overallScore10,
        gradeLabel: res.gradeLabel,
        criteria: res.criteria,
        committeeVerdict: res.committeeVerdict,
        actionItems: res.actionItems,
        turnsEvaluated: res.turnsEvaluated,
        usedModel: res.usedModel || 'gemini-4-neon',
        generatedAt: res.generatedAt || new Date().toISOString(),
      };

      const sessionId = activeSession.id;
      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                updatedAt: new Date().toISOString(),
                rubric: rubricReport,
              }
            : s
        )
      );

      playSuccessChime();
      triggerCelebration({
        title: 'Hoàn tất Phiếu chấm Rubric',
        subtitle: `Đạt ${rubricReport.overallScore10.toFixed(1)}/10 (${rubricReport.gradeLabel}) qua ${rubricReport.turnsEvaluated} lượt hỏi-đáp`,
        xpNote: '+ánh nắng & +nước mát cho Cây Sồi Cổ Thụ 🌱',
        treeBoost: 2,
      });
      onNotify?.(
        `Đã xuất Phiếu chấm Rubric thang 10 (${rubricReport.overallScore10.toFixed(1)}/10 · ${rubricReport.gradeLabel})`
      );
    } catch (err) {
      setRubricError(
        err instanceof Error
          ? err.message
          : 'Không thể chấm Phiếu Rubric lúc này. Anh kiểm tra kết nối rồi thử lại nhé.'
      );
    } finally {
      setRubricLoading(false);
    }
  };

  const handleSaveRubricToNotes = (rubric: VoiceRubricReport) => {
    if (!activeSession || !onSaveToNote) return;
    playSuccessChime();
    const meta = SCENARIO_MAP[activeSession.scenario] || SCENARIOS[0];

    const lines: string[] = [
      `# Phiếu chấm Rubric thang 10 · ${activeSession.topic || meta.title}`,
      '',
      `> Kịch bản: **${meta.title}** (${meta.shortTitle}) · Tổng điểm: **${rubric.overallScore10.toFixed(1)} / 10 (${rubric.gradeLabel})** · ${rubric.turnsEvaluated} lượt hỏi-đáp · Chấm bởi Gemini 4 Neon (${formatSessionDate(rubric.generatedAt)})`,
      '',
      '## 1. Bảng điểm 4 tiêu chí chuẩn đại học',
      '| Tiêu chí | Tỷ trọng | Điểm / 10 | Đánh giá cụ thể |',
      '| --- | --- | ---: | --- |',
      ...rubric.criteria.map(
        (c) =>
          `| **${c.name}** | ${c.weightLabel} | **${c.score10.toFixed(1)}** | ${c.assessment.replace(/\|/g, '/')} |`
      ),
      '',
      '## 2. Nhận xét Hội đồng chấm thi / Giảng viên',
      rubric.committeeVerdict,
      '',
      '## 3. 3 việc cần cải thiện trước ngày thi / bảo vệ',
      ...rubric.actionItems.map((item, i) => `${i + 1}. **${item.title}** — ${item.detail}`),
      '',
      '---',
      `## Tóm tắt ${activeSession.turns.length} lượt luyện trong buổi`,
      ...[...activeSession.turns].reverse().map(
        (t, idx) =>
          `- **Lượt ${idx + 1}** (${formatTimer(t.durationSeconds)}): ${t.transcript} *(Phát âm ${t.feedback.pronunciationScore} · Diễn đạt ${t.feedback.grammarScore} · Nội dung ${t.feedback.contentScore})*`
      ),
    ];

    onSaveToNote({
      title: `Rubric ${rubric.overallScore10.toFixed(1)}/10 · ${activeSession.topic || meta.title}`,
      content: lines.join('\n'),
      domain: meta.domain,
      tags: ['rubric-10', 'luyen-noi', activeSession.scenario.replace(/_/g, '-')],
    });
    setRubricSavedNotice('Đã lưu Phiếu Rubric thang 10 sang Sổ tay Tri thức ✓');
    onNotify?.('Đã lưu Phiếu chấm Rubric thang 10 vào Sổ tay Tri thức');
  };

  const handleSaveSessionToNotes = () => {
    if (!activeSession || !onSaveToNote) return;
    playSoftTap();
    const meta = SCENARIO_MAP[activeSession.scenario];
    const lines: string[] = [
      `# ${meta.title}: ${activeSession.topic}`,
      '',
      `> Kịch bản: **${meta.title}** (${meta.shortTitle}) · ${activeSession.turns.length} lượt luyện · ${formatSessionDate(activeSession.updatedAt)}`,
      '',
    ];

    if (activeSession.rubric) {
      lines.push(
        `## Phiếu chấm Rubric thang 10: **${activeSession.rubric.overallScore10.toFixed(1)}/10 (${activeSession.rubric.gradeLabel})**`,
        activeSession.rubric.committeeVerdict,
        '',
        ...activeSession.rubric.criteria.map(
          (c) => `- **${c.name} (${c.score10.toFixed(1)}/10 · ${c.weightLabel}):** ${c.assessment}`
        ),
        '',
        '**3 việc cần cải thiện trước ngày thi/bảo vệ:**',
        ...activeSession.rubric.actionItems.map((a, i) => `${i + 1}. **${a.title}:** ${a.detail}`),
        ''
      );
    }

    const chronological = [...activeSession.turns].reverse();
    chronological.forEach((turn, idx) => {
      lines.push(`## Lượt ${idx + 1} (${formatTimer(turn.durationSeconds)})`);
      lines.push(`- **Bạn nói:** ${turn.transcript}`);
      lines.push(`- **${meta.roleLabel}:** ${turn.reply}`);
      lines.push(
        `- **Điểm số:** Phát âm ${turn.feedback.pronunciationScore}/100 · Diễn đạt/Ngữ pháp ${turn.feedback.grammarScore}/100 · Nội dung ${turn.feedback.contentScore}/100`
      );
      if (turn.feedback.improvements.length > 0) {
        lines.push('', '**Sửa câu cụ thể:**');
        turn.feedback.improvements.forEach((imp) => {
          lines.push(`- ~~${imp.said}~~ → **${imp.better}** _(${imp.why})_`);
        });
      }
      if (turn.followUpQuestion) {
        lines.push('', `> **Câu hỏi tiếp theo:** ${turn.followUpQuestion}`);
      }
      lines.push('');
    });

    onSaveToNote({
      title: `Luyện nói · ${activeSession.topic}`,
      content: lines.join('\n'),
      domain: meta.domain,
      tags: ['luyen-noi', activeSession.scenario.replace(/_/g, '-')],
    });
    onNotify?.('Đã lưu buổi luyện nói vào Sổ tay Tri thức');
  };

  const latestTurn = activeSession?.turns[0] || null;
  const activePromptToAnswer = latestTurn?.followUpQuestion || activeScenarioMeta.starterPrompt;

  const sessionAverageScore = (s: VoicePracticeSession): number => {
    if (s.turns.length === 0) return 0;
    const sum = s.turns.reduce(
      (acc, t) =>
        acc +
        (t.feedback.pronunciationScore + t.feedback.grammarScore + t.feedback.contentScore) / 3,
      0
    );
    return Math.round(sum / s.turns.length);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5">
      {/* Page Header & Model / Speaker Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-[#E5E2D9] dark:border-[#262623]">
        <div className="space-y-1 min-w-0">
          <h2 className="font-editorial text-2xl sm:text-[26px] font-semibold tracking-tight text-[#1C1917] dark:text-[#F2EFE9] text-balance">
            Luyện nói &amp; Vấn đáp
          </h2>
          <p className="text-sm text-[#6B655E] dark:text-[#9B958C]">
            Ghi âm trực tiếp bằng Gemini 4 Audio · Chấm điểm 3 chỉ số, sửa câu cụ thể và hỏi vặn nối tiếp
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Model Speed Selector: Hydrogen (Nhanh) vs Neon (Chấm kỹ) */}
          <div
            className="inline-flex p-1 rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#F1EFE9] dark:bg-[#181715]"
            role="group"
            aria-label="Chọn tốc độ Gemini 4 Audio"
          >
            <button
              type="button"
              disabled={isRecording || analyzing}
              onClick={() => {
                playSoftTap();
                setAudioModel('gemini-4-hydrogen');
              }}
              className={`min-h-[34px] px-3 py-1 rounded-md text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                audioModel === 'gemini-4-hydrogen'
                  ? 'bg-[#FFFFFF] dark:bg-[#262522] text-[#1C1917] dark:text-[#F2EFE9] font-semibold shadow-xs'
                  : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
              }`}
            >
              4 Hydrogen · Nhanh
            </button>
            <button
              type="button"
              disabled={isRecording || analyzing}
              onClick={() => {
                playSoftTap();
                setAudioModel('gemini-4-neon');
              }}
              className={`min-h-[34px] px-3 py-1 rounded-md text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                audioModel === 'gemini-4-neon'
                  ? 'bg-[#FFFFFF] dark:bg-[#262522] text-[#1C1917] dark:text-[#F2EFE9] font-semibold shadow-xs'
                  : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
              }`}
            >
              4 Neon · Chấm kỹ
            </button>
          </div>

          {/* Speaker Auto-Read Toggle */}
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              if (autoSpeak) stopSpeechOutput();
              setAutoSpeak((v) => !v);
            }}
            aria-pressed={autoSpeak}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              autoSpeak
                ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#1C1917] dark:bg-[#F2EFE9] text-[#FAF9F6] dark:text-[#141312]'
                : 'border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1A1A18] text-[#6B655E] dark:text-[#9B958C]'
            }`}
          >
            {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{autoSpeak ? 'Tự đọc phản hồi: Bật' : 'Tự đọc phản hồi: Tắt'}</span>
          </button>
        </div>
      </div>

      {/* 4 One-Tap Practice Scenarios */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {SCENARIOS.map((item) => {
          const Icon = item.icon;
          const active = scenario === item.id;
          return (
            <button
              key={item.id}
              type="button"
              disabled={isRecording || analyzing}
              onClick={() => handleSelectScenario(item.id)}
              className={`text-left p-4 rounded-xl border transition-all cursor-pointer disabled:opacity-60 ${
                active
                  ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#FFFFFF] dark:bg-[#1C1B19] shadow-xs'
                  : 'border-[#E5E2D9] dark:border-[#2A2926] bg-[#FAF9F6] dark:bg-[#161614] hover:border-[#C8C3B8] dark:hover:border-[#3D3B36]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[#6B655E] dark:text-[#9B958C] font-medium">
                  {item.shortTitle}
                </span>
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active
                      ? 'text-[#1C1917] dark:text-[#F2EFE9]'
                      : 'text-[#8A837A] dark:text-[#78716C]'
                  }`}
                />
              </div>
              <h3 className="mt-1.5 text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                {item.title}
              </h3>
              <p className="mt-1 text-xs text-[#6B655E] dark:text-[#9B958C] leading-relaxed line-clamp-2">
                {item.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Mobile View Switcher (Practice vs Saved History) */}
      <div className="lg:hidden flex items-center gap-1 p-1 rounded-lg bg-[#EAE6DE] dark:bg-[#22211E]">
        <button
          type="button"
          onClick={() => setMobilePanel('practice')}
          className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
            mobilePanel === 'practice'
              ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]'
              : 'text-[#6B655E] dark:text-[#9B958C]'
          }`}
        >
          Phòng luyện nói
        </button>
        <button
          type="button"
          onClick={() => setMobilePanel('history')}
          className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
            mobilePanel === 'history'
              ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]'
              : 'text-[#6B655E] dark:text-[#9B958C]'
          }`}
        >
          Lịch sử thật ({sessions.length})
        </button>
      </div>

      {/* Main 2-Zone Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left/Main Stage (8 cols on desktop) */}
        <div
          className={`lg:col-span-8 space-y-5 min-w-0 ${
            mobilePanel === 'history' ? 'hidden lg:block' : 'block'
          }`}
        >
          {/* Recorder & Active Prompt Console */}
          <section className="rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] bg-[#FFFFFF] dark:bg-[#181715] p-4 sm:p-5 space-y-4">
            {/* Topic Input + Quick Topic Presets */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="voice-topic-input"
                  className="text-xs font-medium text-[#6B655E] dark:text-[#9B958C]"
                >
                  Chủ đề buổi luyện ({activeScenarioMeta.roleLabel})
                </label>
                <div className="flex flex-wrap items-center gap-2.5">
                  {activeSession && activeSession.turns.length > 0 && (
                    <button
                      type="button"
                      disabled={isRecording || analyzing || rubricLoading}
                      onClick={() => void handleGenerateSessionRubric()}
                      className="min-h-[34px] px-3 py-1 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      {rubricLoading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Đang chấm Rubric 10...</span>
                        </>
                      ) : (
                        <>
                          <GraduationCap className="w-3.5 h-3.5" />
                          <span>
                            {activeSession.rubric
                              ? 'Chấm lại Rubric thang 10'
                              : 'Chốt buổi & Xuất Phiếu chấm Rubric thang 10'}
                          </span>
                        </>
                      )}
                    </button>
                  )}
                  {activeSession && onSaveToNote && (
                    <button
                      type="button"
                      onClick={handleSaveSessionToNotes}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Lưu vào Sổ tay</span>
                    </button>
                  )}
                  {activeSession && (
                    <button
                      type="button"
                      onClick={handleStartNewSession}
                      disabled={isRecording || analyzing || rubricLoading}
                      className="inline-flex items-center gap-1 text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] whitespace-nowrap cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Buổi mới</span>
                    </button>
                  )}
                </div>
              </div>

              <input
                id="voice-topic-input"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                disabled={isRecording || analyzing}
                placeholder={`Nhập chủ đề cụ thể cho ${activeScenarioMeta.title.toLowerCase()} (không bắt buộc)...`}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#121211] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9B958C] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
              />

              <div className="flex flex-wrap gap-1.5">
                {activeScenarioMeta.presetTopics.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={isRecording || analyzing}
                    onClick={() => {
                      playSoftTap();
                      setTopic(preset);
                    }}
                    className={`px-2.5 py-1 rounded-md border text-xs transition-colors cursor-pointer disabled:opacity-50 ${
                      topic === preset
                        ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#1C1917] dark:bg-[#F2EFE9] text-[#FAF9F6] dark:text-[#141312] font-medium'
                        : 'border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Current Prompt / Follow-up Question to Answer */}
            <div className="p-4 rounded-xl bg-[#F5F3EE] dark:bg-[#121211] border border-[#EAE6DE] dark:border-[#262522] space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs text-[#6B655E] dark:text-[#9B958C]">
                <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  {latestTurn ? 'Câu hỏi vặn tiếp theo cần trả lời' : 'Đề bài gợi ý bắt đầu'}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    speakingTurnId === 'active-prompt'
                      ? stopSpeechOutput()
                      : speakText(
                          activePromptToAnswer,
                          activeScenarioMeta.speechLang,
                          'active-prompt'
                        )
                  }
                  className="inline-flex items-center gap-1 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] whitespace-nowrap cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{speakingTurnId === 'active-prompt' ? 'Dừng đọc' : 'Nghe câu hỏi'}</span>
                </button>
              </div>
              <p className="text-sm sm:text-[15px] leading-relaxed text-[#1C1917] dark:text-[#F2EFE9] font-medium">
                {activePromptToAnswer}
              </p>
            </div>

            {/* Live Waveform & Recording Controls */}
            <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex items-center gap-2.5 shrink-0">
                {!isRecording ? (
                  <button
                    type="button"
                    disabled={analyzing}
                    onClick={() => void startRecording()}
                    className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    {analyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Gemini 4 đang chấm...</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-4 h-4" />
                        <span>Bắt đầu nói</span>
                      </>
                    )}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => stopRecording(false)}
                      className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#B91C1C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#991B1B] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>Dừng &amp; Chấm điểm</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => stopRecording(true)}
                      className="min-h-[46px] px-3 py-2.5 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] text-xs font-medium text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      title="Hủy đoạn đang ghi"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Hủy</span>
                    </button>
                  </>
                )}
              </div>

              {/* Waveform Bars & Tabular Timer */}
              <div className="flex-1 min-w-0 flex items-center gap-3 px-3.5 py-2.5 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#121211]">
                <div
                  className="flex-1 h-8 flex items-center justify-between gap-[3px] overflow-hidden"
                  aria-hidden="true"
                >
                  {waveLevels.map((level, i) => (
                    <span
                      key={i}
                      style={{
                        height: `${isRecording ? Math.max(16, level) : 18}%`,
                      }}
                      className={`flex-1 rounded-full transition-all duration-75 ${
                        isRecording
                          ? 'bg-[#B91C1C] dark:bg-[#F87171]'
                          : analyzing
                            ? 'bg-amber-600/60 dark:bg-amber-400/60'
                            : 'bg-[#D6D1C7] dark:bg-[#33312C]'
                      }`}
                    />
                  ))}
                </div>

                <div className="shrink-0 text-right">
                  <div className="font-mono text-sm font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                    {formatTimer(elapsedSeconds)}
                  </div>
                  <div className="text-[11px] text-[#6B655E] dark:text-[#9B958C] whitespace-nowrap">
                    {isRecording
                      ? 'Đang thu âm'
                      : analyzing
                        ? 'Đang phân tích'
                        : 'Sẵn sàng'}
                  </div>
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg border border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2A1414] flex items-start gap-2 text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {rubricError && (
              <div className="p-3 rounded-lg border border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2A1414] flex items-start gap-2 text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{rubricError}</span>
              </div>
            )}
          </section>

          {/* University-Standard 10-Point Rubric Report Card (when graded) */}
          {activeSession?.rubric && (
            <section
              aria-label="Phiếu chấm Rubric thang 10"
              className="rounded-xl border border-[#D8C9A8] dark:border-[#4A3F2B] bg-[#FFFDF8] dark:bg-[#1B1915] p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[#EFE8DA] dark:border-[#2C2820]">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B655E] dark:text-[#9B958C]">
                    <Award className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24] shrink-0" />
                    <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Phiếu chấm Rubric thang 10
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Gemini 4 Neon</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {activeSession.rubric.turnsEvaluated} lượt
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {formatSessionDate(activeSession.rubric.generatedAt)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <span className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                      {activeSession.rubric.overallScore10.toFixed(1)}
                      <span className="text-sm font-normal text-[#6B655E] dark:text-[#9B958C]">
                        {' '}/ 10
                      </span>
                    </span>
                    <span className="text-xs font-semibold text-[#92400E] dark:text-[#FBBF24]">
                      Xếp loại: {activeSession.rubric.gradeLabel}
                    </span>
                  </div>
                </div>

                {onSaveToNote && (
                  <button
                    type="button"
                    onClick={() => activeSession.rubric && handleSaveRubricToNotes(activeSession.rubric)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#1C1917] dark:border-[#F2EFE9] bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>Lưu Phiếu Rubric sang Sổ tay</span>
                  </button>
                )}
              </div>

              {rubricSavedNotice && (
                <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" />
                  <span>{rubricSavedNotice}</span>
                </p>
              )}

              {/* 4 University Criteria */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeSession.rubric.criteria.map((criterion) => {
                  const pct = Math.min(100, Math.max(0, Math.round((criterion.score10 / 10) * 100)));
                  const tier = getScoreTier(pct);
                  return (
                    <div
                      key={criterion.id}
                      className="p-3.5 rounded-lg border border-[#EFE8DA] dark:border-[#2C2820] bg-[#FFFFFF] dark:bg-[#151412] space-y-2"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                            {criterion.name}
                          </p>
                          <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                            {criterion.weightLabel}
                          </p>
                        </div>
                        <span className="font-mono text-sm font-bold tabular-nums text-[#1C1917] dark:text-[#F2EFE9] shrink-0">
                          {criterion.score10.toFixed(1)}/10
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#EAE6DE] dark:bg-[#262522] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${tier.barClass}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-xs text-[#44403C] dark:text-[#D6D3CD] leading-relaxed">
                        {criterion.assessment}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Committee Verdict */}
              <div className="p-3.5 rounded-lg bg-[#F5F1E8] dark:bg-[#141311] border border-[#EAE2D0] dark:border-[#2A261F] space-y-1">
                <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  Nhận xét Hội đồng / Giảng viên
                </p>
                <p className="text-xs sm:text-[13px] text-[#44403C] dark:text-[#D6D3CD] leading-relaxed">
                  {activeSession.rubric.committeeVerdict}
                </p>
              </div>

              {/* 3 Action Items before Exam / Defense */}
              {activeSession.rubric.actionItems.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    3 việc cần cải thiện trước ngày thi / bảo vệ
                  </p>
                  <ol className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {activeSession.rubric.actionItems.map((item, idx) => (
                      <li
                        key={idx}
                        className="p-3 rounded-lg border border-[#EFE8DA] dark:border-[#2C2820] bg-[#FFFFFF] dark:bg-[#151412] space-y-1"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-md bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-mono text-[11px] font-semibold inline-flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                            {item.title}
                          </span>
                        </div>
                        <p className="text-xs text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
                          {item.detail}
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </section>
          )}

          {/* Turn Evaluation Feed */}
          {!activeSession || activeSession.turns.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D8D3C8] dark:border-[#2F2D29] bg-[#FAF9F6]/60 dark:bg-[#161614]/60 px-6 py-10 text-center space-y-2">
              <Mic className="w-6 h-6 mx-auto text-[#8A837A]" />
              <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                Chưa có lượt nói nào trong buổi luyện này
              </p>
              <p className="text-xs text-[#6B655E] dark:text-[#9B958C] max-w-md mx-auto leading-relaxed">
                Chọn 1 trong 4 kịch bản phía trên rồi bấm <strong>Bắt đầu nói</strong>. Gemini 4 Audio sẽ nghe trực tiếp file ghi âm, chấm 3 chỉ số và sửa từng câu cho {anh.toLowerCase()}.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {activeSession.turns.map((turn, idx) => {
                const turnNumber = activeSession.turns.length - idx;
                const isSpeakingThis = speakingTurnId === turn.id;
                const scores = [
                  { label: 'Phát âm', value: turn.feedback.pronunciationScore },
                  { label: 'Diễn đạt / Ngữ pháp', value: turn.feedback.grammarScore },
                  { label: 'Nội dung', value: turn.feedback.contentScore },
                ];
                return (
                  <article
                    key={turn.id}
                    className="rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] bg-[#FFFFFF] dark:bg-[#181715] p-4 sm:p-5 space-y-4"
                  >
                    {/* Quiet Metadata Line (Zero-Pill) */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B655E] dark:text-[#9B958C]">
                      <div className="flex flex-wrap items-center gap-2 tabular-nums">
                        <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          Lượt {turnNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatTimer(turn.durationSeconds)}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {turn.model === 'gemini-4-neon'
                            ? 'Gemini 4 Neon'
                            : 'Gemini 4 Hydrogen'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatSessionDate(turn.timestamp)}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          isSpeakingThis
                            ? stopSpeechOutput()
                            : speakText(
                                `${turn.reply} ${turn.followUpQuestion}`,
                                SCENARIO_MAP[activeSession.scenario].speechLang,
                                turn.id
                              )
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                      >
                        {isSpeakingThis ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5" />
                            <span>Dừng đọc</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Đọc phản hồi</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Transcript & AI Reply */}
                    <div className="space-y-3">
                      <div className="p-3.5 rounded-lg bg-[#F5F3EE] dark:bg-[#121211] space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-medium text-[#6B655E] dark:text-[#9B958C]">
                            Bạn vừa nói
                          </p>
                          {storedAudioTurnIds.has(turn.id) && (
                            <button
                              type="button"
                              onClick={() => void togglePlayUserAudio(turn.id)}
                              className={`min-h-[28px] px-2.5 py-1 rounded-md border text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                playingAudioTurnId === turn.id
                                  ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#1C1917] dark:bg-[#F2EFE9] text-[#FAF9F6] dark:text-[#141312]'
                                  : 'border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#1C1917] dark:hover:border-[#F2EFE9]'
                              }`}
                            >
                              {playingAudioTurnId === turn.id ? (
                                <>
                                  <Pause className="w-3 h-3" />
                                  <span>Dừng giọng anh</span>
                                </>
                              ) : (
                                <>
                                  <Play className="w-3 h-3 fill-current" />
                                  <span>Nghe lại giọng anh</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                        <p className="text-sm text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed">
                          {turn.transcript}
                        </p>
                      </div>

                      <div className="space-y-1">
                        <p className="text-xs font-medium text-[#6B655E] dark:text-[#9B958C]">
                          Phản hồi · {SCENARIO_MAP[activeSession.scenario].roleLabel}
                        </p>
                        <p className="text-sm sm:text-[15px] text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed">
                          {turn.reply}
                        </p>
                      </div>
                    </div>

                    {/* 3-Metric Score Strip */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#EFECE6] dark:border-[#262522]">
                      {scores.map((sc) => {
                        const tier = getScoreTier(sc.value);
                        return (
                          <div key={sc.label} className="space-y-1.5">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                                {sc.label}
                              </span>
                              <span className="text-xs font-mono tabular-nums font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                {sc.value}/100{' '}
                                <span className={`font-sans font-medium ${tier.textClass}`}>
                                  · {tier.label}
                                </span>
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[#EAE6DE] dark:bg-[#262522] overflow-hidden">
                              <div
                                className={`h-full rounded-full ${tier.barClass}`}
                                style={{ width: `${sc.value}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Strengths */}
                    {turn.feedback.strengths.length > 0 && (
                      <div className="pt-3 border-t border-[#EFECE6] dark:border-[#262522] space-y-1.5">
                        <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          Điểm làm tốt
                        </p>
                        <ul className="space-y-1">
                          {turn.feedback.strengths.map((str, sIdx) => (
                            <li
                              key={sIdx}
                              className="flex items-start gap-2 text-xs sm:text-[13px] text-[#44403C] dark:text-[#D6D3CD] leading-relaxed"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                              <span>{str}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Specific Corrections: Bạn nói -> Nên nói + Side-by-side User Audio Replay */}
                    {turn.feedback.improvements.length > 0 && (
                      <div className="pt-3 border-t border-[#EFECE6] dark:border-[#262522] space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                            Sửa câu cụ thể (Bạn nói → Bản sửa mẫu Gemini 4)
                          </p>
                          {storedAudioTurnIds.has(turn.id) && (
                            <button
                              type="button"
                              onClick={() => void togglePlayUserAudio(turn.id)}
                              className={`min-h-[28px] px-2.5 py-1 rounded-md border text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                playingAudioTurnId === turn.id
                                  ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#1C1917] dark:bg-[#F2EFE9] text-[#FAF9F6] dark:text-[#141312]'
                                  : 'border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#1C1917] dark:hover:border-[#F2EFE9]'
                              }`}
                              title="Nghe lại đoạn thu âm thật của anh để đối chiếu phát âm & ngữ điệu với câu mẫu"
                            >
                              {playingAudioTurnId === turn.id ? (
                                <>
                                  <Pause className="w-3 h-3" />
                                  <span>Dừng giọng anh</span>
                                </>
                              ) : (
                                <>
                                  <Play className="w-3 h-3 fill-current" />
                                  <span>Nghe lại giọng anh</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                        <div className="divide-y divide-[#EFECE6] dark:divide-[#262522] rounded-lg border border-[#EAE6DE] dark:border-[#2A2926] bg-[#FAF9F6] dark:bg-[#141312]">
                          {turn.feedback.improvements.map((imp, iIdx) => {
                            const corrKey = buildCorrectionDedupeKey(imp.said, imp.better);
                            const isSaved =
                              Boolean(savedCorrectionKeys[corrKey]) ||
                              persistedCorrectionKeySet.has(corrKey);
                            const meta = SCENARIO_MAP[activeSession.scenario] || SCENARIOS[0];
                            const sampleSpeakId = `${turn.id}-sample-${iIdx}`;
                            const isSpeakingSample = speakingTurnId === sampleSpeakId;
                            return (
                              <div
                                key={iIdx}
                                className="p-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 text-xs sm:text-[13px]"
                              >
                                <div className="space-y-1.5 min-w-0 flex-1">
                                  <div className="flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-2">
                                    <span className="text-[#991B1B] dark:text-[#FCA5A5] line-through decoration-[#DC2626]/60">
                                      {imp.said}
                                    </span>
                                    <ArrowRight className="w-3.5 h-3.5 text-[#8A837A] shrink-0 hidden sm:inline self-center" />
                                    <span className="font-medium text-emerald-800 dark:text-emerald-300">
                                      {imp.better}
                                    </span>
                                  </div>
                                  {imp.why && (
                                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
                                      {imp.why}
                                    </p>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      isSpeakingSample
                                        ? stopSpeechOutput()
                                        : speakText(imp.better, meta.speechLang, sampleSpeakId)
                                    }
                                    className="h-8 px-2.5 rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#1C1917] dark:hover:border-[#F2EFE9] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                                    title="Nghe bản sửa mẫu để đối chiếu ngữ điệu"
                                  >
                                    {isSpeakingSample ? (
                                      <>
                                        <VolumeX className="w-3.5 h-3.5" />
                                        <span>Dừng mẫu</span>
                                      </>
                                    ) : (
                                      <>
                                        <Volume2 className="w-3.5 h-3.5" />
                                        <span>Nghe mẫu</span>
                                      </>
                                    )}
                                  </button>

                                  {onSaveImprovementToStudy && (
                                    <button
                                      type="button"
                                      disabled={isSaved}
                                      onClick={() => {
                                        if (isSaved) return;
                                        playSoftTap();
                                        const res = onSaveImprovementToStudy({
                                          scenario: activeSession.scenario,
                                          scenarioTitle: meta.title,
                                          scenarioShortTitle: meta.shortTitle,
                                          domain: meta.domain,
                                          topic: activeSession.topic || meta.title,
                                          said: imp.said,
                                          better: imp.better,
                                          why: imp.why || '',
                                        });
                                        if (res.saved || res.duplicate) {
                                          setSavedCorrectionKeys((prev) => ({
                                            ...prev,
                                            [corrKey]: true,
                                          }));
                                        }
                                      }}
                                      className={`h-8 px-2.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                                        isSaved
                                          ? 'border-emerald-300/80 dark:border-emerald-800/70 bg-emerald-50/90 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-300 cursor-default'
                                          : 'border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#1C1917] dark:hover:border-[#F2EFE9] cursor-pointer'
                                      }`}
                                      title={
                                        isSaved
                                          ? 'Câu sửa này đã được lưu vào Sổ lỗi sai và Thẻ nhớ SM-2'
                                          : `Lưu vào Sổ lỗi sai & bộ thẻ Luyện nói · ${meta.shortTitle}`
                                      }
                                    >
                                      {isSaved ? (
                                        <span>Đã lưu ✓</span>
                                      ) : (
                                        <>
                                          <BookmarkPlus className="w-3.5 h-3.5" />
                                          <span>Lưu Sổ lỗi sai &amp; Thẻ nhớ SM-2</span>
                                        </>
                                      )}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Follow-up Question */}
                    {turn.followUpQuestion && (
                      <div className="pt-3 border-t border-[#EFECE6] dark:border-[#262522] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-xs font-medium text-[#6B655E] dark:text-[#9B958C]">
                            Câu hỏi vặn tiếp theo
                          </p>
                          <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed">
                            {turn.followUpQuestion}
                          </p>
                        </div>
                        {idx === 0 && (
                          <button
                            type="button"
                            disabled={isRecording || analyzing}
                            onClick={() => void startRecording()}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#1C1917] dark:border-[#F2EFE9] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#1C1917] hover:text-[#FAF9F6] dark:hover:bg-[#F2EFE9] dark:hover:text-[#141312] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
                          >
                            Trả lời câu này
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Sidebar: Real Persisted Session History (4 cols on desktop) */}
        <aside
          className={`lg:col-span-4 space-y-4 min-w-0 ${
            mobilePanel === 'practice' ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] bg-[#FFFFFF] dark:bg-[#181715] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#EFECE6] dark:border-[#262522] flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 min-w-0">
                <History className="w-4 h-4 text-[#6B655E] dark:text-[#9B958C] shrink-0" />
                <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                  Lịch sử buổi luyện
                </h3>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#6B655E] dark:text-[#9B958C]">
                {sessions.length} buổi
              </span>
            </div>

            {sessions.length === 0 ? (
              <div className="p-6 text-center space-y-1.5">
                <Clock className="w-5 h-5 mx-auto text-[#A8A29E]" />
                <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  Chưa có buổi luyện nào được lưu
                </p>
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
                  Lịch sử chỉ lưu các lượt ghi âm thật của {anh.toLowerCase()} trên thiết bị này.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#EFECE6] dark:divide-[#262522] max-h-[540px] overflow-y-auto">
                {sessions.map((s) => {
                  const meta = SCENARIO_MAP[s.scenario] || SCENARIOS[0];
                  const avg = sessionAverageScore(s);
                  const selected = activeSessionId === s.id;
                  return (
                    <div
                      key={s.id}
                      className={`p-3.5 transition-colors flex items-start justify-between gap-2 ${
                        selected
                          ? 'bg-[#F5F3EE] dark:bg-[#22211E]'
                          : 'hover:bg-[#FAF9F6] dark:hover:bg-[#1E1D1A]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenSession(s)}
                        className="flex-1 min-w-0 text-left space-y-1 cursor-pointer"
                      >
                        <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] line-clamp-1">
                          {s.topic || meta.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                          <span>{meta.shortTitle}</span>
                          <span aria-hidden="true">·</span>
                          <span>{s.turns.length} lượt</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                            TB {avg}/100
                          </span>
                          {s.rubric && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono font-semibold text-[#92400E] dark:text-[#FBBF24]">
                                Rubric {s.rubric.overallScore10.toFixed(1)}/10
                              </span>
                            </>
                          )}
                        </div>
                        <p className="text-[11px] text-[#8A837A] tabular-nums">
                          {formatSessionDate(s.updatedAt)}
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteSession(s.id)}
                        className="p-1.5 rounded-md text-[#8A837A] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#2A1515] transition-colors shrink-0 cursor-pointer"
                        aria-label={`Xóa buổi luyện ${s.topic}`}
                        title="Xóa buổi luyện"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Headphones,
  Languages,
  Loader2,
  MessageCircle,
  Mic,
  PenTool,
  Plus,
  RotateCw,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  DOMAIN_MAP,
  DOMAINS,
  DomainId,
  Flashcard,
  FlashcardDeck,
  LanguageCoachFeedback,
  RoleplayTurn,
  SM2Rating,
  TutorContextInfo,
} from '../types';
import { calculateSM2, getTodayDateStr, isCardDue } from '../utils/sm2';
import { createId, formatShortDateVi } from '../utils/helpers';
import { speakText } from '../utils/audio';
import { runLanguageCoach, sendRoleplayMessage } from '../services/aiClient';
import { InlineRichText } from './RichText';
import { getAllowedPracticeModes, resolveDeckStudyDomain } from '../utils/flashcardDomain';

interface FlashcardsViewProps {
  decks: FlashcardDeck[];
  cards: Flashcard[];
  userName: string;
  companionName: string;
  unresolvedMistakesCount: number;
  initialDeckId?: string | null;
  onClearInitialDeck?: () => void;
  initialFilter?: 'mistakes' | null;
  onClearInitialFilter?: () => void;
  onJumpToMistakes: () => void;
  onCreateDeck: (deck: FlashcardDeck) => void;
  onDeleteDeck: (deckId: string) => void;
  onAddCards: (newCards: Flashcard[]) => void;
  onDeleteCard: (cardId: string) => void;
  onRateCard: (cardId: string, rating: SM2Rating) => void;
  onLogSession: (
    minutes: number,
    domain: DomainId,
    note: string,
    type: 'micro_review' | 'pomodoro' | 'quiz' | 'manual'
  ) => void;
  onActiveContextChange?: (ctx: TutorContextInfo | null) => void;
}

type PracticeMode = 'sm2' | 'cloze' | 'dictation';

const MISTAKE_VIRTUAL_DECK_ID = '__mistakes__';

function isMistakeCard(card: Flashcard): boolean {
  return Boolean(card.sourceMistakeId || card.tags?.includes('#so-loi-sai'));
}

interface RoleplayScenario {
  id: string;
  title: string;
  subtitle: string;
  openingEnglish: string;
  openingNote: string;
}

const ROLEPLAY_SCENARIOS: RoleplayScenario[] = [
  {
    id: 'tech_interview',
    title: 'Phỏng vấn Kỹ thuật (Frontend / System Design) 💻',
    subtitle: 'Luyện giải thích kiến trúc, trade-offs & tối ưu hiệu năng bằng tiếng Anh tự nhiên.',
    openingEnglish:
      "Hi! Thanks for joining today's technical discussion. Could you walk me through a performance bottleneck you recently solved in a web application?",
    openingNote: 'Em đóng vai Tech Lead thân thiện nhé, anh cứ trả lời tự nhiên bằng tiếng Anh để em góp ý cho anh ✨',
  },
  {
    id: 'daily_standup',
    title: 'Daily Standup cùng Team Kỹ sư ☕',
    subtitle: 'Trình bày tiến độ hôm qua, kế hoạch hôm nay và điểm vướng mắc ngắn gọn, chuyên nghiệp.',
    openingEnglish:
      "Good morning! Ready for our quick standup? What did you ship yesterday, and is anything blocking your current sprint tasks?",
    openingNote: 'Mình khởi động cuộc họp sáng nhẹ nhàng cùng em nhé anh 💛',
  },
  {
    id: 'evening_chat',
    title: 'Trò chuyện Buổi tối Thư giãn 🌙',
    subtitle: 'Thực hành phản xạ giao tiếp đời thường, kể về sách hay hoặc dự án cá nhân.',
    openingEnglish:
      "Hey there! You've worked hard today. Grab a warm cup of tea and tell me—what was the most interesting thing you learned or read recently?",
    openingNote: 'Không áp lực ngữ pháp đâu anh, cứ kể cho em nghe điều anh thích nhất hôm nay nhé ☕',
  },
  {
    id: 'ielts_part3',
    title: 'Thảo luận Học thuật (IELTS Speaking Part 3) 🌿',
    subtitle: 'Luyện lập luận sâu, mở rộng ý và dùng collocations tự nhiên về công nghệ & giáo dục.',
    openingEnglish:
      'To what extent do you think artificial intelligence will reshape how people acquire deep technical skills over the next decade?',
    openingNote: 'Anh thử nêu quan điểm kèm 1 ví dụ thực tế nhé, em sẽ chấm sắc thái từ vựng giúp anh 📖',
  },
];

function extractClozeChallenge(card: Flashcard): {
  promptSentence: string;
  answer: string;
  clue: string;
  fullSentence: string;
} {
  const cleanExample = (card.example || '').trim();
  const explicitMatch = cleanExample.match(/\{\{([^}]+)\}\}/);
  if (explicitMatch) {
    const answer = explicitMatch[1].trim();
    const promptSentence = cleanExample.replace(/\{\{[^}]+\}\}/, '________');
    const fullSentence = cleanExample.replace(/\{\{([^}]+)\}\}/g, '$1');
    return {
      promptSentence,
      answer,
      clue: card.back,
      fullSentence,
    };
  }

  // Fallback: extract key English term from front (before parentheses/dash) and mask in example if found
  const cleanTerm = card.front.split(/[(\-–—:]/)[0].trim();
  if (cleanExample && cleanTerm.length >= 3) {
    const escaped = cleanTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    if (regex.test(cleanExample)) {
      return {
        promptSentence: cleanExample.replace(regex, '________'),
        answer: cleanExample.match(regex)?.[0] || cleanTerm,
        clue: card.back,
        fullSentence: cleanExample,
      };
    }
  }

  // Final fallback: ask user to recall the term/concept from its meaning
  return {
    promptSentence: `Khái niệm / thuật ngữ nào tương ứng với định nghĩa sau?\n“${card.back}”`,
    answer: cleanTerm || card.front,
    clue: cleanExample ? `Gợi ý ngữ cảnh: ${cleanExample.replace(/\{\{|\}\}/g, '')}` : 'Gõ thuật ngữ chính xác ở mặt trước của thẻ.',
    fullSentence: `${card.front} — ${card.back}`,
  };
}

function normalizeForCompare(str: string): string {
  return str
    .toLowerCase()
    .replace(/[.,!?;:'"“”()\[\]{}\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripClozeBraces(str?: string): string {
  return (str || '').replace(/\{\{|\}\}/g, '');
}

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({
  decks,
  cards,
  userName,
  companionName,
  unresolvedMistakesCount,
  initialDeckId,
  onClearInitialDeck,
  initialFilter,
  onClearInitialFilter,
  onJumpToMistakes,
  onCreateDeck,
  onDeleteDeck,
  onAddCards,
  onDeleteCard,
  onRateCard,
  onLogSession,
  onActiveContextChange,
}) => {
  const todayStr = getTodayDateStr();
  const displayUser = userName.trim() || 'Anh';
  const displayCompanion = companionName.trim() || 'Em';

  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
  const [mode, setMode] = useState<'overview' | 'study' | 'manage' | 'roleplay'>('overview');
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('sm2');
  const [domainFilter, setDomainFilter] = useState<DomainId | 'all' | 'mistakes'>('all');
  const [dailyCapEnabled, setDailyCapEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      return window.localStorage.getItem('scholaros_sm2_daily_cap_v1') !== 'false';
    } catch {
      return true;
    }
  });

  // Study Session State
  const [studyQueue, setStudyQueue] = useState<string[]>([]);
  const [studyIndex, setStudyIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [sessionDone, setSessionDone] = useState(false);
  const [studyFeedback, setStudyFeedback] = useState<{ tone: 'ok' | 'nudge'; message: string } | null>(null);

  // Cloze Deletion State
  const [clozeInput, setClozeInput] = useState('');
  const [clozeChecked, setClozeChecked] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [clozeShowHint, setClozeShowHint] = useState(false);

  // Dictation State
  const [dictationInput, setDictationInput] = useState('');
  const [dictationChecked, setDictationChecked] = useState(false);
  const [dictationScorePct, setDictationScorePct] = useState<number | null>(null);

  // Language Coach State
  const [coachOpen, setCoachOpen] = useState(true);
  const [coachSentence, setCoachSentence] = useState('');
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [coachResult, setCoachResult] = useState<LanguageCoachFeedback | null>(null);

  // AI Roleplay State
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(ROLEPLAY_SCENARIOS[0].id);
  const [roleplayTurns, setRoleplayTurns] = useState<RoleplayTurn[]>(() => [
    {
      id: createId('rp'),
      role: 'assistant',
      text: ROLEPLAY_SCENARIOS[0].openingEnglish,
      warmNote: ROLEPLAY_SCENARIOS[0].openingNote,
    },
  ]);
  const [roleplayInput, setRoleplayInput] = useState('');
  const [roleplayLoading, setRoleplayLoading] = useState(false);
  const [roleplayError, setRoleplayError] = useState<string | null>(null);
  const roleplayEndRef = useRef<HTMLDivElement | null>(null);

  // Create Deck Modal
  const [newDeckOpen, setNewDeckOpen] = useState(false);
  const [deckTitle, setDeckTitle] = useState('');
  const [deckDesc, setDeckDesc] = useState('');
  const [deckDomain, setDeckDomain] = useState<DomainId>('it');
  const [deckIsLang, setDeckIsLang] = useState(false);
  const [deckSpeechLang, setDeckSpeechLang] = useState('en-US');

  // Bulk Import Modal
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');

  // Single Card Form (in manage view)
  const [newFront, setNewFront] = useState('');
  const [newIpa, setNewIpa] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newExample, setNewExample] = useState('');

  // Pronunciation Practice (IPA + TTS + Web Speech Recognition)
  const [speechAccent, setSpeechAccent] = useState<'en-US' | 'en-GB'>('en-US');
  const [speechRate, setSpeechRate] = useState<0.75 | 1.0>(1.0);
  const [isListening, setIsListening] = useState(false);
  const [speechTranscript, setSpeechTranscript] = useState<string | null>(null);
  const [speechScore, setSpeechScore] = useState<number | null>(null);
  const [speechFeedback, setSpeechFeedback] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const recognitionRef = useRef<{ abort: () => void } | null>(null);

  const mistakeCards = useMemo(() => cards.filter(isMistakeCard), [cards]);
  const mistakeDueCount = useMemo(
    () => mistakeCards.filter((c) => isCardDue(c, todayStr)).length,
    [mistakeCards, todayStr]
  );

  const activeDeck = useMemo<FlashcardDeck | null>(() => {
    if (selectedDeckId === MISTAKE_VIRTUAL_DECK_ID) {
      return {
        id: MISTAKE_VIRTUAL_DECK_ID,
        title: 'Thẻ nhớ từ Sổ lỗi sai (#so-loi-sai)',
        description: 'Ôn riêng các thẻ xuất phát từ Sổ lỗi sai theo chu kỳ lặp lại ngắt quãng SM-2.',
        domain: 'it',
        isLanguageDeck: false,
        speechLang: 'vi-VN',
        createdAt: todayStr,
      };
    }
    return decks.find((d) => d.id === selectedDeckId) || null;
  }, [decks, selectedDeckId, todayStr]);

  const activeStudyDomain = useMemo(
    () => (activeDeck ? resolveDeckStudyDomain(activeDeck) : 'concept'),
    [activeDeck]
  );
  const allowedPracticeModes = useMemo(
    () => getAllowedPracticeModes(activeStudyDomain),
    [activeStudyDomain]
  );
  const showLanguageCoach = activeStudyDomain === 'language' && coachOpen;

  useEffect(() => {
    if (!allowedPracticeModes.includes(practiceMode)) {
      setPracticeMode('sm2');
    }
  }, [activeDeck?.id, allowedPracticeModes, practiceMode]);

  useEffect(() => {
    if (activeDeck?.speechLang === 'en-GB') {
      setSpeechAccent('en-GB');
    } else if (activeDeck?.speechLang === 'en-US') {
      setSpeechAccent('en-US');
    }
  }, [activeDeck?.id, activeDeck?.speechLang]);

  const deckCards = useMemo(() => {
    if (!selectedDeckId) return [];
    if (selectedDeckId === MISTAKE_VIRTUAL_DECK_ID) return mistakeCards;
    return cards.filter((c) => c.deckId === selectedDeckId);
  }, [cards, mistakeCards, selectedDeckId]);

  const currentCard = useMemo(() => {
    const id = studyQueue[studyIndex];
    return cards.find((c) => c.id === id) || null;
  }, [cards, studyQueue, studyIndex]);

  const pronounceTarget = useMemo(() => {
    if (!currentCard) return '';
    return currentCard.front.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  }, [currentCard]);

  const currentCloze = useMemo(
    () => (currentCard ? extractClozeChallenge(currentCard) : null),
    [currentCard]
  );

  const dictationTargetText = useMemo(() => {
    if (!currentCard) return '';
    const ex = stripClozeBraces(currentCard.example).trim();
    return ex.length >= 12 ? ex : currentCard.front;
  }, [currentCard]);

  const activeScenario = useMemo(
    () => ROLEPLAY_SCENARIOS.find((s) => s.id === selectedScenarioId) || ROLEPLAY_SCENARIOS[0],
    [selectedScenarioId]
  );

  useEffect(() => {
    roleplayEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [roleplayTurns, roleplayLoading]);

  useEffect(() => {
    if (!onActiveContextChange) return;
    if (mode === 'study' && currentCard && activeDeck) {
      onActiveContextChange({
        id: `fc-${currentCard.id}`,
        kind: 'flashcard',
        label: `Thẻ nhớ · ${activeDeck.title}`,
        title: currentCard.front,
        content: `Bộ thẻ: ${activeDeck.title}\nMặt trước: ${currentCard.front}\nMặt sau: ${currentCard.back}${
          currentCard.example ? `\nVí dụ: ${currentCard.example.replace(/\{\{|\}\}/g, '')}` : ''
        }`,
        domain: activeDeck.domain,
      });
      return;
    }
    if (activeDeck) {
      onActiveContextChange({
        id: `deck-${activeDeck.id}`,
        kind: 'flashcard',
        label: `Bộ thẻ · ${activeDeck.title}`,
        title: activeDeck.title,
        content: `Bộ thẻ: ${activeDeck.title}\nMô tả: ${activeDeck.description}\nTổng số thẻ: ${deckCards.length}`,
        domain: activeDeck.domain,
      });
      return;
    }
    onActiveContextChange(null);
  }, [mode, currentCard, activeDeck, deckCards.length, onActiveContextChange]);

  const resetDrillStates = () => {
    setFlipped(false);
    setClozeInput('');
    setClozeChecked('idle');
    setClozeShowHint(false);
    setDictationInput('');
    setDictationChecked(false);
    setDictationScorePct(null);
    setCoachSentence('');
    setCoachResult(null);
    setCoachError(null);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setSpeechTranscript(null);
    setSpeechScore(null);
    setSpeechFeedback(null);
    setSpeechError(null);
  };

  const MAX_NEW_CARDS_PER_SESSION = 15;
  const MAX_REVIEW_CARDS_PER_SESSION = 90;

  const startStudyDeck = (deckId: string, reviewAll = false, initialPractice: PracticeMode = 'sm2') => {
    const list =
      deckId === MISTAKE_VIRTUAL_DECK_ID
        ? cards.filter(isMistakeCard)
        : cards.filter((c) => c.deckId === deckId);
    const due = list.filter((c) => isCardDue(c, todayStr));
    const pool = reviewAll || due.length === 0 ? list : due;

    let queueCards = pool;
    if (!reviewAll && dailyCapEnabled) {
      // Anti-Burnout V2 order: Error Log / Mistake cards first, then active reviews (<= 90 total), new cards capped at 15/day
      const mistakeQueue = pool.filter((c) => isMistakeCard(c));
      const reviewQueue = pool.filter((c) => !isMistakeCard(c) && c.repetitions > 0);
      const newQueue = pool.filter((c) => !isMistakeCard(c) && c.repetitions === 0).slice(0, MAX_NEW_CARDS_PER_SESSION);
      queueCards = [...mistakeQueue, ...reviewQueue, ...newQueue].slice(0, MAX_REVIEW_CARDS_PER_SESSION);
    }

    const queue = queueCards.map((c) => c.id);
    setSelectedDeckId(deckId);
    setStudyQueue(queue);
    setStudyIndex(0);
    setReviewedCount(0);
    setSessionDone(queue.length === 0);
    setStudyFeedback(null);
    setPracticeMode(initialPractice);
    resetDrillStates();
    setMode('study');
  };

  useEffect(() => {
    if (!initialDeckId) return;
    const exists = decks.some((d) => d.id === initialDeckId);
    if (exists) {
      startStudyDeck(initialDeckId, false, 'sm2');
    }
    onClearInitialDeck?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDeckId]);

  useEffect(() => {
    if (initialFilter === 'mistakes') {
      setMode('overview');
      setDomainFilter('mistakes');
      onClearInitialFilter?.();
    }
  }, [initialFilter, onClearInitialFilter]);

  const handleRate = (rating: SM2Rating) => {
    if (!currentCard || !activeDeck) return;
    onRateCard(currentCard.id, rating);
    const nextReviewed = reviewedCount + 1;
    setReviewedCount(nextReviewed);
    resetDrillStates();

    if (rating >= 3) {
      setStudyFeedback({
        tone: 'ok',
        message: `Chuẩn rồi ${displayUser.toLowerCase()} ơi ✨ ${displayCompanion} đã giãn lịch ôn thẻ vừa rồi ra xa hơn nhé.`,
      });
    } else {
      setStudyFeedback({
        tone: 'nudge',
        message: `Không sao đâu, ${displayCompanion.toLowerCase()} lưu thẻ vừa rồi vào hàng chờ để lát mình vá chắc hơn nhé 💛`,
      });
    }

    let updatedQueue = studyQueue;
    if (rating === 1) {
      updatedQueue = [...studyQueue, currentCard.id];
      setStudyQueue(updatedQueue);
    }

    if (studyIndex + 1 >= updatedQueue.length) {
      setSessionDone(true);
      onLogSession(
        Math.max(2, Math.round(nextReviewed * 0.7)),
        activeDeck.domain,
        `Ôn SM-2: ${activeDeck.title} (${nextReviewed} lượt thẻ)`,
        'micro_review'
      );
    } else {
      setStudyIndex((prev) => prev + 1);
    }
  };

  // Keyboard shortcuts during 3D SM-2 study: Space to flip, 1-4 to rate
  useEffect(() => {
    if (mode !== 'study' || practiceMode !== 'sm2' || sessionDone || !currentCard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        handleRate(Number(e.key) as SM2Rating);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleCheckCloze = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCloze || !clozeInput.trim()) return;
    const expected = normalizeForCompare(currentCloze.answer);
    const actual = normalizeForCompare(clozeInput);
    if (actual === expected || (expected.length >= 6 && actual.includes(expected))) {
      setClozeChecked('correct');
    } else {
      setClozeChecked('wrong');
    }
  };

  const handleCheckDictation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dictationTargetText || !dictationInput.trim()) return;
    const targetWords = normalizeForCompare(dictationTargetText).split(' ').filter(Boolean);
    const typedWords = normalizeForCompare(dictationInput).split(' ').filter(Boolean);
    const typedSet = [...typedWords];
    let matched = 0;
    for (const w of targetWords) {
      const idx = typedSet.indexOf(w);
      if (idx !== -1) {
        matched += 1;
        typedSet.splice(idx, 1);
      }
    }
    const pct = Math.round((matched / Math.max(1, targetWords.length)) * 100);
    setDictationScorePct(pct);
    setDictationChecked(true);
  };

  const handleSelectScenario = (scenarioId: string) => {
    const sc = ROLEPLAY_SCENARIOS.find((s) => s.id === scenarioId) || ROLEPLAY_SCENARIOS[0];
    setSelectedScenarioId(sc.id);
    setRoleplayTurns([
      {
        id: createId('rp'),
        role: 'assistant',
        text: sc.openingEnglish,
        warmNote: sc.openingNote,
      },
    ]);
    setRoleplayInput('');
    setRoleplayError(null);
  };

  const handleSendRoleplay = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = roleplayInput.trim();
    if (!trimmed || roleplayLoading) return;
    const userTurn: RoleplayTurn = {
      id: createId('rp'),
      role: 'user',
      text: trimmed,
    };
    const nextTurns = [...roleplayTurns, userTurn];
    setRoleplayTurns(nextTurns);
    setRoleplayInput('');
    setRoleplayError(null);
    setRoleplayLoading(true);
    try {
      const res = await sendRoleplayMessage({
        scenario: `${activeScenario.title} — ${activeScenario.subtitle}`,
        userMessage: trimmed,
        history: nextTurns.slice(-8).map((t) => ({ role: t.role, text: t.text })),
        userName: displayUser,
        companionName: displayCompanion,
      });
      setRoleplayTurns((prev) => [
        ...prev,
        {
          id: createId('rp'),
          role: 'assistant',
          text: res.replyEnglish,
          correction: res.correction,
          naturalAlternative: res.naturalAlternative,
          warmNote: res.warmNote,
        },
      ]);
      onLogSession(2, 'language', `Hội thoại AI cùng ${displayCompanion}: ${activeScenario.title}`, 'micro_review');
    } catch (err) {
      setRoleplayError(
        err instanceof Error
          ? err.message
          : `${displayCompanion} tạm mất kết nối một chút, ${displayUser.toLowerCase()} gửi lại giúp em nhé ☕`
      );
    } finally {
      setRoleplayLoading(false);
    }
  };

  const handleCreateDeckSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deckTitle.trim()) return;
    const newDeck: FlashcardDeck = {
      id: createId('deck'),
      title: deckTitle.trim(),
      description: deckDesc.trim() || `Bộ thẻ ôn tập SM-2 ${displayCompanion.toLowerCase()} giữ cùng ${displayUser.toLowerCase()}.`,
      domain: deckDomain,
      isLanguageDeck: deckIsLang,
      speechLang: deckSpeechLang,
      createdAt: todayStr,
    };
    onCreateDeck(newDeck);
    setDeckTitle('');
    setDeckDesc('');
    setNewDeckOpen(false);
  };

  const handleAddSingleCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeckId || !newFront.trim() || !newBack.trim()) return;
    const card: Flashcard = {
      id: createId('card'),
      deckId: selectedDeckId,
      front: newFront.trim(),
      ipa: newIpa.trim() || undefined,
      back: newBack.trim(),
      example: newExample.trim() || undefined,
      interval: 0,
      easeFactor: 2.5,
      repetitions: 0,
      lapses: 0,
      nextReview: todayStr,
    };
    onAddCards([card]);
    setNewFront('');
    setNewIpa('');
    setNewBack('');
    setNewExample('');
  };

  const handlePronounceCheck = () => {
    if (!pronounceTarget) return;
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: ((e: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        abort: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: ((e: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        abort: () => void;
      };
    };

    const SpeechRecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      setSpeechError(
        'Trình duyệt hiện tại chưa hỗ trợ nhận diện giọng nói (SpeechRecognition). Anh hãy dùng Chrome/Edge hoặc nghe phát âm mẫu nhé 🎧'
      );
      return;
    }

    setSpeechError(null);
    setSpeechTranscript(null);
    setSpeechScore(null);
    setSpeechFeedback(null);

    try {
      const rec = new SpeechRecognitionCtor();
      rec.lang = speechAccent;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      recognitionRef.current = rec;

      rec.onresult = (event) => {
        const spoken = event.results?.[0]?.[0]?.transcript || '';
        setSpeechTranscript(spoken);

        const targetWords = normalizeForCompare(pronounceTarget).split(' ').filter(Boolean);
        const spokenWords = normalizeForCompare(spoken).split(' ').filter(Boolean);
        const pool = [...spokenWords];
        let matched = 0;
        for (const w of targetWords) {
          const idx = pool.indexOf(w);
          if (idx !== -1) {
            matched += 1;
            pool.splice(idx, 1);
          }
        }
        const wordPct = Math.round((matched / Math.max(1, targetWords.length)) * 100);
        const cleanTarget = normalizeForCompare(pronounceTarget);
        const cleanSpoken = normalizeForCompare(spoken);
        const finalScore = cleanSpoken === cleanTarget ? 100 : wordPct;
        setSpeechScore(finalScore);

        if (finalScore >= 85) {
          setSpeechFeedback(`Phát âm rất chuẩn rồi ${displayUser.toLowerCase()} ơi ✨`);
        } else if (finalScore >= 50) {
          setSpeechFeedback(`Gần chuẩn rồi, ${displayUser.toLowerCase()} nghe chậm 0.75x và thử lại thêm một nhịp nhé 💛`);
        } else {
          setSpeechFeedback(`${displayCompanion} nghe thấy “${spoken}” — anh thử nhấn rõ âm tiết theo phiên âm IPA nhé ☕`);
        }
      };

      rec.onerror = (err) => {
        if (err.error === 'not-allowed') {
          setSpeechError('Trình duyệt chưa được cấp quyền Micro. Anh bật quyền Micro rồi thử lại nhé.');
        } else if (err.error !== 'aborted') {
          setSpeechError(`Chưa bắt được giọng nói (${err.error || 'no-speech'}). Anh thử nói gần micro hơn nhé.`);
        }
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      setSpeechError('Không thể khởi tạo micro lúc này.');
    }
  };

  const handleBulkImport = () => {
    if (!selectedDeckId || !bulkText.trim()) return;
    const lines = bulkText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const created: Flashcard[] = [];
    for (const line of lines) {
      const parts = line.split('|').map((p) => p.trim());
      if (parts.length >= 2 && parts[0] && parts[1]) {
        created.push({
          id: createId('card'),
          deckId: selectedDeckId,
          front: parts[0],
          back: parts[1],
          example: parts[2] || undefined,
          interval: 0,
          easeFactor: 2.5,
          repetitions: 0,
          lapses: 0,
          nextReview: todayStr,
        });
      }
    }
    if (created.length > 0) {
      onAddCards(created);
      setBulkText('');
      setBulkOpen(false);
    }
  };

  const handleCheckLanguageCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCard || !coachSentence.trim() || coachLoading) return;
    setCoachError(null);
    setCoachLoading(true);
    try {
      const res = await runLanguageCoach({
        front: currentCard.front,
        back: currentCard.back,
        example: stripClozeBraces(currentCard.example),
        userSentence: coachSentence.trim(),
        userName: displayUser,
        companionName: displayCompanion,
      });
      setCoachResult(res);
    } catch (err) {
      setCoachError(
        err instanceof Error
          ? err.message
          : `${displayCompanion} chưa kết nối được Huấn luyện viên Ngôn ngữ lúc này.`
      );
    } finally {
      setCoachLoading(false);
    }
  };

  const filteredDecks =
    domainFilter === 'mistakes'
      ? []
      : decks.filter((d) => domainFilter === 'all' || d.domain === domainFilter);

  // ---------------- AI ROLEPLAY CONVERSATION VIEW ----------------
  if (mode === 'roleplay') {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E6E2DA] dark:border-[#2D2B28]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMode('overview')}
              className="inline-flex items-center gap-1.5 text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kho thẻ nhớ</span>
            </button>
            <span className="text-[#D6D1C8] dark:text-[#3A3733]">/</span>
            <h1 className="text-lg sm:text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              Hội thoại Ngoại ngữ cùng {displayCompanion} 🌿
            </h1>
          </div>
          <span className="text-xs text-[#6B655E] dark:text-[#9B958C]">
            Gõ tiếng Anh tự nhiên · {displayCompanion} sửa lỗi & gợi ý câu bản xứ giúp {displayUser.toLowerCase()} ✨
          </span>
        </div>

        {/* Scenario Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {ROLEPLAY_SCENARIOS.map((sc) => {
            const active = sc.id === selectedScenarioId;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => handleSelectScenario(sc.id)}
                className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                    : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#A8A29E]'
                }`}
              >
                <p className="text-xs font-semibold leading-snug">{sc.title}</p>
                <p
                  className={`mt-1 text-[11px] leading-relaxed ${
                    active ? 'opacity-80' : 'text-[#6B655E] dark:text-[#9B958C]'
                  }`}
                >
                  {sc.subtitle}
                </p>
              </button>
            );
          })}
        </div>

        {/* Chat Thread */}
        <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-col min-h-[420px] max-h-[60vh]">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {roleplayTurns.map((turn) => (
              <div
                key={turn.id}
                className={`flex flex-col ${turn.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    turn.role === 'user'
                      ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]'
                      : 'bg-[#F5F3EE] dark:bg-[#24221F] text-[#1C1917] dark:text-[#F2EFE9] border border-[#E6E2DA] dark:border-[#34322E]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="whitespace-pre-wrap">{turn.text}</p>
                    {turn.role === 'assistant' && (
                      <button
                        type="button"
                        onClick={() => speakText(turn.text, 'en-US', 0.94)}
                        className="p-1 rounded hover:bg-[#EAE6DE] dark:hover:bg-[#2D2B28] text-[#6B655E] dark:text-[#9B958C] shrink-0 cursor-pointer"
                        title="Nghe phát âm câu này"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Vietnamese feedback card from companion */}
                  {turn.role === 'assistant' &&
                    (turn.correction || turn.naturalAlternative || turn.warmNote) && (
                      <div className="mt-3 pt-2.5 border-t border-[#E6E2DA] dark:border-[#34322E] space-y-1.5 text-xs">
                        {turn.correction && (
                          <p className="text-[#44403C] dark:text-[#D6D1C8]">
                            <strong className="font-semibold">Góp ý nhẹ:</strong> {turn.correction}
                          </p>
                        )}
                        {turn.naturalAlternative && (
                          <p className="text-[#44403C] dark:text-[#D6D1C8]">
                            <strong className="font-semibold">Cách nói bản xứ:</strong>{' '}
                            <span className="italic">“{turn.naturalAlternative}”</span>
                          </p>
                        )}
                        {turn.warmNote && (
                          <p className="text-[#6B655E] dark:text-[#9B958C]">{turn.warmNote}</p>
                        )}
                      </div>
                    )}
                </div>
              </div>
            ))}
            {roleplayLoading && (
              <div className="flex items-center gap-2 text-xs text-[#6B655E] dark:text-[#9B958C]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{displayCompanion} đang lắng nghe và suy nghĩ câu trả lời cho {displayUser.toLowerCase()}...</span>
              </div>
            )}
            <div ref={roleplayEndRef} />
          </div>

          {roleplayError && (
            <div className="mx-5 mb-3 p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#2A1515] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
              {roleplayError}
            </div>
          )}

          <form
            onSubmit={handleSendRoleplay}
            className="p-3.5 border-t border-[#E6E2DA] dark:border-[#2D2B28] flex items-center gap-2.5"
          >
            <input
              type="text"
              value={roleplayInput}
              onChange={(e) => setRoleplayInput(e.target.value)}
              placeholder={`Trả lời ${displayCompanion.toLowerCase()} bằng tiếng Anh tại đây...`}
              className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9B958C] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
            />
            <button
              type="submit"
              disabled={roleplayLoading || !roleplayInput.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Gửi</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ---------------- STUDY RUNNER VIEW ----------------
  if (mode === 'study' && activeDeck) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E6E2DA] dark:border-[#2D2B28]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMode('overview')}
              className="inline-flex items-center gap-1.5 text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Tất cả bộ thẻ</span>
            </button>
            <span className="text-[#D6D1C8] dark:text-[#3A3733]">/</span>
            <h1 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
              {activeDeck.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Active Practice Mode Switcher */}
            {allowedPracticeModes.length > 1 ? (
              <div className="inline-flex p-0.5 rounded-lg bg-[#F3F1EC] dark:bg-[#22201E]">
                {(
                  [
                    { id: 'sm2', label: 'Lật thẻ 3D', icon: RotateCw },
                    { id: 'cloze', label: 'Điền khuyết', icon: PenTool },
                    { id: 'dictation', label: 'Nghe & gõ lại', icon: Headphones },
                  ] as const
                )
                  .filter((item) => allowedPracticeModes.includes(item.id))
                  .map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setPracticeMode(id);
                        resetDrillStates();
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs transition-colors whitespace-nowrap cursor-pointer ${
                        practiceMode === id
                          ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                          : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
              </div>
            ) : (
              <span className="px-2.5 py-1 rounded-md bg-[#F3F1EC] dark:bg-[#22201E] text-xs font-medium text-[#57534E] dark:text-[#B5AFA6]">
                Chế độ: Active Recall (SM-2)
              </span>
            )}

            {!sessionDone && (
              <span className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums px-1">
                Thẻ {Math.min(studyIndex + 1, studyQueue.length)}/{studyQueue.length}
              </span>
            )}

            {activeStudyDomain === 'language' && (
              <button
                type="button"
                onClick={() => setCoachOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap cursor-pointer ${
                  coachOpen
                    ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                    : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#1C1917] dark:text-[#F2EFE9]'
                }`}
              >
                <Languages className="w-3.5 h-3.5" />
                <span>Luyện đặt câu cùng {displayCompanion}</span>
              </button>
            )}
          </div>
        </div>

        {sessionDone || !currentCard ? (
          <div className="max-w-lg mx-auto py-16 text-center space-y-4">
            <div className="w-11 h-11 rounded-full border border-[#15803D] text-[#15803D] dark:border-[#4ADE80] dark:text-[#4ADE80] mx-auto flex items-center justify-center">
              <Check className="w-5 h-5" />
            </div>
            <h2 className="text-2xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              {displayUser} giỏi quá, hoàn thành phiên ôn rồi ✨
            </h2>
            <p className="text-sm text-[#6B655E] dark:text-[#9B958C] tabular-nums leading-relaxed">
              {displayCompanion} đã cập nhật lịch lặp lại SM-2 cho {reviewedCount} lượt thẻ trong bộ “{activeDeck.title}”. Nghỉ mắt một chút uống ngụm nước nhé {displayUser.toLowerCase()} 💛
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setMode('overview')}
                className="px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
              >
                Quay lại kho bộ thẻ
              </button>
              <button
                type="button"
                onClick={() => startStudyDeck(activeDeck.id, true, practiceMode)}
                className="px-4 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
              >
                Ôn thêm một vòng nữa
              </button>
            </div>
          </div>
        ) : (
          <div className={`grid grid-cols-1 ${showLanguageCoach ? 'lg:grid-cols-12' : ''} gap-6 items-start`}>
            {/* Primary Study Stage */}
            <div className={showLanguageCoach ? 'lg:col-span-7 space-y-5' : 'max-w-2xl mx-auto w-full space-y-5'}>
              {/* Progress Bar */}
              <div className="h-1 w-full rounded-full bg-[#EAE6DE] dark:bg-[#2A2825] overflow-hidden">
                <div
                  className="h-full bg-[#1C1917] dark:bg-[#F2EFE9] transition-all duration-300"
                  style={{ width: `${Math.round(((studyIndex + 1) / studyQueue.length) * 100)}%` }}
                />
              </div>

              {/* Pronunciation Practice Bar (IPA + TTS + Speech Recognition — Language domain only) */}
              {activeStudyDomain === 'language' && (
              <div className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#181715] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C]">
                      Luyện phát âm
                    </span>
                    {currentCard.ipa && (
                      <span className="px-2 py-0.5 rounded bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E6E2DA] dark:border-[#2D2B28] text-xs font-mono text-[#1C1917] dark:text-[#F2EFE9]">
                        {currentCard.ipa}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="inline-flex p-0.5 rounded-md bg-[#EAE6DE] dark:bg-[#24221F] text-[11px]">
                      {(['en-US', 'en-GB'] as const).map((acc) => (
                        <button
                          key={acc}
                          type="button"
                          onClick={() => setSpeechAccent(acc)}
                          className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
                            speechAccent === acc
                              ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                              : 'text-[#6B655E] dark:text-[#9B958C]'
                          }`}
                        >
                          {acc === 'en-US' ? 'US' : 'UK'}
                        </button>
                      ))}
                    </div>

                    <div className="inline-flex p-0.5 rounded-md bg-[#EAE6DE] dark:bg-[#24221F] text-[11px] tabular-nums">
                      {([
                        { rate: 0.75 as const, label: '0.75x Chậm' },
                        { rate: 1.0 as const, label: '1.0x Chuẩn' },
                      ]).map((sp) => (
                        <button
                          key={sp.rate}
                          type="button"
                          onClick={() => setSpeechRate(sp.rate)}
                          className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
                            speechRate === sp.rate
                              ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                              : 'text-[#6B655E] dark:text-[#9B958C]'
                          }`}
                        >
                          {sp.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => speakText(pronounceTarget, speechAccent, speechRate)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Nghe</span>
                    </button>

                    <button
                      type="button"
                      onClick={handlePronounceCheck}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                        isListening
                          ? 'bg-[#B91C1C] text-white'
                          : 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]'
                      }`}
                    >
                      <Mic className={`w-3.5 h-3.5 ${isListening ? 'animate-pulse' : ''}`} />
                      <span>{isListening ? 'Đang nghe...' : 'Thử đọc'}</span>
                    </button>
                  </div>
                </div>

                {speechError && (
                  <p className="text-[11px] text-[#B45309] dark:text-[#FBBF24] leading-relaxed">
                    {speechError}
                  </p>
                )}

                {speechTranscript !== null && speechScore !== null && (
                  <div className="pt-2 border-t border-[#E6E2DA] dark:border-[#2D2B28] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#44403C] dark:text-[#D6D1C8]">
                      Anh vừa đọc: <strong className="font-medium">“{speechTranscript}”</strong>
                    </span>
                    <span
                      className={`font-mono tabular-nums font-semibold ${
                        speechScore >= 85
                          ? 'text-[#15803D] dark:text-[#4ADE80]'
                          : speechScore >= 50
                            ? 'text-[#B45309] dark:text-[#FBBF24]'
                            : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                      }`}
                    >
                      Khớp {speechScore}%
                    </span>
                    {speechFeedback && (
                      <p className="w-full text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                        {speechFeedback}
                      </p>
                    )}
                  </div>
                )}
              </div>
              )}

              {studyFeedback && (
                <div
                  className={`px-3.5 py-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                    studyFeedback.tone === 'ok'
                      ? 'border-[#15803D]/35 bg-[#F0FDF4] dark:bg-[#12261A] text-[#15803D] dark:text-[#4ADE80]'
                      : 'border-[#B45309]/35 bg-[#FFFBEB] dark:bg-[#261E10] text-[#B45309] dark:text-[#FBBF24]'
                  }`}
                >
                  <span>{studyFeedback.message}</span>
                  <button
                    type="button"
                    onClick={() => setStudyFeedback(null)}
                    className="opacity-70 hover:opacity-100 cursor-pointer"
                    aria-label="Đóng thông báo"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* MODE A: 3D SM-2 FLIP CARD */}
              {practiceMode === 'sm2' && (
                <>
                  <div className="perspective-1200">
                    <div
                      onClick={() => setFlipped((f) => !f)}
                      className={`relative min-h-[300px] sm:min-h-[330px] w-full transition-transform duration-500 transform-style-3d cursor-pointer select-none ${
                        flipped ? 'rotate-y-180' : ''
                      }`}
                    >
                      {/* Front Face */}
                      <div className="absolute inset-0 backface-hidden rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-6 sm:p-8 flex flex-col justify-between">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B655E] dark:text-[#9B958C]">
                          <div className="flex items-center gap-2">
                            <span>Mặt trước</span>
                            {isMistakeCard(currentCard) && (
                              <span className="px-2 py-0.5 rounded bg-[#FFFBEB] dark:bg-[#2A2010] border border-[#B45309]/35 text-[11px] font-mono font-semibold text-[#92400E] dark:text-[#FCD34D]">
                                #so-loi-sai
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono tabular-nums">
                              EF {currentCard.easeFactor.toFixed(2)} · Lần {currentCard.repetitions}
                            </span>
                            {activeStudyDomain === 'language' && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  speakText(currentCard.front, activeDeck.speechLang || 'en-US');
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-[#F3F1EC] dark:hover:bg-[#2A2825] text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
                                title="Đọc phát âm"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                                <span>Nghe</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div
                          className={`my-5 px-2 max-h-[200px] overflow-y-auto ${
                            currentCard.front.includes('\n') ? 'text-left' : 'text-center'
                          }`}
                        >
                          <p
                            className={`whitespace-pre-wrap font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed ${
                              currentCard.front.length > 140 ? 'text-base sm:text-lg' : 'text-xl sm:text-2xl'
                            }`}
                          >
                            <InlineRichText text={currentCard.front} />
                          </p>
                        </div>

                        <div className="flex items-center justify-center gap-2 text-xs text-[#8A837A]">
                          <RotateCw className="w-3.5 h-3.5" />
                          <span>Nhấp thẻ hoặc nhấn Space để lật xem cùng {displayCompanion.toLowerCase()}</span>
                        </div>
                      </div>

                      {/* Back Face */}
                      <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-xl border border-[#1C1917]/20 dark:border-[#F2EFE9]/20 bg-[#FFFFFF] dark:bg-[#1C1B19] p-6 sm:p-8 flex flex-col justify-between">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B655E] dark:text-[#9B958C]">
                          <div className="flex items-center gap-2">
                            <span>Mặt sau — Đáp án</span>
                            {isMistakeCard(currentCard) && (
                              <span className="px-2 py-0.5 rounded bg-[#F0FDF4] dark:bg-[#12261A] border border-[#15803D]/35 text-[11px] font-mono font-semibold text-[#166534] dark:text-[#4ADE80]">
                                #so-loi-sai
                              </span>
                            )}
                          </div>
                          {activeStudyDomain === 'language' && currentCard.example && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                speakText(stripClozeBraces(currentCard.example), activeDeck.speechLang || 'en-US');
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-[#F3F1EC] dark:hover:bg-[#2A2825] text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Nghe ví dụ</span>
                            </button>
                          )}
                        </div>

                        <div
                          className={`my-4 space-y-3 px-2 max-h-[210px] overflow-y-auto ${
                            currentCard.back.includes('\n') ? 'text-left' : 'text-center'
                          }`}
                        >
                          <p
                            className={`whitespace-pre-wrap font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed ${
                              currentCard.back.length > 160 ? 'text-sm sm:text-base' : 'text-lg sm:text-xl'
                            }`}
                          >
                            <InlineRichText text={currentCard.back} />
                          </p>
                          {currentCard.example && (
                            <p className="text-sm italic text-[#6B655E] dark:text-[#9B958C] pt-3 border-t border-[#EFECE6] dark:border-[#262422]">
                              “<InlineRichText text={stripClozeBraces(currentCard.example)} />”
                            </p>
                          )}
                        </div>

                        <p className="text-center text-xs text-[#8A837A]">
                          Phím tắt: 1 Quên · 2 Khó · 3 Tốt · 4 Dễ
                        </p>
                      </div>
                    </div>
                  </div>

                  {!flipped ? (
                    <button
                      type="button"
                      onClick={() => setFlipped(true)}
                      className="w-full py-3 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      Hiển thị đáp án (Space)
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {(
                        [
                          { rating: 1 as SM2Rating, label: 'Quên', key: '1', tone: 'hover:border-[#B91C1C]' },
                          { rating: 2 as SM2Rating, label: 'Khó', key: '2', tone: 'hover:border-[#B45309]' },
                          { rating: 3 as SM2Rating, label: 'Tốt', key: '3', tone: 'hover:border-[#1C1917] dark:hover:border-[#F2EFE9]' },
                          { rating: 4 as SM2Rating, label: 'Dễ', key: '4', tone: 'hover:border-[#15803D]' },
                        ]
                      ).map((item) => {
                        const preview = calculateSM2(currentCard, item.rating, todayStr);
                        return (
                          <button
                            key={item.rating}
                            type="button"
                            onClick={() => handleRate(item.rating)}
                            className={`py-3 px-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] ${item.tone} transition-colors text-center cursor-pointer`}
                          >
                            <span className="block text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                              {item.label} <span className="text-xs font-mono text-[#8A837A]">({item.key})</span>
                            </span>
                            <span className="block text-xs text-[#6B655E] dark:text-[#9B958C] mt-1 tabular-nums">
                              {preview.previewLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {/* MODE B: CLOZE DELETION (ĐIỀN KHUYẾT) */}
              {practiceMode === 'cloze' && currentCloze && (
                <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-6 sm:p-8 space-y-5">
                  <div className="flex items-center justify-between text-xs text-[#6B655E] dark:text-[#9B958C]">
                    <span>Luyện Điền khuyết (Cloze Deletion) ✍️</span>
                    <button
                      type="button"
                      onClick={() => setClozeShowHint((h) => !h)}
                      className="underline underline-offset-4 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                    >
                      {clozeShowHint ? 'Ẩn gợi ý' : 'Gợi ý nhỏ'}
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    <p className="text-lg sm:text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed whitespace-pre-line">
                      {currentCloze.promptSentence}
                    </p>
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                      Nghĩa / gợi ý: {currentCloze.clue}
                    </p>
                    {clozeShowHint && (
                      <p className="text-xs font-mono text-[#6B655E] dark:text-[#9B958C]">
                        Bắt đầu bằng “{currentCloze.answer.slice(0, 2)}...” ({currentCloze.answer.length} ký tự)
                      </p>
                    )}
                  </div>

                  <form onSubmit={handleCheckCloze} className="space-y-3">
                    <input
                      type="text"
                      value={clozeInput}
                      onChange={(e) => {
                        setClozeInput(e.target.value);
                        if (clozeChecked !== 'idle') setClozeChecked('idle');
                      }}
                      placeholder={`Gõ từ hoặc cụm từ còn thiếu nhé ${displayUser.toLowerCase()}...`}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="submit"
                        disabled={!clozeInput.trim()}
                        className="px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-40 cursor-pointer"
                      >
                        Kiểm tra đáp án
                      </button>
                      <button
                        type="button"
                        onClick={() => setClozeChecked('wrong')}
                        className="px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                      >
                        Xem đáp án ngay
                      </button>
                    </div>
                  </form>

                  {clozeChecked !== 'idle' && (
                    <div
                      className={`p-4 rounded-xl border space-y-3 ${
                        clozeChecked === 'correct'
                          ? 'border-[#15803D]/40 bg-[#F0FDF4] dark:bg-[#12261A]'
                          : 'border-[#B45309]/40 bg-[#FFFBEB] dark:bg-[#261E10]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`text-xs font-semibold ${
                            clozeChecked === 'correct'
                              ? 'text-[#15803D] dark:text-[#4ADE80]'
                              : 'text-[#B45309] dark:text-[#FBBF24]'
                          }`}
                        >
                          {clozeChecked === 'correct'
                            ? `Chuẩn rồi ${displayUser.toLowerCase()} ơi ✨`
                            : `Không sao đâu, ${displayCompanion.toLowerCase()} ghi nhận để lát mình ôn lại cho chắc nhé 💛`}
                        </p>
                        {activeStudyDomain === 'language' && (
                        <button
                          type="button"
                          onClick={() => speakText(currentCloze.fullSentence, activeDeck.speechLang || 'en-US')}
                          className="inline-flex items-center gap-1 text-xs text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Nghe</span>
                        </button>
                        )}
                      </div>
                      <p className="text-sm text-[#1C1917] dark:text-[#F2EFE9]">
                        Đáp án: <strong className="font-semibold">{currentCloze.answer}</strong>
                      </p>
                      <p className="text-xs italic text-[#6B655E] dark:text-[#9B958C]">
                        “{currentCloze.fullSentence}”
                      </p>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleRate(clozeChecked === 'correct' ? 3 : 1)}
                          className="px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                        >
                          {clozeChecked === 'correct' ? 'Ghi nhớ Tốt & Thẻ tiếp →' : 'Ôn lại sau & Thẻ tiếp →'}
                        </button>
                        {clozeChecked === 'correct' && (
                          <button
                            type="button"
                            onClick={() => handleRate(4)}
                            className="px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
                          >
                            Quá dễ (4)
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* MODE C: AUDIO DICTATION (NGHE & GÕ LẠI) */}
              {practiceMode === 'dictation' && (
                <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-6 sm:p-8 space-y-5">
                  <div className="flex items-center justify-between text-xs text-[#6B655E] dark:text-[#9B958C]">
                    <span>Nghe & Gõ lại (Audio Dictation) 🎧</span>
                    <span className="font-mono">{activeDeck.speechLang || 'en-US'}</span>
                  </div>

                  <div className="p-5 rounded-xl bg-[#F5F3EE] dark:bg-[#181715] border border-[#E6E2DA] dark:border-[#2D2B28] flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                      Nghe kỹ rồi gõ lại câu hoặc thuật ngữ {displayUser.toLowerCase()} nghe được nhé ☕
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => speakText(dictationTargetText, activeDeck.speechLang || 'en-US', 0.95)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Nghe tự nhiên</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => speakText(dictationTargetText, activeDeck.speechLang || 'en-US', 0.72)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
                      >
                        <Headphones className="w-3.5 h-3.5" />
                        <span>Nghe chậm (0.7x)</span>
                      </button>
                    </div>
                  </div>

                  <form onSubmit={handleCheckDictation} className="space-y-3">
                    <textarea
                      rows={3}
                      value={dictationInput}
                      onChange={(e) => {
                        setDictationInput(e.target.value);
                        if (dictationChecked) setDictationChecked(false);
                      }}
                      placeholder="Gõ lại câu anh vừa nghe được tại đây..."
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9] resize-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={!dictationInput.trim()}
                        className="px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-40 cursor-pointer"
                      >
                        Kiểm tra chính tả
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDictationScorePct(0);
                          setDictationChecked(true);
                        }}
                        className="px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs text-[#6B655E] dark:text-[#9B958C] cursor-pointer"
                      >
                        Hiện bản gốc
                      </button>
                    </div>
                  </form>

                  {dictationChecked && (
                    <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span
                          className={`font-semibold tabular-nums ${
                            (dictationScorePct ?? 0) >= 80
                              ? 'text-[#15803D] dark:text-[#4ADE80]'
                              : 'text-[#B45309] dark:text-[#FBBF24]'
                          }`}
                        >
                          Độ chính xác: {dictationScorePct ?? 0}%{' '}
                          {(dictationScorePct ?? 0) >= 80
                            ? `— Chuẩn rồi ${displayUser.toLowerCase()} ơi ✨`
                            : `— Không sao đâu, ${displayCompanion.toLowerCase()} gợi ý nghe chậm lại một nhịp nhé 💛`}
                        </span>
                        <span className="text-[#6B655E] dark:text-[#9B958C]">{currentCard.back}</span>
                      </div>

                      <div className="text-sm leading-relaxed flex flex-wrap gap-1.5">
                        {dictationTargetText.split(/\s+/).map((word, idx) => {
                          const typedWords = normalizeForCompare(dictationInput).split(' ');
                          const cleanW = normalizeForCompare(word);
                          const matched = cleanW ? typedWords.includes(cleanW) : true;
                          return (
                            <span
                              key={idx}
                              className={
                                matched
                                  ? 'text-[#15803D] dark:text-[#4ADE80]'
                                  : 'text-[#B91C1C] dark:text-[#F87171] underline decoration-dotted underline-offset-4'
                              }
                            >
                              {word}
                            </span>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleRate((dictationScorePct ?? 0) >= 80 ? 3 : 2)}
                          className="px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                        >
                          Lưu tiến độ & Thẻ tiếp →
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Built-in AI Language Coach Panel */}
            {showLanguageCoach && (
              <div className="lg:col-span-5 p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-4">
                <div className="pb-3 border-b border-[#E6E2DA] dark:border-[#2D2B28]">
                  <h2 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>{displayCompanion} sửa câu cùng {displayUser.toLowerCase()} ✨</span>
                  </h2>
                  <p className="text-xs text-[#6B655E] dark:text-[#9B958C] mt-1 leading-relaxed">
                    {displayUser} thử đặt một câu áp dụng khái niệm / từ vựng trên thẻ này nhé. {displayCompanion} sẽ chỉnh ngữ pháp và gợi ý cách diễn đạt tự nhiên nhất cho {displayUser.toLowerCase()} 💛
                  </p>
                </div>

                <form onSubmit={handleCheckLanguageCoach} className="space-y-3">
                  <textarea
                    rows={3}
                    value={coachSentence}
                    onChange={(e) => setCoachSentence(e.target.value)}
                    placeholder={`Đặt câu ví dụ với "${currentCard.front.slice(0, 48)}"...`}
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9B958C] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9] resize-none"
                  />
                  <button
                    type="submit"
                    disabled={coachLoading || !coachSentence.trim()}
                    className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-50 cursor-pointer"
                  >
                    {coachLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    <span>Nhờ {displayCompanion.toLowerCase()} kiểm tra & tinh chỉnh</span>
                  </button>
                </form>

                {coachError && (
                  <p className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#2A1515] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                    {coachError}
                  </p>
                )}

                {coachResult && (
                  <div className="space-y-3 pt-2 border-t border-[#E6E2DA] dark:border-[#2D2B28] text-xs">
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-semibold ${
                          coachResult.isNatural
                            ? 'text-[#15803D] dark:text-[#4ADE80]'
                            : 'text-[#B45309] dark:text-[#FBBF24]'
                        }`}
                      >
                        {coachResult.isNatural ? 'Diễn đạt rất tự nhiên ✨' : 'Chỉnh thêm một chút cho mượt nhé 💛'}
                      </span>
                      <button
                        type="button"
                        onClick={() => speakText(coachResult.corrected, activeDeck.speechLang || 'en-US')}
                        className="inline-flex items-center gap-1 text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Nghe câu chuẩn</span>
                      </button>
                    </div>
                    <p className="text-[#6B655E] dark:text-[#9B958C] leading-relaxed">{coachResult.verdict}</p>

                    <div className="p-3 rounded-lg bg-[#F5F3EE] dark:bg-[#141312] border border-[#E6E2DA] dark:border-[#2D2B28]">
                      <span className="block text-[11px] text-[#6B655E] dark:text-[#9B958C] mb-1">
                        Câu gợi ý chuẩn xác:
                      </span>
                      <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                        {coachResult.corrected}
                      </p>
                    </div>

                    {coachResult.grammarNotes.length > 0 && (
                      <div>
                        <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          Ghi chú ngữ pháp & sắc thái:
                        </span>
                        <ul className="mt-1.5 pl-4 list-disc space-y-1 text-[#44403C] dark:text-[#D6D1C8]">
                          {coachResult.grammarNotes.map((n, i) => (
                            <li key={i}>{n}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {coachResult.alternatives.length > 0 && (
                      <div>
                        <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          Cách nói thay thế tự nhiên:
                        </span>
                        <ul className="mt-1.5 space-y-1 text-[#44403C] dark:text-[#D6D1C8]">
                          {coachResult.alternatives.map((alt, i) => (
                            <li key={i} className="italic">
                              “{alt}”
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // ---------------- MANAGE DECK CARDS VIEW ----------------
  if (mode === 'manage' && activeDeck) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E6E2DA] dark:border-[#2D2B28]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMode('overview')}
              className="inline-flex items-center gap-1.5 text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kho bộ thẻ</span>
            </button>
            <span className="text-[#D6D1C8]">/</span>
            <h1 className="text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              {activeDeck.title}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBulkOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E] whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Nhập hàng loạt</span>
            </button>
            <button
              type="button"
              onClick={() => startStudyDeck(activeDeck.id)}
              className="px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium whitespace-nowrap cursor-pointer"
            >
              Bắt đầu ôn tập
            </button>
          </div>
        </div>

        {/* Add single card form */}
        <form
          onSubmit={handleAddSingleCard}
          className="p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3"
        >
          <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
            Thêm thẻ mới (có thể bọc <code className="font-mono">{'{{từ khóa}}'}</code> trong ví dụ để luyện Điền khuyết)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              value={newFront}
              onChange={(e) => setNewFront(e.target.value)}
              placeholder="Mặt trước (Thuật ngữ hoặc câu hỏi)"
              className="px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
            />
            <input
              type="text"
              value={newIpa}
              onChange={(e) => setNewIpa(e.target.value)}
              placeholder="Phiên âm IPA (tùy chọn, VD: /ˈɪn.fər/)"
              className="px-3 py-2 text-sm font-mono rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
            />
            <input
              type="text"
              value={newBack}
              onChange={(e) => setNewBack(e.target.value)}
              placeholder="Mặt sau (Định nghĩa hoặc đáp án)"
              className="px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={newExample}
              onChange={(e) => setNewExample(e.target.value)}
              placeholder="Ví dụ minh họa (VD: We need a {{pragmatic}} approach to scaling.)"
              className="flex-1 px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
            />
            <button
              type="submit"
              disabled={!newFront.trim() || !newBack.trim()}
              className="px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              Thêm thẻ
            </button>
          </div>
        </form>

        {/* Cards table */}
        <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden">
          <div className="px-5 py-3 border-b border-[#E6E2DA] dark:border-[#2D2B28] flex items-center justify-between text-xs text-[#6B655E] dark:text-[#9B958C]">
            <span className="tabular-nums">Tổng {deckCards.length} thẻ</span>
            <span>Trạng thái SM-2</span>
          </div>
          {deckCards.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#6B655E] dark:text-[#9B958C]">
              Bộ thẻ chưa có thẻ nào. {displayUser} thêm vài thẻ phía trên hoặc nhập hàng loạt nhé ✨
            </p>
          ) : (
            <div className="divide-y divide-[#EFECE6] dark:divide-[#262422]">
              {deckCards.map((c) => {
                const due = isCardDue(c, todayStr);
                return (
                  <div key={c.id} className="px-5 py-3.5 flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] whitespace-pre-wrap">
                          {c.front}
                        </p>
                        {c.ipa && (
                          <span className="text-xs font-mono text-[#6B655E] dark:text-[#9B958C]">
                            {c.ipa}
                          </span>
                        )}
                        {isMistakeCard(c) && (
                          <span className="px-1.5 py-0.5 rounded bg-[#FFFBEB] dark:bg-[#2A2010] border border-[#B45309]/35 text-[10px] font-mono font-semibold text-[#92400E] dark:text-[#FCD34D]">
                            #so-loi-sai
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#6B655E] dark:text-[#9B958C] whitespace-pre-wrap">{c.back}</p>
                      {c.example && (
                        <p className="text-xs italic text-[#8A837A]">
                          Ví dụ: {stripClozeBraces(c.example)}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right text-xs tabular-nums">
                        <span
                          className={
                            due
                              ? 'font-medium text-[#B45309] dark:text-[#FBBF24]'
                              : 'text-[#6B655E] dark:text-[#9B958C]'
                          }
                        >
                          {due ? 'Đến hạn hôm nay' : `Ôn ngày ${formatShortDateVi(c.nextReview)}`}
                        </span>
                        <span className="block text-[11px] text-[#8A837A]">
                          EF {c.easeFactor.toFixed(2)} · Quên {c.lapses}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteCard(c.id)}
                        className="p-1.5 text-[#8A837A] hover:text-[#B91C1C] cursor-pointer"
                        aria-label="Xóa thẻ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bulk Import Modal (inside Manage View) */}
        {bulkOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setBulkOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    Nhập nhanh nhiều thẻ · {activeDeck.title}
                  </h3>
                  <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                    Mỗi dòng một thẻ theo định dạng: Mặt trước | Mặt sau | Ví dụ (tùy chọn)
                  </p>
                </div>
                <button type="button" onClick={() => setBulkOpen(false)} className="p-1 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={7}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={'Pragmatic (adj) | Thực tế, thực dụng | We need a {{pragmatic}} study schedule.\nIdempotent | Tính lũy đẳng trong API | Sending the same {{PUT}} request twice gives the same state.'}
                className="w-full p-3 text-xs font-mono rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                  Phát hiện{' '}
                  {
                    bulkText
                      .split('\n')
                      .map((l) => l.trim())
                      .filter((l) => l.includes('|') && l.split('|')[0]?.trim() && l.split('|')[1]?.trim()).length
                  }{' '}
                  thẻ hợp lệ
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBulkOpen(false)}
                    className="px-4 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkImport}
                    className="px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                  >
                    Nhập vào bộ thẻ
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---------------- DECK OVERVIEW ----------------
  const totalDue = cards.filter((c) => isCardDue(c, todayStr)).length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E6E2DA] dark:border-[#2D2B28]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            Flashcard SM-2 & Thực hành chủ động ✨
          </h1>
          <p className="mt-1 text-sm text-[#6B655E] dark:text-[#9B958C] tabular-nums">
            {decks.length} bộ thẻ · {cards.length} thẻ tổng cộng · {totalDue} thẻ đến hạn hôm nay để {displayUser.toLowerCase()} ôn cùng {displayCompanion.toLowerCase()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {unresolvedMistakesCount > 0 && (
            <button
              type="button"
              onClick={onJumpToMistakes}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#B45309]/40 bg-[#FFFBEB] dark:bg-[#261E10] text-xs font-medium text-[#B45309] dark:text-[#FBBF24] whitespace-nowrap cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span className="tabular-nums">Vá lỗ hổng ({unresolvedMistakesCount})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMode('roleplay')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E] whitespace-nowrap cursor-pointer"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Hội thoại cùng {displayCompanion} 🌿</span>
          </button>
          <button
            type="button"
            onClick={() => setNewDeckOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo bộ thẻ mới</span>
          </button>
        </div>
      </div>

      {/* Domain filter tabs + Anti-Burnout Daily Cap Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setDomainFilter('all')}
          className={`px-3 py-1.5 rounded-lg text-xs transition-colors whitespace-nowrap cursor-pointer ${
            domainFilter === 'all'
              ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium'
              : 'text-[#6B655E] dark:text-[#9B958C] hover:bg-[#EAE6DE] dark:hover:bg-[#22201E]'
          }`}
        >
          Tất cả lĩnh vực
        </button>
        <button
          type="button"
          onClick={() => setDomainFilter('mistakes')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-colors whitespace-nowrap cursor-pointer ${
            domainFilter === 'mistakes'
              ? 'bg-[#92400E] text-[#FFFBEB] dark:bg-[#F59E0B] dark:text-[#141312] font-semibold'
              : 'border border-[#B45309]/40 bg-[#FFFBEB] dark:bg-[#261E10] text-[#92400E] dark:text-[#FCD34D] hover:bg-[#FEF3C7] dark:hover:bg-[#332612] font-medium'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span className="tabular-nums">Từ Sổ lỗi sai ({mistakeCards.length})</span>
        </button>
        {DOMAINS.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setDomainFilter(d.id)}
            className={`px-3 py-1.5 rounded-lg text-xs transition-colors whitespace-nowrap cursor-pointer ${
              domainFilter === d.id
                ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium'
                : 'text-[#6B655E] dark:text-[#9B958C] hover:bg-[#EAE6DE] dark:hover:bg-[#22201E]'
            }`}
          >
            {d.icon} {d.label}
          </button>
        ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setDailyCapEnabled((prev) => {
              const next = !prev;
              try {
                window.localStorage.setItem('scholaros_sm2_daily_cap_v1', String(next));
              } catch {
                // ignore storage errors
              }
              return next;
            });
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
            dailyCapEnabled
              ? 'border-emerald-300 dark:border-emerald-700/70 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-200'
              : 'border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#A8A29E]'
          }`}
          title="Giới hạn tối đa 15 thẻ mới & 90 thẻ ôn/lượt học (ưu tiên thẻ #so-loi-sai trước)"
        >
          <span>{dailyCapEnabled ? '🛡️ Khóa trần SM-2: ≤15 mới / ≤90 ôn' : '🛡️ Đã tắt khóa trần SM-2'}</span>
        </button>
      </div>

      {/* Dedicated Mistake-Bank SM-2 Filter View */}
      {domainFilter === 'mistakes' ? (
        <div className="space-y-5">
          <div className="p-5 sm:p-6 rounded-xl border border-[#B45309]/35 bg-[#FFFBEB] dark:bg-[#221A0E] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-[#FFFFFF] dark:bg-[#141312] border border-[#B45309]/35 text-[11px] font-mono font-semibold text-[#92400E] dark:text-[#FCD34D]">
                  #so-loi-sai
                </span>
                <span className="text-xs font-medium text-[#78350F] dark:text-[#FDE68A] tabular-nums">
                  {mistakeDueCount} thẻ đến hạn hôm nay · {mistakeCards.length} tổng thẻ lỗi sai ·{' '}
                  {mistakeCards.filter((c) => c.interval >= 6).length} đã vững
                </span>
              </div>
              <h2 className="text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                Ôn riêng Thẻ nhớ từ Sổ lỗi sai theo chu kỳ SM-2 🔄
              </h2>
              <p className="text-xs sm:text-sm text-[#44403C] dark:text-[#D6D1C8] leading-relaxed">
                Mỗi thẻ ở đây được nối trực tiếp từ Sổ lỗi sai (có gắn <span className="font-mono font-semibold">#so-loi-sai</span>): mặt trước nhắc lại câu hỏi &amp; bẫy hay nhầm, mặt sau là đáp án chuẩn &amp; ghi chú rút kinh nghiệm.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={mistakeCards.length === 0}
                onClick={() => startStudyDeck(MISTAKE_VIRTUAL_DECK_ID, false, 'sm2')}
                className="px-4 py-2.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold disabled:opacity-40 whitespace-nowrap cursor-pointer"
              >
                {mistakeDueCount > 0
                  ? `Ôn SM-2 đến hạn (${mistakeDueCount})`
                  : `Ôn toàn bộ (${mistakeCards.length})`}
              </button>
              {mistakeDueCount > 0 && mistakeDueCount < mistakeCards.length && (
                <button
                  type="button"
                  onClick={() => startStudyDeck(MISTAKE_VIRTUAL_DECK_ID, true, 'sm2')}
                  className="px-3.5 py-2.5 rounded-lg border border-[#B45309]/40 bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#FAF9F6] dark:hover:bg-[#262422] whitespace-nowrap cursor-pointer"
                >
                  Ôn tất cả ({mistakeCards.length})
                </button>
              )}
              <button
                type="button"
                disabled={mistakeCards.length === 0}
                onClick={() => startStudyDeck(MISTAKE_VIRTUAL_DECK_ID, true, 'cloze')}
                className="px-3.5 py-2.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#FAF9F6] dark:hover:bg-[#262422] disabled:opacity-40 whitespace-nowrap cursor-pointer"
              >
                Điền khuyết
              </button>
              <button
                type="button"
                onClick={onJumpToMistakes}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#B45309]/45 bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#92400E] dark:text-[#FCD34D] hover:bg-[#FEF3C7]/60 dark:hover:bg-[#2D2212] whitespace-nowrap cursor-pointer"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Mở Sổ lỗi sai</span>
              </button>
            </div>
          </div>

          {mistakeCards.length === 0 ? (
            <div className="p-10 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-center space-y-3">
              <p className="text-base font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                Chưa có thẻ nhớ nào xuất phát từ Sổ lỗi sai
              </p>
              <p className="text-sm text-[#57534E] dark:text-[#A8A29E] max-w-lg mx-auto leading-relaxed">
                {displayUser} vào Sổ lỗi sai rồi bấm <strong>“Đồng bộ tất cả lỗi → Thẻ nhớ”</strong> hoặc làm một bài <strong>Thi thử 45–60 phút</strong> để lưu câu sai thành thẻ SM-2 tự động nhé.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onJumpToMistakes}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Đi tới Sổ lỗi sai để đồng bộ</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden">
              <div className="px-5 py-3 border-b border-[#E6E2DA] dark:border-[#2D2B28] flex items-center justify-between text-xs text-[#57534E] dark:text-[#A8A29E]">
                <span className="font-medium tabular-nums">Danh sách {mistakeCards.length} thẻ #so-loi-sai</span>
                <span>Lịch lặp SM-2</span>
              </div>
              <div className="divide-y divide-[#EFECE6] dark:divide-[#262422]">
                {mistakeCards.map((c) => {
                  const due = isCardDue(c, todayStr);
                  return (
                    <div key={c.id} className="px-5 py-4 flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(c.tags && c.tags.length > 0 ? c.tags : ['#so-loi-sai']).map((tag) => (
                            <span
                              key={tag}
                              className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                                tag === '#so-loi-sai'
                                  ? 'bg-[#FFFBEB] dark:bg-[#2A2010] border border-[#B45309]/35 font-semibold text-[#92400E] dark:text-[#FCD34D]'
                                  : 'bg-[#F5F3EE] dark:bg-[#262422] text-[#44403C] dark:text-[#D6D1C8]'
                              }`}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                        <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] whitespace-pre-wrap leading-relaxed">
                          {c.front}
                        </p>
                        <div className="p-3 rounded-lg bg-[#FAF9F6] dark:bg-[#141312] border border-[#EFECE6] dark:border-[#262422]">
                          <p className="text-xs text-[#292524] dark:text-[#E7E5E4] whitespace-pre-wrap leading-relaxed">
                            {c.back}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right text-xs tabular-nums">
                          <span
                            className={
                              due
                                ? 'font-semibold text-[#B45309] dark:text-[#FBBF24]'
                                : 'text-[#57534E] dark:text-[#A8A29E]'
                            }
                          >
                            {due ? 'Đến hạn hôm nay' : `Ôn ngày ${formatShortDateVi(c.nextReview)}`}
                          </span>
                          <span className="block text-[11px] text-[#78716C] dark:text-[#A8A29E] mt-0.5">
                            EF {c.easeFactor.toFixed(2)} · Lần {c.repetitions} · Quên {c.lapses}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteCard(c.id)}
                          className="p-1.5 text-[#78716C] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] cursor-pointer"
                          aria-label="Xóa thẻ lỗi sai"
                          title="Xóa thẻ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : filteredDecks.length === 0 ? (
        <div className="p-10 rounded-xl border border-dashed border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-center space-y-3">
          <p className="text-base font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            Chưa có bộ thẻ nhớ nào ({cards.length} thẻ)
          </p>
          <p className="text-sm text-[#6B655E] dark:text-[#9B958C] max-w-md mx-auto">
            {displayUser} có thể tự tạo bộ thẻ SM-2 mới, hoặc tạo thẻ trực tiếp từ câu trả lời trong mục Hỏi Em và Sổ lỗi sai.
          </p>
          <button
            type="button"
            onClick={() => setNewDeckOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tạo bộ thẻ mới</span>
          </button>
        </div>
      ) : (
        /* Decks Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredDecks.map((deck) => {
          const list = cards.filter((c) => c.deckId === deck.id);
          const due = list.filter((c) => isCardDue(c, todayStr)).length;
          const mastered = list.filter((c) => c.interval >= 6).length;

          return (
            <div
              key={deck.id}
              className="p-6 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-col justify-between gap-5"
            >
              <div>
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                  {DOMAIN_MAP[deck.domain].icon} {DOMAIN_MAP[deck.domain].label}
                  {deck.isLanguageDeck ? ` · Phát âm ${deck.speechLang || 'en-US'}` : ''}
                </p>
                <h2 className="mt-1.5 text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  {deck.title}
                </h2>
                <p className="mt-1.5 text-sm text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
                  {deck.description}
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-4 text-xs tabular-nums text-[#6B655E] dark:text-[#9B958C] pt-3 border-t border-[#EFECE6] dark:border-[#262422]">
                  <span className={due > 0 ? 'font-semibold text-[#B45309] dark:text-[#FBBF24]' : ''}>
                    {due} thẻ đến hạn
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{list.length} tổng số thẻ</span>
                  <span aria-hidden="true">·</span>
                  <span>{mastered} đã vững</span>
                </div>

                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startStudyDeck(deck.id, false, 'sm2')}
                      disabled={list.length === 0}
                      className="px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-40 whitespace-nowrap cursor-pointer"
                    >
                      {due > 0 ? `Ôn ngay (${due})` : 'Ôn lại toàn bộ'}
                    </button>
                    <button
                      type="button"
                      onClick={() => startStudyDeck(deck.id, true, 'cloze')}
                      disabled={list.length === 0}
                      className="px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] disabled:opacity-40 whitespace-nowrap cursor-pointer"
                    >
                      Điền khuyết
                    </button>
                    <button
                      type="button"
                      onClick={() => startStudyDeck(deck.id, true, 'dictation')}
                      disabled={list.length === 0}
                      className="px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] disabled:opacity-40 whitespace-nowrap cursor-pointer"
                    >
                      Nghe chép
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EFECE6]/70 dark:border-[#262422]/70">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDeckId(deck.id);
                          setBulkOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] whitespace-nowrap cursor-pointer"
                        title="Nhập nhanh nhiều thẻ theo định dạng Mặt trước | Mặt sau | Ví dụ"
                      >
                        <Upload className="w-3 h-3" />
                        <span>Nhập nhanh</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDeckId(deck.id);
                          setMode('manage');
                        }}
                        className="px-2.5 py-1.5 rounded-lg text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] whitespace-nowrap cursor-pointer"
                      >
                        Quản lý
                      </button>
                    </div>

                    {decks.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteDeck(deck.id)}
                        className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 sm:p-1.5 inline-flex items-center justify-center rounded-lg text-[#8A837A] hover:text-[#B91C1C] cursor-pointer"
                        aria-label={`Xóa bộ thẻ ${deck.title}`}
                        title="Xóa bộ thẻ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        </div>
      )}

      {/* Create Deck Modal */}
      {newDeckOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateDeckSubmit}
            className="w-full max-w-md rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                Tạo bộ thẻ mới ✨
              </h3>
              <button type="button" onClick={() => setNewDeckOpen(false)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">Tên bộ thẻ</label>
                <input
                  type="text"
                  required
                  value={deckTitle}
                  onChange={(e) => setDeckTitle(e.target.value)}
                  placeholder="Ví dụ: TypeScript Generics & Utility Types"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">Mô tả ngắn</label>
                <input
                  type="text"
                  value={deckDesc}
                  onChange={(e) => setDeckDesc(e.target.value)}
                  placeholder="Phạm vi kiến thức hoặc mục tiêu ôn tập"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">Lĩnh vực</label>
                  <select
                    value={deckDomain}
                    onChange={(e) => setDeckDomain(e.target.value as DomainId)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                  >
                    {DOMAINS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.icon} {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">Giọng đọc (Web Speech)</label>
                  <select
                    value={deckSpeechLang}
                    onChange={(e) => setDeckSpeechLang(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                  >
                    <option value="en-US">Tiếng Anh (en-US)</option>
                    <option value="en-GB">Tiếng Anh (en-GB)</option>
                    <option value="ja-JP">Tiếng Nhật (ja-JP)</option>
                    <option value="fr-FR">Tiếng Pháp (fr-FR)</option>
                    <option value="vi-VN">Tiếng Việt (vi-VN)</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#1C1917] dark:text-[#F2EFE9] pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={deckIsLang}
                  onChange={(e) => setDeckIsLang(e.target.checked)}
                />
                <span>Đây là bộ thẻ ngoại ngữ (bật phát âm & sửa câu cùng {displayCompanion.toLowerCase()})</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewDeckOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
              >
                Tạo bộ thẻ
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Bulk Import Modal (1-click accessible directly from Overview deck cards) */}
      {bulkOpen && activeDeck && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setBulkOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  Nhập nhanh nhiều thẻ · {activeDeck.title}
                </h3>
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                  Mỗi dòng một thẻ theo định dạng: Mặt trước | Mặt sau | Ví dụ (tùy chọn)
                </p>
              </div>
              <button type="button" onClick={() => setBulkOpen(false)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={7}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={'Pragmatic (adj) | Thực tế, thực dụng | We need a {{pragmatic}} study schedule.\nIdempotent | Tính lũy đẳng trong API | Sending the same {{PUT}} request twice gives the same state.'}
              className="w-full p-3 text-xs font-mono rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                Phát hiện{' '}
                {
                  bulkText
                    .split('\n')
                    .map((l) => l.trim())
                    .filter((l) => l.includes('|') && l.split('|')[0]?.trim() && l.split('|')[1]?.trim()).length
                }{' '}
                thẻ hợp lệ
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBulkOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleBulkImport}
                  className="px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                >
                  Nhập vào bộ thẻ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

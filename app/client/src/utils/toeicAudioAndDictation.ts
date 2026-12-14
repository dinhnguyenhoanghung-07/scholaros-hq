import {
  resolveToeicAudioPlan,
  type ResolvedToeicAudioPlan,
  type ToeicAudioTier,
} from './toeicAudioSource';

/**
 * Pure Dictation scorer + Single Audio Controller for TOEIC Listening Studio.
 */

const units = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

const contractions = new Map(Object.entries({
  "i'm": 'i am', "it's": 'it is', "he's": 'he is', "she's": 'she is',
  "that's": 'that is', "there's": 'there is', "what's": 'what is',
  "who's": 'who is', "where's": 'where is', "let's": 'let us',
  "won't": 'will not', "can't": 'can not', cannot: 'can not',
}));

function expandToken(token: string): string[] {
  // Preserve leading zeros (room numbers, codes). Cover 0–99 including times.
  if (/^(0|[1-9]\d?)$/.test(token)) {
    const n = Number(token);
    if (n < 20) return [units[n]];
    const decade = tens[Math.floor(n / 10)];
    return n % 10 ? [decade, units[n % 10]] : [decade];
  }
  return (contractions.get(token) ?? token)
    .replace(/n't$/, ' not')
    .replace(/'re$/, ' are')
    .replace(/'ve$/, ' have')
    .replace(/'ll$/, ' will')
    .split(' ');
}

export function normalizeDictationTokens(text: string): string[] {
  const words = text.toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\b([ap])\.m\b/g, '$1m')
    .match(/[\p{L}\d]+(?:'[\p{L}]+)*/gu);
  return words?.flatMap(expandToken) ?? [];
}

export function buildCloze(text: string, keywords: readonly string[]) {
  const targets = new Set(keywords.map((word) => word.toLowerCase()));
  const answers: string[] = [];
  const prompt = text.replace(/[a-z0-9]+(?:['’][a-z]+)*/gi, (word) => {
    if (!targets.has(word.toLowerCase())) return word;
    answers.push(word);
    return '____';
  });
  return { prompt, target: answers.join(' '), count: answers.length };
}

export interface DictationScoreResult {
  accuracyPercent: number;
  matchedCount: number;
  totalWords: number;
  tokenStatuses: Array<{ word: string; hit: boolean }>;
  missingWords: string[];
}

/**
 * Computes order-preserving LCS alignment between user input and target sentence.
 * Punctuation, capitalization, and extra whitespace are ignored, while scrambled word
 * order is accurately penalized.
 */
export function scoreDictationAnswer(
  userInput: string,
  targetText: string
): DictationScoreResult {
  const target = normalizeDictationTokens(targetText);
  const typed = normalizeDictationTokens(userInput);
  const m = target.length;
  const n = typed.length;

  if (m === 0) {
    return {
      accuracyPercent: n === 0 ? 100 : 0,
      matchedCount: 0,
      totalWords: 0,
      tokenStatuses: [],
      missingWords: [],
    };
  }

  // Standard LCS DP table
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (target[i] === typed[j]) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const matchedIndices = new Set<number>();
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (target[i] === typed[j]) {
      matchedIndices.add(i);
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i += 1;
    } else {
      j += 1;
    }
  }

  const tokenStatuses = target.map((word, idx) => ({
    word,
    hit: matchedIndices.has(idx),
  }));
  const matchedCount = matchedIndices.size;
  const missingWords = tokenStatuses.filter((t) => !t.hit).map((t) => t.word);

  return {
    accuracyPercent: Math.round((matchedCount / m) * 100),
    matchedCount,
    totalWords: m,
    tokenStatuses,
    missingWords,
  };
}

class ToeicSingleAudioController {
  private playbackId = 0;
  private activeHtmlAudio: HTMLAudioElement | null = null;
  private isPlayingState = false;
  private lastTierState: ToeicAudioTier = 'web_speech';
  private lastPlanLabelState = 'Web Speech TTS';
  private listeners = new Set<() => void>();

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    for (const fn of this.listeners) fn();
  }

  get isPlaying(): boolean {
    return this.isPlayingState;
  }

  get lastTier(): ToeicAudioTier {
    return this.lastTierState;
  }

  get lastPlanLabel(): string {
    return this.lastPlanLabelState;
  }

  hasWebSpeechSupport(): boolean {
    return typeof window !== 'undefined' && Boolean(window.speechSynthesis) && typeof SpeechSynthesisUtterance !== 'undefined';
  }

  getEnglishVoices(): SpeechSynthesisVoice[] {
    if (!this.hasWebSpeechSupport()) return [];
    return window.speechSynthesis
      .getVoices()
      .filter((v) => /^en([-_]|$)/i.test(v.lang));
  }

  stop(): void {
    // cancel() and pause() can trigger callbacks after the next playback starts.
    this.playbackId++;
    if (this.activeHtmlAudio) {
      try {
        this.activeHtmlAudio.onended = this.activeHtmlAudio.onerror = null;
        this.activeHtmlAudio.pause();
        this.activeHtmlAudio.currentTime = 0;
      } catch {
        // Ignore audio pause failures
      }
      this.activeHtmlAudio = null;
    }
    if (this.isPlayingState && this.hasWebSpeechSupport()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore Web Speech cancel failures
      }
    }
    if (this.isPlayingState) {
      this.isPlayingState = false;
      this.notify();
    }
  }

  private speakViaWebSpeech(
    id: number,
    options: {
      text: string;
      rate?: number;
      voiceURI?: string;
      lang: 'en-US' | 'en-GB' | 'en-AU';
      finish: (error?: string) => void;
      onUnsupported: () => void;
    }
  ): void {
    if (!this.hasWebSpeechSupport()) {
      options.onUnsupported();
      return;
    }

    const voices = this.getEnglishVoices();
    const langPattern = new RegExp(options.lang.replace('-', '[-_]'), 'i');
    const chosenVoice =
      (options.voiceURI ? voices.find((v) => v.voiceURI === options.voiceURI) : undefined) ||
      voices.find((v) => langPattern.test(v.lang)) ||
      voices.find((v) => /en[-_]US/i.test(v.lang)) ||
      voices[0];

    const utter = new SpeechSynthesisUtterance(options.text);
    utter.lang = chosenVoice?.lang || options.lang;
    if (chosenVoice) utter.voice = chosenVoice;
    utter.rate = Math.max(0.7, Math.min(1.3, options.rate || 1));

    this.lastTierState = 'web_speech';
    this.lastPlanLabelState = `Web Speech TTS (${options.lang})`;
    this.isPlayingState = true;
    this.notify();

    utter.onend = () => options.finish();
    utter.onerror = () => options.finish('Không thể phát giọng tiếng Anh trên thiết bị này.');

    try {
      window.speechSynthesis.speak(utter);
    } catch {
      if (id === this.playbackId) {
        options.finish('Lỗi khởi tạo phát âm Web Speech.');
      }
    }
  }

  play(options: {
    text: string;
    audioUrl?: string;
    accentHint?: string;
    rate?: number;
    voiceURI?: string;
    onError?: (msg: string) => void;
    onEnded?: () => void;
  }): ResolvedToeicAudioPlan {
    this.stop();
    const id = this.playbackId;
    const plan = resolveToeicAudioPlan({
      audioUrl: options.audioUrl,
      accentHint: options.accentHint,
      hasWebSpeech: this.hasWebSpeechSupport(),
    });
    this.lastTierState = plan.tier;
    this.lastPlanLabelState = plan.labelVi;

    const finish = (error?: string) => {
      if (id !== this.playbackId) return;
      this.playbackId++;
      this.activeHtmlAudio = null;
      this.isPlayingState = false;
      this.notify();
      if (error) options.onError?.(error);
      else options.onEnded?.();
    };

    const startWebSpeechFallback = () => {
      if (id !== this.playbackId) return;
      this.speakViaWebSpeech(id, {
        text: options.text,
        rate: options.rate,
        voiceURI: options.voiceURI,
        lang: plan.lang,
        finish,
        onUnsupported: () => {
          this.lastTierState = 'transcript_fallback';
          this.lastPlanLabelState = 'Chỉ hiển thị Transcript (thiếu bộ phát)';
          options.onError?.(
            'Trình duyệt hiện tại không hỗ trợ Web Speech TTS. Hãy đọc Transcript luyện tập hoặc dùng Chrome/Edge.'
          );
        },
      });
    };

    if (plan.url && typeof Audio !== 'undefined') {
      const audio = new Audio(plan.url);
      audio.playbackRate = options.rate || 1;
      this.activeHtmlAudio = audio;
      this.isPlayingState = true;
      this.notify();
      audio.onended = () => finish();
      audio.onerror = () => {
        this.activeHtmlAudio = null;
        if (this.hasWebSpeechSupport()) {
          startWebSpeechFallback();
        } else {
          finish('Không tải được file audio. Hãy thử lại hoặc đọc Transcript.');
        }
      };
      void audio.play().catch(() => {
        if (id !== this.playbackId) return;
        this.activeHtmlAudio = null;
        if (this.hasWebSpeechSupport()) {
          startWebSpeechFallback();
        } else {
          finish('Không thể phát âm thanh. Hãy bấm Nghe lại.');
        }
      });
      return plan;
    }

    startWebSpeechFallback();
    return plan;
  }
}

export const toeicAudioController = new ToeicSingleAudioController();

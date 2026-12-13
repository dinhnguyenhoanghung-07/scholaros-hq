/**
 * Pure Dictation scorer + Single Audio Controller for TOEIC Listening Studio.
 */

export function normalizeDictationTokens(text: string): string[] {
  return String(text || '')
    .toLowerCase()
    .replace(/[.,!?;:'"()\-–—[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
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
  private activeHtmlAudio: HTMLAudioElement | null = null;
  private isPlayingState = false;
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

  hasWebSpeechSupport(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  getEnglishVoices(): SpeechSynthesisVoice[] {
    if (!this.hasWebSpeechSupport()) return [];
    return window.speechSynthesis
      .getVoices()
      .filter((v) => /^en([-_]|$)/i.test(v.lang));
  }

  stop(): void {
    if (this.activeHtmlAudio) {
      try {
        this.activeHtmlAudio.pause();
        this.activeHtmlAudio.currentTime = 0;
      } catch {
        // Ignore audio pause failures
      }
      this.activeHtmlAudio = null;
    }
    if (this.hasWebSpeechSupport()) {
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

  play(options: {
    text: string;
    audioUrl?: string;
    rate?: number;
    voiceURI?: string;
    onError?: (msg: string) => void;
    onEnded?: () => void;
  }): void {
    this.stop();

    if (options.audioUrl && typeof Audio !== 'undefined') {
      const audio = new Audio(options.audioUrl);
      audio.playbackRate = options.rate || 1;
      this.activeHtmlAudio = audio;
      this.isPlayingState = true;
      this.notify();
      audio.onended = () => {
        if (this.activeHtmlAudio === audio) {
          this.activeHtmlAudio = null;
          this.isPlayingState = false;
          this.notify();
        }
        options.onEnded?.();
      };
      audio.onerror = () => {
        this.stop();
        options.onError?.('Không tải được file audio — chuyển sang giọng đọc trình duyệt.');
      };
      void audio.play().catch(() => {
        this.stop();
        options.onError?.('Trình duyệt chặn phát tự động, bấm Nghe lại một lần nữa.');
      });
      return;
    }

    if (!this.hasWebSpeechSupport()) {
      options.onError?.(
        'Trình duyệt hiện tại không hỗ trợ Web Speech TTS. Hãy đọc Transcript luyện tập hoặc dùng Chrome/Edge.'
      );
      return;
    }

    const voices = this.getEnglishVoices();
    const chosenVoice =
      (options.voiceURI ? voices.find((v) => v.voiceURI === options.voiceURI) : undefined) ||
      voices.find((v) => /en[-_]US/i.test(v.lang)) ||
      voices[0];

    const utter = new SpeechSynthesisUtterance(options.text);
    utter.lang = chosenVoice?.lang || 'en-US';
    if (chosenVoice) utter.voice = chosenVoice;
    utter.rate = Math.max(0.7, Math.min(1.3, options.rate || 1));

    this.isPlayingState = true;
    this.notify();

    utter.onend = () => {
      this.isPlayingState = false;
      this.notify();
      options.onEnded?.();
    };
    utter.onerror = () => {
      this.isPlayingState = false;
      this.notify();
      options.onError?.('Không thể phát giọng tiếng Anh trên thiết bị này.');
    };

    try {
      window.speechSynthesis.speak(utter);
    } catch {
      this.stop();
      options.onError?.('Lỗi khởi tạo phát âm Web Speech.');
    }
  }
}

export const toeicAudioController = new ToeicSingleAudioController();

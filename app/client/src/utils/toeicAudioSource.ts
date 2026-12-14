export type ToeicAudioTier =
  | 'asset_cache'
  | 'static_asset'
  | 'web_speech'
  | 'transcript_fallback';

export interface ResolvedToeicAudioPlan {
  tier: ToeicAudioTier;
  labelVi: string;
  lang: 'en-US' | 'en-GB' | 'en-AU';
  url?: string;
}

export function resolveAccentLangCode(accentHint?: string): 'en-US' | 'en-GB' | 'en-AU' {
  const raw = (accentHint || '').toLowerCase();
  if (/anh|uk|gb/.test(raw)) return 'en-GB';
  if (/úc|au|aus/.test(raw)) return 'en-AU';
  return 'en-US';
}

export function resolveToeicAudioPlan(options: {
  audioUrl?: string;
  accentHint?: string;
  cachedInMemory?: boolean;
  hasWebSpeech?: boolean;
}): ResolvedToeicAudioPlan {
  const lang = resolveAccentLangCode(options.accentHint);
  const cleanUrl = options.audioUrl?.trim();

  if (options.cachedInMemory && cleanUrl) {
    return {
      tier: 'asset_cache',
      labelVi: 'Audio đã cache sẵn',
      lang,
      url: cleanUrl,
    };
  }

  if (cleanUrl) {
    return {
      tier: 'static_asset',
      labelVi: 'Audio chuẩn MP3/WAV',
      lang,
      url: cleanUrl,
    };
  }

  if (options.hasWebSpeech) {
    return {
      tier: 'web_speech',
      labelVi: `Web Speech TTS (${lang})`,
      lang,
    };
  }

  return {
    tier: 'transcript_fallback',
    labelVi: 'Chỉ hiển thị Transcript (thiếu bộ phát)',
    lang,
  };
}

export function formatIibcMaskedOptionLabel(
  displayIdx: number,
  part: number,
  iibcMaskActive: boolean,
  submitted: boolean,
  optionText: string
): string {
  const letter = String.fromCharCode(65 + displayIdx);
  if (iibcMaskActive && !submitted && (part === 1 || part === 2)) {
    return `${letter}. (Nghe audio rồi chọn đáp án ${letter})`;
  }
  return `${letter}. ${optionText}`;
}

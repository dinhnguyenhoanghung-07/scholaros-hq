import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Download,
  Headphones,
  Library,
  Loader2,
  Music2,
  Play,
  Repeat,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { generateAIMusic, type AIMusicMode } from '../services/aiClient';
import {
  audioBase64ToBlob,
  createAudioBlobUrl,
  deleteMusicTrack,
  downloadMusicTrack,
  estimateAudioSizeLabel,
  listMusicTracks,
  requestOpenFocusMusic,
  saveMusicTrack,
  subscribeMusicLibrary,
  type MusicTrackRecord,
} from '../utils/musicHistoryStorage';
import { loadCustomAudioFile, playSoftTap } from '../utils/audio';

export interface MusicPresetItem {
  id: string;
  label: string;
  title: string;
  prompt: string;
}

export const STUDY_MUSIC_PRESETS: MusicPresetItem[] = [
  {
    id: 'lofi-rhodes-rain',
    label: 'Lo-Fi Rhodes đêm mưa',
    title: 'Lo-Fi Rhodes đêm mưa',
    prompt:
      'Warm lo-fi chillhop study beat around 74 BPM, mellow Fender Rhodes electric piano jazz chords, soft dusty vinyl crackle, gentle late-night rain ambience, deep rounded sub-bass, calm unhurried groove for late-night studying',
  },
  {
    id: 'quiet-library-piano',
    label: 'Piano thư viện tĩnh lặng',
    title: 'Piano thư viện tĩnh lặng',
    prompt:
      'Intimate felt solo upright piano in a quiet wooden university library, soft neoclassical arpeggios, warm natural room resonance, delicate dynamics around 66 BPM, peaceful and deeply reflective',
  },
  {
    id: 'deep-ambient-code-math',
    label: 'Ambient sâu cho Code & Toán',
    title: 'Ambient sâu cho Code & Toán',
    prompt:
      'Minimalist deep-focus ambient soundscape for coding and mathematics, warm evolving analog synth pads, subtle harmonic shimmer, steady meditative pulse without distracting percussion, spacious stereo atmosphere',
  },
  {
    id: 'warm-acoustic-guitar',
    label: 'Acoustic guitar ấm áp',
    title: 'Acoustic guitar ấm áp',
    prompt:
      'Warm fingerstyle nylon-string acoustic guitar solo with subtle soft cello swells, cozy sunlit coffee-shop afternoon study mood, gentle 80 BPM rhythm, natural organic woody tone',
  },
  {
    id: 'soft-focus-synthwave',
    label: 'Synthwave tập trung nhẹ',
    title: 'Synthwave tập trung nhẹ',
    prompt:
      'Soft chillwave and mellow focus synthwave at 92 BPM, warm Juno-style analog pads, restrained muted kick pulse, dreamy nostalgic arpeggiated synths, smooth and steady for long problem-solving sessions',
  },
  {
    id: 'alpha-waves-relax',
    label: 'Alpha Waves thư giãn',
    title: 'Alpha Waves thư giãn',
    prompt:
      'Soothing alpha-wave relaxation study music, ultra-smooth warm ambient drones, gentle crystal Rhodes harmonics, slow breathing-paced chord swells, calm clarity for reading and memorization',
  },
];

export interface MusicStudioSubmitPayload {
  prompt: string;
  title: string;
  mode: AIMusicMode;
  instrumentalOnly: boolean;
}

function formatTrackDate(ts: number): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

/**
 * Safe managed Blob URL hook for an audioBase64 string (auto-revokes on change/unmount).
 */
export function useAudioBlobUrl(audioBase64?: string, mimeType = 'audio/mpeg'): string {
  const [url, setUrl] = useState<string>('');

  useEffect(() => {
    if (!audioBase64) {
      setUrl('');
      return;
    }
    const nextUrl = createAudioBlobUrl(audioBase64, mimeType);
    setUrl(nextUrl);
    return () => {
      if (nextUrl.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(nextUrl);
        } catch {
          // ignore
        }
      }
    };
  }, [audioBase64, mimeType]);

  return url;
}

interface LibraryTrackRowProps {
  track: MusicTrackRecord;
  onDelete: (id: string) => void;
  onPlayInFocus?: (track: MusicTrackRecord) => void;
  onReusePrompt?: (track: MusicTrackRecord) => void;
  focusButtonLabel?: string;
}

const LibraryTrackRow: React.FC<LibraryTrackRowProps> = ({
  track,
  onDelete,
  onPlayInFocus,
  onReusePrompt,
  focusButtonLabel = 'Nghe trong Focus 🎧',
}) => {
  const audioUrl = useAudioBlobUrl(track.audioBase64, track.mimeType);
  const [looping, setLooping] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const sizeLabel = useMemo(() => estimateAudioSizeLabel(track.audioBase64), [track.audioBase64]);

  return (
    <div className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-2.5">
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate max-w-full">
              {track.title}
            </span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-medium whitespace-nowrap ${
                track.mode === 'clip'
                  ? 'bg-sky-100/90 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200'
                  : 'bg-emerald-100/90 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'
              }`}
            >
              {track.mode === 'clip'
                ? 'Lyria 3 Clip · 30s'
                : track.model === 'lyria-3.5'
                  ? 'Lyria 3.5 · ~2 phút'
                  : 'Lyria 4 · 48kHz'}
            </span>
            {track.instrumentalOnly && (
              <span className="px-1.5 py-0.5 rounded text-[10px] bg-[#F3F1EC] dark:bg-[#262420] text-[#57534E] dark:text-[#BDB7AD] whitespace-nowrap">
                Không lời
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-1 line-clamp-2 leading-relaxed">
            {track.prompt}
          </p>
          <p className="text-[10px] text-[#8A837A] dark:text-[#7E786F] mt-1 tabular-nums">
            {formatTrackDate(track.createdAt)}
            {sizeLabel ? ` · ${sizeLabel}` : ''}
            {track.source === 'tutor' ? ' · Từ Hỏi Em' : track.source === 'focus' ? ' · Từ Focus' : ''}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {confirmDelete ? (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  onDelete(track.id);
                }}
                className="px-2 py-1 rounded-md bg-rose-600 text-white text-[11px] font-medium hover:bg-rose-700 cursor-pointer"
              >
                Xóa thật
              </button>
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  setConfirmDelete(false);
                }}
                className="px-2 py-1 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] text-[11px] text-[#6B655E] dark:text-[#9B958C] cursor-pointer"
              >
                Hủy
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                setConfirmDelete(true);
              }}
              title="Xóa bản nhạc này khỏi thư viện"
              aria-label="Xóa bản nhạc"
              className="p-1.5 rounded-lg text-[#78716C] dark:text-[#9B958C] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/35 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {audioUrl && (
        <audio
          controls
          loop={looping}
          preload="metadata"
          src={audioUrl}
          className="w-full h-9"
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setLooping((v) => !v);
            }}
            aria-pressed={looping}
            className={`h-7 inline-flex items-center gap-1 px-2.5 rounded-lg border text-[11px] font-medium transition-all cursor-pointer ${
              looping
                ? 'border-emerald-500/70 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
            }`}
          >
            <Repeat className="w-3 h-3" />
            <span>{looping ? 'Lặp lại: BẬT' : 'Lặp lại: TẮT'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSoftTap();
              downloadMusicTrack(track);
            }}
            className="h-7 inline-flex items-center gap-1 px-2.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-[11px] font-medium text-[#57534E] dark:text-[#D5CFC4] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] transition-all cursor-pointer"
          >
            <Download className="w-3 h-3" />
            <span>Tải .mp3</span>
          </button>

          {onReusePrompt && (
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                onReusePrompt(track);
              }}
              className="h-7 inline-flex items-center gap-1 px-2.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-[11px] text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] transition-all cursor-pointer"
            >
              <Wand2 className="w-3 h-3" />
              <span>Dùng lại mô tả</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              try {
                const blob = audioBase64ToBlob(track.audioBase64, track.mimeType || 'audio/mpeg');
                const file = new File([blob], track.title, { type: track.mimeType || 'audio/mpeg' });
                loadCustomAudioFile(file, true);
              } catch {
                // ignore
              }
            }}
            className="h-7 inline-flex items-center gap-1 px-2.5 rounded-lg bg-amber-600 text-white hover:bg-amber-700 text-[11px] font-medium active:scale-[0.98] transition-all cursor-pointer"
            title="Phát nền liên tục ngay cả khi anh chuyển sang Học / Ôn tập / Luyện tập"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>Phát nền khi học</span>
          </button>

          {onPlayInFocus && (
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                onPlayInFocus(track);
              }}
              className="h-7 inline-flex items-center gap-1 px-2.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-[11px] font-medium hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Headphones className="w-3 h-3" />
              <span>{focusButtonLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface MusicStudioModalProps {
  open: boolean;
  onClose: () => void;
  source?: 'focus' | 'tutor';
  initialTab?: 'create' | 'library';
  initialPrompt?: string;
  contextBadge?: string;
  submitting?: boolean;
  userName?: string;
  companionName?: string;
  onSubmit?: (payload: MusicStudioSubmitPayload) => void;
  onTrackCreated?: (track: MusicTrackRecord) => void;
  onPlayInFocus?: (track: MusicTrackRecord) => void;
}

export const MusicStudioModal: React.FC<MusicStudioModalProps> = ({
  open,
  onClose,
  source = 'focus',
  initialTab = 'create',
  initialPrompt = '',
  contextBadge,
  submitting = false,
  userName = 'Anh',
  companionName = 'Em',
  onSubmit,
  onTrackCreated,
  onPlayInFocus,
}) => {
  const [activeTab, setActiveTab] = useState<'create' | 'library'>(initialTab);
  const [mode, setMode] = useState<AIMusicMode>('full');
  const [instrumentalOnly, setInstrumentalOnly] = useState<boolean>(true);
  const [title, setTitle] = useState<string>('');
  const [prompt, setPrompt] = useState<string>('');
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);
  const [tracks, setTracks] = useState<MusicTrackRecord[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const [localGenerating, setLocalGenerating] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [justSavedTitle, setJustSavedTitle] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const anhLower = userName.trim().toLowerCase() || 'anh';
  const em = companionName.trim() || 'Em';

  const refreshLibrary = useCallback(async () => {
    setLoadingLibrary(true);
    try {
      const items = await listMusicTracks();
      setTracks(items);
    } finally {
      setLoadingLibrary(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setActiveTab(initialTab);
    setLocalError(null);
    setJustSavedTitle(null);
    if (initialPrompt.trim() && !prompt.trim()) {
      setPrompt(initialPrompt.trim());
    }
    void refreshLibrary();
    const unsub = subscribeMusicLibrary(() => {
      void refreshLibrary();
    });
    return unsub;
  }, [open, initialTab, initialPrompt, refreshLibrary]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !localGenerating) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, localGenerating, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const isBusy = submitting || localGenerating;

  const handleSelectPreset = (preset: MusicPresetItem) => {
    playSoftTap();
    setSelectedPresetId(preset.id);
    setPrompt(preset.prompt);
    setTitle(preset.title);
    setLocalError(null);
  };

  const handleDeleteTrack = async (id: string) => {
    try {
      await deleteMusicTrack(id);
    } catch {
      // ignore
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPrompt = prompt.trim();
    if (!cleanPrompt || isBusy) return;

    const derivedTitle =
      title.trim() ||
      (selectedPresetId
        ? STUDY_MUSIC_PRESETS.find((p) => p.id === selectedPresetId)?.title || ''
        : '') ||
      cleanPrompt.slice(0, 48).replace(/\s+$/, '');

    const payload: MusicStudioSubmitPayload = {
      prompt: cleanPrompt,
      title: derivedTitle || 'Nhạc học tập Lyria 4',
      mode,
      instrumentalOnly,
    };

    playSoftTap();
    setLocalError(null);

    if (onSubmit) {
      onSubmit(payload);
      return;
    }

    // Self-contained generation flow (when caller does not pass onSubmit)
    setLocalGenerating(true);
    try {
      const result = await generateAIMusic({
        prompt: payload.prompt,
        mode: payload.mode,
        instrumentalOnly: payload.instrumentalOnly,
        title: payload.title,
      });

      const saved = await saveMusicTrack({
        title: payload.title,
        prompt: payload.prompt,
        mode: result.mode,
        model: result.model,
        instrumentalOnly: payload.instrumentalOnly,
        audioBase64: result.audioBase64,
        mimeType: result.mimeType,
        description: result.description,
        interactionId: result.interactionId,
        source,
      });

      setJustSavedTitle(saved.title);
      onTrackCreated?.(saved);
      setActiveTab('library');
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'Chưa thể sáng tác nhạc lúc này. Anh thử lại sau vài giây nhé 🎵'
      );
    } finally {
      setLocalGenerating(false);
    }
  };

  const handleFocusAction = (track: MusicTrackRecord) => {
    if (onPlayInFocus) {
      onPlayInFocus(track);
      onClose();
      return;
    }
    requestOpenFocusMusic(track.id);
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      onClick={() => {
        if (!localGenerating) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Sáng tác nhạc học tập AI bằng Google Lyria 4"
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#181715] text-[#1C1917] dark:text-[#F2EFE9] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 shrink-0">
                <Music2 className="w-4 h-4" />
              </span>
              <h2 className="font-editorial text-lg font-medium tracking-tight truncate">
                Phòng thu nhạc AI · Google Lyria 4
              </h2>
            </div>
            <p className="text-xs text-[#6B655E] dark:text-[#9B958C] mt-1">
              Sáng tác nhạc học tập 44.1 kHz Stereo MP3 · Tự đồng bộ giữa Focus &amp; Hỏi Em
              {contextBadge ? ` · Ngữ cảnh: ${contextBadge}` : ''}
            </p>
          </div>
          <button
            type="button"
            disabled={localGenerating}
            onClick={() => {
              playSoftTap();
              onClose();
            }}
            aria-label="Đóng phòng thu nhạc"
            className="p-1.5 rounded-lg text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262420] disabled:opacity-40 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2 Tabs: Sáng tác mới | Thư viện nhạc AI (N) */}
        <div className="px-5 pt-3 pb-0 bg-[#FFFFFF] dark:bg-[#1C1B19] border-b border-[#E6E2DA] dark:border-[#2D2B28] flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setActiveTab('create');
            }}
            className={`px-3.5 py-2 text-xs font-medium border-b-2 transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'create'
                ? 'border-[#1C1917] dark:border-[#F2EFE9] text-[#1C1917] dark:text-[#F2EFE9]'
                : 'border-transparent text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Sáng tác nhạc mới</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setActiveTab('library');
              void refreshLibrary();
            }}
            className={`px-3.5 py-2 text-xs font-medium border-b-2 transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'library'
                ? 'border-[#1C1917] dark:border-[#F2EFE9] text-[#1C1917] dark:text-[#F2EFE9]'
                : 'border-transparent text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
            }`}
          >
            <Library className="w-3.5 h-3.5" />
            <span>Thư viện nhạc AI ({tracks.length})</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4">
          {activeTab === 'create' ? (
            <form id="music-studio-form" onSubmit={handleFormSubmit} className="space-y-4">
              {/* 1. Model / Length Selector with Transparent Pricing */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-[#57534E] dark:text-[#C7C2BA]">
                  Chọn độ dài &amp; model Google Lyria
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      playSoftTap();
                      setMode('full');
                    }}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      mode === 'full'
                        ? 'border-emerald-600 dark:border-emerald-400 bg-emerald-50/75 dark:bg-emerald-950/35 ring-1 ring-emerald-600/25'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] hover:border-[#C5BEB2] dark:hover:border-[#423F3A]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        Lyria 4 · Bản đầy đủ (48kHz · ~1–3 phút)
                      </span>
                      {mode === 'full' && (
                        <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-1 leading-relaxed">
                      <span className="font-mono text-[10px]">lyria-4</span> · Stereo 48kHz MP3 · tự dự phòng <span className="font-mono text-[10px]">lyria-3.5</span> nếu cần
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      playSoftTap();
                      setMode('clip');
                    }}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      mode === 'clip'
                        ? 'border-sky-600 dark:border-sky-400 bg-sky-50/75 dark:bg-sky-950/35 ring-1 ring-sky-600/25'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] hover:border-[#C5BEB2] dark:hover:border-[#423F3A]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        Lyria 3 Clip · Ngắn 30 giây
                      </span>
                      {mode === 'clip' && (
                        <Check className="w-3.5 h-3.5 text-sky-700 dark:text-sky-300 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-1 leading-relaxed">
                      <span className="font-mono text-[10px]">lyria-3-clip-preview</span> · tạo nhanh / lặp vòng
                    </p>
                  </button>
                </div>
              </div>

              {/* 2. 6 One-Tap Study Music Presets */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-[#57534E] dark:text-[#C7C2BA]">
                  Gợi ý nhanh 1 chạm cho buổi học
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {STUDY_MUSIC_PRESETS.map((preset) => {
                    const active = selectedPresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSelectPreset(preset)}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs transition-all active:scale-[0.98] cursor-pointer ${
                          active
                            ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#C7C2BA] hover:border-[#B8B0A4] dark:hover:border-[#45413C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Instrumental Only Toggle (Default ON) */}
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    Chỉ nhạc không lời (Khuyên dùng khi học)
                  </p>
                  <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-0.5">
                    Giữ giai điệu thuần nhạc cụ, không giọng hát để không làm phân tán đọc hiểu &amp; viết code
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={instrumentalOnly}
                  disabled={isBusy}
                  onClick={() => {
                    playSoftTap();
                    setInstrumentalOnly((v) => !v);
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    instrumentalOnly
                      ? 'bg-emerald-600 dark:bg-emerald-500'
                      : 'bg-[#D6D1C7] dark:bg-[#3A3733]'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      instrumentalOnly ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* 4. Optional Track Title + Freeform Description */}
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="music-studio-title"
                    className="block text-xs font-medium text-[#57534E] dark:text-[#C7C2BA] mb-1"
                  >
                    Tên bản nhạc <span className="font-normal text-[#8A837A]">(tùy chọn)</span>
                  </label>
                  <input
                    id="music-studio-title"
                    type="text"
                    value={title}
                    disabled={isBusy}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ví dụ: Đêm ôn Giải tích bên cửa sổ mưa..."
                    maxLength={120}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9B958C] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="music-studio-prompt"
                    className="block text-xs font-medium text-[#57534E] dark:text-[#C7C2BA] mb-1"
                  >
                    Mô tả không khí, nhạc cụ &amp; nhịp độ (tiếng Việt hoặc tiếng Anh)
                  </label>
                  <textarea
                    id="music-studio-prompt"
                    ref={textareaRef}
                    rows={4}
                    value={prompt}
                    disabled={isBusy}
                    onChange={(e) => {
                      setPrompt(e.target.value);
                      if (selectedPresetId) setSelectedPresetId(null);
                    }}
                    placeholder={`Mô tả bản nhạc ${anhLower} muốn nghe: nhạc cụ chính (piano, guitar, Rhodes, cello...), nhịp độ chậm/vừa, cảm xúc (ấm áp, sâu lắng, tập trung)...`}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9B958C] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9] resize-y"
                  />
                </div>
              </div>

              {localError && (
                <div className="px-3.5 py-2.5 rounded-xl border border-rose-300 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/35 text-xs text-rose-700 dark:text-rose-200">
                  {localError}
                </div>
              )}

              {localGenerating && (
                <div className="px-4 py-3 rounded-xl border border-emerald-300/80 dark:border-emerald-800/60 bg-emerald-50/75 dark:bg-emerald-950/30 flex items-center gap-3 text-xs text-emerald-900 dark:text-emerald-200">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium">
                      {em} đang phối khí &amp; xuất MP3 48kHz bằng{' '}
                      {mode === 'clip' ? 'Lyria 3 Clip (30 giây)' : 'Google Lyria 4 (48kHz)'}...
                    </p>
                    <p className="text-[11px] opacity-80 mt-0.5">
                      Thường mất khoảng {mode === 'clip' ? '10–25 giây' : '25–55 giây'}. Nhạc xong sẽ tự lưu bền vững vào thư viện.
                    </p>
                  </div>
                </div>
              )}
            </form>
          ) : (
            <div className="space-y-3">
              {justSavedTitle && (
                <div className="px-3.5 py-2.5 rounded-xl border border-emerald-300/80 dark:border-emerald-800/60 bg-emerald-50/75 dark:bg-emerald-950/30 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2">
                  <span>
                    Đã lưu “<strong>{justSavedTitle}</strong>” vào thư viện IndexedDB (đồng bộ ngay với Focus &amp; Hỏi Em) 🎵
                  </span>
                  <button
                    type="button"
                    onClick={() => setJustSavedTitle(null)}
                    className="underline shrink-0 cursor-pointer"
                  >
                    Ẩn
                  </button>
                </div>
              )}

              {loadingLibrary && tracks.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-[#6B655E] dark:text-[#9B958C]">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Đang tải thư viện nhạc AI từ IndexedDB...</span>
                </div>
              ) : tracks.length === 0 ? (
                <div className="py-12 px-4 text-center rounded-xl border border-dashed border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF]/60 dark:bg-[#1C1B19]/60 space-y-2.5">
                  <Music2 className="w-7 h-7 mx-auto text-[#8A837A]" />
                  <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    Chưa có bản nhạc AI nào trong thư viện
                  </p>
                  <p className="text-xs text-[#6B655E] dark:text-[#9B958C] max-w-sm mx-auto">
                    Bấm sang tab “Sáng tác nhạc mới” để tạo bản nhạc học tập đầu tiên bằng Google Lyria 4 — toàn bộ tệp MP3 48kHz sẽ được lưu bền vững ngay trên máy {anhLower}.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setActiveTab('create');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Sáng tác bản đầu tiên</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {tracks.map((track) => (
                    <LibraryTrackRow
                      key={track.id}
                      track={track}
                      onDelete={(id) => void handleDeleteTrack(id)}
                      onPlayInFocus={handleFocusAction}
                      focusButtonLabel={source === 'focus' ? 'Chọn phát ngay' : 'Nghe trong Focus 🎧'}
                      onReusePrompt={(t) => {
                        setPrompt(t.prompt);
                        setTitle(t.title);
                        setMode(t.mode);
                        setInstrumentalOnly(t.instrumentalOnly);
                        setSelectedPresetId(null);
                        setActiveTab('create');
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
            {activeTab === 'create'
              ? mode === 'full'
                ? 'Lyria 4 (48kHz Stereo MP3 · tự động dự phòng Lyria 3.5)'
                : 'Lyria 3 Clip (30 giây · nhanh gọn, tối ưu lặp vòng)'
              : `${tracks.length} bản nhạc lưu cục bộ trong IndexedDB`}
          </span>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              disabled={localGenerating}
              onClick={() => {
                playSoftTap();
                onClose();
              }}
              className="px-3.5 py-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs font-medium text-[#57534E] dark:text-[#C7C2BA] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] disabled:opacity-40 cursor-pointer"
            >
              Đóng
            </button>
            {activeTab === 'create' && (
              <button
                type="submit"
                form="music-studio-form"
                disabled={isBusy || !prompt.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-40 cursor-pointer"
              >
                {isBusy ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang sáng tác...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Sáng tác nhạc ngay 🎵</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

interface InteractiveGeneratedMusicProps {
  track: MusicTrackRecord;
  onOpenInFocus?: (track: MusicTrackRecord) => void;
  onClose?: () => void;
}

/**
 * Rich music card rendered directly inside Hỏi Em conversations after generating a track with Lyria 4.
 */
export const InteractiveGeneratedMusic: React.FC<InteractiveGeneratedMusicProps> = ({
  track,
  onOpenInFocus,
  onClose,
}) => {
  const audioUrl = useAudioBlobUrl(track.audioBase64, track.mimeType);
  const [looping, setLooping] = useState(true);
  const [showNotes, setShowNotes] = useState(false);
  const sizeLabel = useMemo(() => estimateAudioSizeLabel(track.audioBase64), [track.audioBase64]);

  return (
    <div className="rounded-2xl border border-emerald-200/90 dark:border-emerald-800/60 bg-[#FFFFFF] dark:bg-[#1C1B19] shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-[#EFECE6] dark:border-[#2A2825] bg-emerald-50/55 dark:bg-emerald-950/25 flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-900 dark:text-emerald-200">
              <Music2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{track.title}</span>
            </span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-600/12 dark:bg-emerald-400/15 text-emerald-900 dark:text-emerald-200 whitespace-nowrap">
              {track.mode === 'clip'
                ? 'Lyria 3 Clip · 30s'
                : track.model === 'lyria-3.5'
                  ? 'Lyria 3.5 · ~2 phút'
                  : 'Lyria 4 · 48kHz'}
            </span>
            {track.instrumentalOnly && (
              <span className="px-1.5 py-0.5 rounded text-[10px] bg-black/[0.05] dark:bg-white/10 text-[#57534E] dark:text-[#C7C2BA] whitespace-nowrap">
                Không lời
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-1 line-clamp-2">
            {track.prompt}
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              onClose();
            }}
            aria-label="Ẩn thẻ nhạc"
            title="Ẩn khỏi khung chat (nhạc vẫn lưu trong thư viện)"
            className="p-1 rounded-md text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="p-4 space-y-3">
        {audioUrl && (
          <audio
            controls
            loop={looping}
            preload="metadata"
            src={audioUrl}
            className="w-full h-10"
          />
        )}

        {track.description && (
          <div>
            <button
              type="button"
              onClick={() => setShowNotes((v) => !v)}
              className="text-[11px] text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] underline underline-offset-2 cursor-pointer"
            >
              {showNotes ? 'Ẩn ghi chú phối khí' : 'Xem ghi chú phối khí từ Lyria'}
            </button>
            {showNotes && (
              <p className="mt-1.5 text-xs text-[#57534E] dark:text-[#BDB7AD] whitespace-pre-wrap bg-[#FAF9F6] dark:bg-[#141312] p-2.5 rounded-lg border border-[#EFECE6] dark:border-[#2A2825]">
                {track.description}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                setLooping((v) => !v);
              }}
              aria-pressed={looping}
              className={`h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
                looping
                  ? 'border-emerald-500/75 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                  : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>{looping ? 'Lặp lại: BẬT' : 'Lặp lại: TẮT'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSoftTap();
                downloadMusicTrack(track);
              }}
              className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs font-medium text-[#1C1917] dark:text-[#E5E0D8] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải MP3</span>
              {sizeLabel && (
                <span className="text-[10px] opacity-70 tabular-nums">({sizeLabel})</span>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                try {
                  const blob = audioBase64ToBlob(track.audioBase64, track.mimeType || 'audio/mpeg');
                  const file = new File([blob], track.title, { type: track.mimeType || 'audio/mpeg' });
                  loadCustomAudioFile(file, true);
                } catch {
                  // ignore
                }
              }}
              className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg bg-amber-600 text-white hover:bg-amber-700 text-xs font-medium active:scale-[0.98] transition-all cursor-pointer"
              title="Phát nền liên tục ngay cả khi chuyển sang Học / Ôn tập"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Phát nền khi học</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSoftTap();
                if (onOpenInFocus) {
                  onOpenInFocus(track);
                } else {
                  requestOpenFocusMusic(track.id);
                }
              }}
              className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>Nghe trong Focus 🎧</span>
            </button>
          </div>
        </div>

        <p className="text-[10px] text-[#8A837A] dark:text-[#7E786F]">
          Đã lưu tự động vào thư viện nhạc AI (IndexedDB) — chọn ngay trong biểu tượng loa ở thanh dưới khi đang Học / Ôn tập!
        </p>
      </div>
    </div>
  );
};

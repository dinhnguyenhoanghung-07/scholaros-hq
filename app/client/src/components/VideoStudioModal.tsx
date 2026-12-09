import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Clock,
  Download,
  Eraser,
  Film,
  History,
  Layers,
  Loader2,
  MessageSquarePlus,
  Plus,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { playSoftTap, playTypingKeySound } from '../utils/audio';
import {
  GeneratedVideoVersion,
  VideoAspectRatio,
  VideoDurationSeconds,
  VideoResolution,
} from '../types';

export type SavedVideoSource = 'tutor' | 'drawer';

export interface SavedVideoRecord {
  id: string;
  title: string;
  source: SavedVideoSource;
  sourceLabel: string;
  activeVersionIndex: number;
  versions: GeneratedVideoVersion[];
  createdAt: string;
  updatedAt: string;
}

const VIDEO_DB_NAME = 'scholaros_videos_db';
const VIDEO_DB_VERSION = 1;
const VIDEO_STORE_NAME = 'videos';
const MAX_VIDEO_RECORDS = 15;
export const VIDEOS_UPDATED_EVENT = 'scholaros-videos-updated';

const memoryVideoFallback = new Map<string, SavedVideoRecord>();
let videoDbPromise: Promise<IDBDatabase | null> | null = null;

function isIndexedDBAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function notifyVideosUpdated(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(VIDEOS_UPDATED_EVENT));
  } catch {
    // Ignore CustomEvent dispatch errors
  }
}

function normalizeVideoRecord(raw: SavedVideoRecord): SavedVideoRecord {
  const now = new Date().toISOString();
  const versions = Array.isArray(raw.versions)
    ? raw.versions
        .filter((v) => v && typeof v.videoUrl === 'string' && v.videoUrl.length > 0)
        .map((v) => ({
          ...v,
          model: v.model || 'gemini-omni-1.2-flash',
          duration: v.duration || `${v.durationSeconds || 5}s`,
          durationSeconds: v.durationSeconds || 5,
          resolution: v.resolution || '360p',
          aspectRatio: v.aspectRatio || '16:9',
          createdAt: v.createdAt || raw.updatedAt || now,
        }))
    : [];
  const maxIdx = Math.max(0, versions.length - 1);
  const clampedActive = Math.max(0, Math.min(raw.activeVersionIndex || 0, maxIdx));
  return {
    id: raw.id,
    title: (raw.title || 'Video học tập AI').trim() || 'Video học tập AI',
    source: raw.source || 'tutor',
    sourceLabel: (raw.sourceLabel || 'Hỏi Em').trim() || 'Hỏi Em',
    activeVersionIndex: clampedActive,
    versions,
    createdAt: raw.createdAt || now,
    updatedAt: raw.updatedAt || now,
  };
}

function sortVideosNewestFirst(records: SavedVideoRecord[]): SavedVideoRecord[] {
  return [...records].sort((a, b) => {
    const tB = Date.parse(b.updatedAt || b.createdAt || '') || 0;
    const tA = Date.parse(a.updatedAt || a.createdAt || '') || 0;
    if (tB !== tA) return tB - tA;
    return (b.updatedAt || '').localeCompare(a.updatedAt || '');
  });
}

function openVideoDB(): Promise<IDBDatabase | null> {
  if (!isIndexedDBAvailable()) {
    return Promise.resolve(null);
  }
  if (videoDbPromise) return videoDbPromise;

  videoDbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const request = window.indexedDB.open(VIDEO_DB_NAME, VIDEO_DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(VIDEO_STORE_NAME)) {
          const store = db.createObjectStore(VIDEO_STORE_NAME, { keyPath: 'id' });
          store.createIndex('updatedAt', 'updatedAt', { unique: false });
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          videoDbPromise = null;
        };
        resolve(db);
      };

      request.onerror = () => {
        videoDbPromise = null;
        resolve(null);
      };

      request.onblocked = () => {
        resolve(null);
      };
    } catch {
      videoDbPromise = null;
      resolve(null);
    }
  });

  return videoDbPromise;
}

function pruneVideoMemoryFallback(): void {
  const sorted = sortVideosNewestFirst(Array.from(memoryVideoFallback.values()));
  if (sorted.length <= MAX_VIDEO_RECORDS) return;
  for (const stale of sorted.slice(MAX_VIDEO_RECORDS)) {
    memoryVideoFallback.delete(stale.id);
  }
}

export async function listSavedVideos(): Promise<SavedVideoRecord[]> {
  const db = await openVideoDB();
  if (!db) {
    return sortVideosNewestFirst(Array.from(memoryVideoFallback.values()));
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(VIDEO_STORE_NAME, 'readonly');
      const store = tx.objectStore(VIDEO_STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rawList = Array.isArray(req.result) ? (req.result as SavedVideoRecord[]) : [];
        const normalized = rawList
          .filter((item) => item && typeof item.id === 'string' && Array.isArray(item.versions))
          .map(normalizeVideoRecord)
          .filter((item) => item.versions.length > 0);
        resolve(sortVideosNewestFirst(normalized));
      };
      req.onerror = () => resolve([]);
    } catch {
      videoDbPromise = null;
      resolve(sortVideosNewestFirst(Array.from(memoryVideoFallback.values())));
    }
  });
}

export async function saveVideoRecord(record: SavedVideoRecord): Promise<SavedVideoRecord> {
  const normalized = normalizeVideoRecord(record);
  if (normalized.versions.length === 0) {
    return normalized;
  }

  const db = await openVideoDB();
  if (!db) {
    memoryVideoFallback.set(normalized.id, normalized);
    pruneVideoMemoryFallback();
    notifyVideosUpdated();
    return normalized;
  }

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(VIDEO_STORE_NAME, 'readwrite');
      const store = tx.objectStore(VIDEO_STORE_NAME);
      store.put(normalized);

      const getAllReq = store.getAll();
      getAllReq.onsuccess = () => {
        const list = Array.isArray(getAllReq.result)
          ? (getAllReq.result as SavedVideoRecord[])
          : [];
        if (list.length > MAX_VIDEO_RECORDS) {
          const sorted = sortVideosNewestFirst(list);
          for (const stale of sorted.slice(MAX_VIDEO_RECORDS)) {
            if (stale?.id && stale.id !== normalized.id) {
              try {
                store.delete(stale.id);
              } catch {
                // ignore individual delete errors
              }
            }
          }
        }
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      videoDbPromise = null;
      memoryVideoFallback.set(normalized.id, normalized);
      pruneVideoMemoryFallback();
      resolve();
    }
  });

  notifyVideosUpdated();
  return normalized;
}

export async function deleteVideoRecord(id: string): Promise<void> {
  const cleanId = (id || '').trim();
  if (!cleanId) return;

  memoryVideoFallback.delete(cleanId);

  const db = await openVideoDB();
  if (!db) {
    notifyVideosUpdated();
    return;
  }

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(VIDEO_STORE_NAME, 'readwrite');
      const store = tx.objectStore(VIDEO_STORE_NAME);
      store.delete(cleanId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      videoDbPromise = null;
      resolve();
    }
  });

  notifyVideosUpdated();
}

export function subscribeVideoHistory(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = () => cb();
  window.addEventListener(VIDEOS_UPDATED_EVENT, listener);
  return () => window.removeEventListener(VIDEOS_UPDATED_EVENT, listener);
}

export function downloadVideoAsset(videoUrl: string, titleHint?: string): void {
  if (!videoUrl || typeof document === 'undefined') return;
  const slug =
    (titleHint || 'video-gemini-omni-1-2')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'video-scholaros';

  let href = videoUrl;
  let objectUrlToRevoke: string | null = null;

  if (videoUrl.startsWith('data:')) {
    try {
      const [header, b64] = videoUrl.split(',');
      const mimeMatch = /^data:([^;]+);base64$/i.exec(header || '');
      const mime = mimeMatch?.[1] || 'video/mp4';
      const binary = atob(b64 || '');
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: mime });
      objectUrlToRevoke = URL.createObjectURL(blob);
      href = objectUrlToRevoke;
    } catch {
      href = videoUrl;
    }
  }

  const link = document.createElement('a');
  link.href = href;
  link.download = `${slug}.mp4`;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  if (objectUrlToRevoke) {
    window.setTimeout(() => {
      try {
        URL.revokeObjectURL(objectUrlToRevoke!);
      } catch {
        // ignore revoke error
      }
    }, 3000);
  }
}

export const VIDEO_DURATION_OPTIONS: Array<{
  seconds: VideoDurationSeconds;
  label: string;
  hint: string;
}> = [
  { seconds: 5, label: '5s (Mặc định)', hint: 'Nhanh, gọn, tiết kiệm chi phí nhất' },
  { seconds: 8, label: '8s', hint: 'Đủ nhịp minh họa một quy trình ngắn' },
  { seconds: 10, label: '10s', hint: 'Chi tiết hơn cho cảnh học tập sinh động' },
];

export const VIDEO_ASPECT_OPTIONS: Array<{
  id: VideoAspectRatio;
  label: string;
  hint: string;
}> = [
  { id: '16:9', label: '16:9 Ngang', hint: 'Màn hình rộng chuẩn bài giảng & desktop' },
  { id: '9:16', label: '9:16 Dọc', hint: 'Khung dọc gọn mắt trên điện thoại' },
];

export const VIDEO_RESOLUTION_OPTIONS: Array<{
  id: VideoResolution;
  label: string;
  ratePerSecond: number;
  priceTag: string;
}> = [
  {
    id: '360p',
    label: '360p Tiết kiệm',
    ratePerSecond: 0.023,
    priceTag: '~$0.023/s',
  },
  {
    id: '720p',
    label: '720p HD',
    ratePerSecond: 0.07,
    priceTag: '~$0.07/s',
  },
  {
    id: '1080p',
    label: '1080p Full HD',
    ratePerSecond: 0.104,
    priceTag: '~$0.104/s',
  },
];

export function estimateVideoCostUsd(
  resolution: VideoResolution,
  durationSeconds: number
): string {
  const opt =
    VIDEO_RESOLUTION_OPTIONS.find((r) => r.id === resolution) || VIDEO_RESOLUTION_OPTIONS[0];
  const cost = opt.ratePerSecond * durationSeconds;
  return cost.toFixed(2);
}

export const QUICK_VIDEO_SUGGESTIONS: Array<{
  id: string;
  label: string;
  prompt: string;
}> = [
  {
    id: 'array_1d_visual',
    label: 'Mô phỏng trực quan mảng 1 chiều',
    prompt:
      'Mô phỏng trực quan mảng 1 chiều trong lập trình C++: các ô nhớ liền kề [0..4] hiển thị giá trị sáng lên từng bước khi vòng lặp for duyệt qua và cộng dồn tổng, đồ họa giáo dục tối giản sắc nét trên nền giấy sáng, kèm hiệu ứng âm thanh chuyển động nhẹ nhàng.',
  },
  {
    id: 'physics_math_visual',
    label: 'Giải thích vật lý/toán học sinh động',
    prompt:
      'Minh họa trực quan con lắc đơn dao động điều hòa và đường cong đồ thị hình sin vẽ mượt theo thời gian, biểu diễn sự chuyển hóa giữa động năng và thế năng bằng hai cột màu hài hòa, ánh sáng phòng học ấm áp và âm thanh tích tắc êm dịu.',
  },
  {
    id: 'rainy_library_study',
    label: 'Góc học tập thư viện mưa ấm áp',
    prompt:
      'Cận cảnh góc bàn học gỗ ấm áp trong thư viện yên tĩnh bên cửa sổ mưa nhẹ rơi, ánh đèn bàn vàng dịu chiếu lên cuốn vở mở và tách trà nóng bốc khói nhẹ, góc máy di chuyển chậm thư thái kèm âm thanh mưa rơi ngoài hiên êm dịu.',
  },
];

export const QUICK_VIDEO_FEEDBACK_CHIPS: string[] = [
  'Chuyển động chậm & dễ quan sát hơn',
  'Ánh sáng ấm áp, rõ nét hơn',
  'Góc quay cận cảnh rõ chi tiết hơn',
  'Âm thanh nền dịu nhẹ hơn',
  'Phong cách tối giản học thuật hơn',
];

function toggleVideoFeedbackChip(current: string, chip: string): string {
  const cleanChip = chip.trim();
  const parts = current
    .split(/[,;\n]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const idx = parts.findIndex((p) => p.toLowerCase() === cleanChip.toLowerCase());
  if (idx !== -1) {
    parts.splice(idx, 1);
    return parts.join(', ');
  }
  parts.push(cleanChip);
  return parts.join(', ');
}

function hasVideoFeedbackChip(current: string, chip: string): boolean {
  const target = chip.trim().toLowerCase();
  return current
    .split(/[,;\n]+/)
    .map((p) => p.trim().toLowerCase())
    .includes(target);
}

function formatVideoTimestamp(isoString?: string): string {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  return `${hh}:${mm} · ${dd}/${mo}/${d.getFullYear()}`;
}

export interface VideoStudioSubmitPayload {
  prompt: string;
  durationSeconds: VideoDurationSeconds;
  aspectRatio: VideoAspectRatio;
  resolution: VideoResolution;
}

interface VideoStudioModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: VideoStudioSubmitPayload) => void | Promise<void>;
  initialPrompt?: string;
  initialTab?: 'create' | 'history';
  contextBadge?: string;
  submitting?: boolean;
  userName?: string;
  companionName?: string;
}

export const VideoStudioModal: React.FC<VideoStudioModalProps> = ({
  open,
  onClose,
  onSubmit,
  initialPrompt = '',
  initialTab = 'create',
  contextBadge,
  submitting = false,
  userName = 'Anh',
  companionName = 'Em',
}) => {
  const [activeTab, setActiveTab] = useState<'create' | 'history'>(initialTab);
  const [promptText, setPromptText] = useState(initialPrompt);
  const [durationSeconds, setDurationSeconds] = useState<VideoDurationSeconds>(5);
  const [aspectRatio, setAspectRatio] = useState<VideoAspectRatio>('16:9');
  const [resolution, setResolution] = useState<VideoResolution>('360p');

  const [historyRecords, setHistoryRecords] = useState<SavedVideoRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [cardVersionMap, setCardVersionMap] = useState<Record<string, number>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const anhLower = (userName || 'Anh').trim().toLowerCase() || 'anh';
  const em = (companionName || 'Em').trim() || 'Em';

  const refreshHistory = useCallback(async (showSpinner = false) => {
    if (showSpinner) setHistoryLoading(true);
    try {
      const items = await listSavedVideos();
      setHistoryRecords(items);
    } finally {
      if (showSpinner) setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setActiveTab(initialTab);
    setPromptText(initialPrompt);
    void refreshHistory(historyRecords.length === 0);
    const unsubscribe = subscribeVideoHistory(() => {
      void refreshHistory(false);
    });
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialPrompt, initialTab, refreshHistory]);

  useEffect(() => {
    if (!open || activeTab !== 'create') return;
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
  }, [open, activeTab]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        e.stopImmediatePropagation();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [open, submitting, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const estimatedCost = estimateVideoCostUsd(resolution, durationSeconds);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleaned = promptText.trim();
    if (!cleaned || submitting) return;
    playSoftTap();
    void onSubmit({
      prompt: cleaned,
      durationSeconds,
      aspectRatio,
      resolution,
    });
  };

  const handleDeleteHistory = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteVideoRecord(id);
      setConfirmDeleteId((prev) => (prev === id ? null : prev));
    } finally {
      setDeletingId(null);
    }
  };

  const handleReuseFromHistory = (record: SavedVideoRecord) => {
    playSoftTap();
    const rawIdx =
      typeof cardVersionMap[record.id] === 'number'
        ? cardVersionMap[record.id]
        : record.activeVersionIndex || 0;
    const safeIdx = Math.max(0, Math.min(rawIdx, record.versions.length - 1));
    const ver = record.versions[safeIdx] || record.versions[0];
    if (ver) {
      setPromptText(ver.prompt || record.title);
      if (ver.aspectRatio === '16:9' || ver.aspectRatio === '9:16') {
        setAspectRatio(ver.aspectRatio);
      }
      if (ver.resolution === '360p' || ver.resolution === '720p' || ver.resolution === '1080p') {
        setResolution(ver.resolution);
      }
      if (ver.durationSeconds === 5 || ver.durationSeconds === 8 || ver.durationSeconds === 10) {
        setDurationSeconds(ver.durationSeconds);
      }
    }
    setActiveTab('create');
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Tạo video AI Gemini Omni 1.2 Flash"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          playSoftTap();
          onClose();
        }
      }}
    >
      <div
        className={`w-full ${
          activeTab === 'history' ? 'max-w-4xl' : 'max-w-2xl'
        } max-h-[90vh] flex flex-col rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#181715] shadow-2xl overflow-hidden transition-[max-width] duration-200`}
      >
        {/* Header */}
        <div className="px-5 pt-4 pb-3 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-indigo-500/12 dark:bg-indigo-400/15 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                  <Film className="w-4 h-4" />
                </span>
                <h3 className="text-base font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                  Tạo video AI (Gemini Omni 1.2 Flash)
                </h3>
              </div>
              <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                Video chính thức của Google có âm thanh gốc · Mô tả cảnh học tập {anhLower} muốn {em.toLowerCase()} dựng hoặc xem lại lịch sử video
              </p>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                playSoftTap();
                onClose();
              }}
              className="p-1.5 rounded-lg text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] transition-colors disabled:opacity-40 cursor-pointer"
              aria-label="Đóng hộp tạo video"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 2 Tabs */}
          <div
            role="tablist"
            aria-label="Chế độ xưởng video AI"
            className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F3F1EC] dark:bg-[#141312] border border-[#E6E2DA] dark:border-[#2D2B28]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'create'}
              disabled={submitting}
              onClick={() => {
                playSoftTap();
                setActiveTab('create');
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                activeTab === 'create'
                  ? 'bg-[#FFFFFF] dark:bg-[#24221F] text-[#1C1917] dark:text-[#F2EFE9] shadow-xs border border-[#E6E2DA]/80 dark:border-[#34322E]'
                  : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
              }`}
            >
              <Film className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>Tạo video mới 🎬</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'history'}
              disabled={submitting}
              onClick={() => {
                playSoftTap();
                setActiveTab('history');
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                activeTab === 'history'
                  ? 'bg-[#FFFFFF] dark:bg-[#24221F] text-[#1C1917] dark:text-[#F2EFE9] shadow-xs border border-[#E6E2DA]/80 dark:border-[#34322E]'
                  : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
              }`}
            >
              <History className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>Lịch sử video ({historyRecords.length})</span>
            </button>
          </div>
        </div>

        {/* Tab Body */}
        {activeTab === 'create' ? (
          <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-4">
              {contextBadge && (
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C] truncate">
                  Ngữ cảnh bài học ·{' '}
                  <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    {contextBadge}
                  </span>
                </p>
              )}

              {/* Prompt Input */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="video-studio-prompt-input"
                    className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]"
                  >
                    Mô tả cảnh video &amp; âm thanh mong muốn
                  </label>
                  <button
                    type="button"
                    disabled={!promptText || submitting}
                    onClick={() => {
                      playSoftTap();
                      setPromptText('');
                      requestAnimationFrame(() => textareaRef.current?.focus());
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#EAE6DE] dark:hover:bg-[#262422] disabled:opacity-35 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Eraser className="w-3 h-3" />
                    <span>Xóa nhanh</span>
                  </button>
                </div>

                <textarea
                  id="video-studio-prompt-input"
                  ref={textareaRef}
                  rows={4}
                  value={promptText}
                  disabled={submitting}
                  onChange={(e) => setPromptText(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                      e.preventDefault();
                      handleSubmit();
                      return;
                    }
                    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
                      playTypingKeySound(e.key);
                    }
                  }}
                  placeholder="Ví dụ: Mô phỏng trực quan thuật toán sắp xếp nổi bọt (Bubble Sort) với 5 cột chiều cao khác nhau tự đổi chỗ mượt mà kèm âm thanh nhẹ..."
                  className="w-full px-3.5 py-2.5 text-sm leading-relaxed rounded-xl border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9B958C] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9] resize-y min-h-[100px]"
                />

                {/* 3 Quick Study Suggestions */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C] mr-0.5">
                    Gợi ý học tập:
                  </span>
                  {QUICK_VIDEO_SUGGESTIONS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        playSoftTap();
                        setPromptText(item.prompt);
                        requestAnimationFrame(() => {
                          const el = textareaRef.current;
                          if (el) {
                            el.focus();
                            el.setSelectionRange(el.value.length, el.value.length);
                          }
                        });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[11px] font-medium text-[#57534E] dark:text-[#D6D3CD] hover:border-indigo-500/70 hover:text-indigo-900 dark:hover:text-indigo-200 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/30 transition-colors cursor-pointer disabled:opacity-45"
                    >
                      <Plus className="w-3 h-3 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#8A837A] dark:text-[#78716C]">
                  Mẹo: Video tạo xong có thể góp ý sửa trực tiếp ngay trong khung chat (Bản 1, Bản 2...) · Nhấn Ctrl+Enter (hoặc ⌘+Enter) để tạo ngay.
                </p>
              </div>

              {/* Duration & Aspect Ratio Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-2">
                  <span className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    Thời lượng video
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {VIDEO_DURATION_OPTIONS.map((opt) => {
                      const active = durationSeconds === opt.seconds;
                      return (
                        <button
                          key={opt.seconds}
                          type="button"
                          disabled={submitting}
                          title={opt.hint}
                          onClick={() => {
                            playSoftTap();
                            setDurationSeconds(opt.seconds);
                          }}
                          className={`px-2 py-2 rounded-xl border text-[11px] font-medium text-center transition-all whitespace-nowrap cursor-pointer ${
                            active
                              ? 'border-indigo-600/80 dark:border-indigo-400/80 bg-indigo-50/90 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-200 ring-1 ring-indigo-500/20'
                              : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#B5AFA6] hover:border-[#C8C2B6] dark:hover:border-[#4A4640] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    Tỷ lệ khung hình
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {VIDEO_ASPECT_OPTIONS.map((opt) => {
                      const active = aspectRatio === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={submitting}
                          title={opt.hint}
                          onClick={() => {
                            playSoftTap();
                            setAspectRatio(opt.id);
                          }}
                          className={`px-2.5 py-2 rounded-xl border text-[11px] font-medium text-center transition-all whitespace-nowrap cursor-pointer ${
                            active
                              ? 'border-indigo-600/80 dark:border-indigo-400/80 bg-indigo-50/90 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-200 ring-1 ring-indigo-500/20'
                              : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#B5AFA6] hover:border-[#C8C2B6] dark:hover:border-[#4A4640] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Resolution Selector */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    Độ phân giải &amp; mức phí ước tính
                  </span>
                  <span className="text-[11px] font-mono text-indigo-700 dark:text-indigo-300">
                    {durationSeconds}s · {resolution} · ~${estimatedCost}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {VIDEO_RESOLUTION_OPTIONS.map((opt) => {
                    const active = resolution === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={submitting}
                        onClick={() => {
                          playSoftTap();
                          setResolution(opt.id);
                        }}
                        className={`px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'border-indigo-600/80 dark:border-indigo-400/80 bg-indigo-50/90 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-100 ring-1 ring-indigo-500/20'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#B5AFA6] hover:border-[#C8C2B6] dark:hover:border-[#4A4640] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                        }`}
                      >
                        <div className="text-xs font-semibold">{opt.label}</div>
                        <div className="text-[11px] opacity-80 font-mono mt-0.5">{opt.priceTag}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 border-t border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C] inline-flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>Tự động tạo âm thanh gốc đồng bộ</span>
              </span>
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    playSoftTap();
                    onClose();
                  }}
                  className="px-4 py-2 rounded-xl border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] transition-colors disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={!promptText.trim() || submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Film className="w-3.5 h-3.5" />
                  )}
                  <span>Tạo video ngay (~${estimatedCost}) 🎬</span>
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5">
              {historyLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2.5 text-center">
                  <Loader2 className="w-5 h-5 animate-spin text-indigo-600 dark:text-indigo-400" />
                  <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                    Đang tải thư viện video đã lưu...
                  </p>
                </div>
              ) : historyRecords.length === 0 ? (
                <div className="py-10 px-6 rounded-2xl border border-dashed border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF]/70 dark:bg-[#1C1B19]/60 flex flex-col items-center justify-center text-center gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-indigo-500/12 dark:bg-indigo-400/15 text-indigo-700 dark:text-indigo-300 flex items-center justify-center">
                    <Film className="w-5 h-5" />
                  </span>
                  <div className="space-y-1 max-w-md">
                    <h4 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Chưa có video AI nào được lưu
                    </h4>
                    <p className="text-xs leading-relaxed text-[#6B655E] dark:text-[#9B958C]">
                      Mỗi video tạo bằng Gemini Omni 1.2 Flash (cùng các phiên bản Bản 1, Bản 2 sau góp ý) sẽ tự động lưu tại đây (tối đa 15 video mới nhất).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setActiveTab('create');
                    }}
                    className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <Film className="w-3.5 h-3.5" />
                    <span>Tạo video đầu tiên 🎬</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {historyRecords.map((record) => {
                    const rawIdx =
                      typeof cardVersionMap[record.id] === 'number'
                        ? cardVersionMap[record.id]
                        : record.activeVersionIndex || 0;
                    const activeIdx = Math.max(0, Math.min(rawIdx, record.versions.length - 1));
                    const activeVer = record.versions[activeIdx] || record.versions[0];
                    if (!activeVer) return null;

                    const versionCount = record.versions.length;
                    const timeLabel = formatVideoTimestamp(
                      activeVer.createdAt || record.updatedAt || record.createdAt
                    );
                    const isConfirmingDelete = confirmDeleteId === record.id;
                    const isDeleting = deletingId === record.id;
                    const downloadHint =
                      versionCount > 1 ? `${record.title}-ban-${activeIdx + 1}` : record.title;

                    return (
                      <article
                        key={record.id}
                        className="flex flex-col rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden shadow-[0_1px_3px_rgba(28,25,23,0.04)]"
                      >
                        <div className="p-2.5 bg-[#141312] border-b border-[#EFECE6] dark:border-[#262422]">
                          <video
                            key={activeVer.id}
                            src={activeVer.videoUrl}
                            controls
                            playsInline
                            preload="metadata"
                            className="w-full max-h-56 rounded-xl bg-black"
                          />
                        </div>

                        <div className="flex-1 flex flex-col p-3 gap-2">
                          <div className="space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <h4
                                className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] line-clamp-1"
                                title={record.title}
                              >
                                {record.title}
                              </h4>
                              {timeLabel && (
                                <span className="inline-flex items-center gap-1 text-[10px] text-[#8A837A] whitespace-nowrap shrink-0">
                                  <Clock className="w-2.5 h-2.5 shrink-0" />
                                  <span>{timeLabel}</span>
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-[#6B655E] dark:text-[#9B958C]">
                              <span className="px-1.5 py-0.5 rounded bg-indigo-50/90 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-200 border border-indigo-200/70 dark:border-indigo-800/60">
                                Omni 1.2 Flash
                              </span>
                              <span>
                                {activeVer.duration} · {activeVer.resolution} · {activeVer.aspectRatio}
                              </span>
                            </div>

                            <p
                              className="text-[11px] leading-relaxed text-[#57534E] dark:text-[#B5AFA6] line-clamp-2"
                              title={activeVer.prompt}
                            >
                              {activeVer.feedback
                                ? `Bản ${activeIdx + 1} · Góp ý: ${activeVer.feedback}`
                                : activeVer.prompt}
                            </p>
                          </div>

                          {versionCount > 1 && (
                            <div className="flex flex-wrap items-center gap-1 pt-0.5">
                              {record.versions.map((ver, idx) => {
                                const isCurrent = idx === activeIdx;
                                return (
                                  <button
                                    key={ver.id}
                                    type="button"
                                    onClick={() => {
                                      playSoftTap();
                                      setCardVersionMap((prev) => ({ ...prev, [record.id]: idx }));
                                    }}
                                    title={ver.feedback ? `Góp ý: ${ver.feedback}` : `Xem Bản ${idx + 1}`}
                                    className={`px-1.5 py-0.5 rounded-md border text-[10px] font-medium transition-colors cursor-pointer ${
                                      isCurrent
                                        ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                                        : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                                    }`}
                                  >
                                    Bản {idx + 1}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          <div className="mt-auto pt-2 border-t border-[#F0EDE7] dark:border-[#262422] flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleReuseFromHistory(record)}
                              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-indigo-400/50 dark:border-indigo-700/60 bg-indigo-50/75 dark:bg-indigo-950/30 text-[11px] font-medium text-indigo-950 dark:text-indigo-200 hover:bg-indigo-100/80 dark:hover:bg-indigo-950/50 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Sparkles className="w-3 h-3 text-indigo-600 dark:text-indigo-400 shrink-0" />
                              <span>Dùng lại mô tả ✨</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                playSoftTap();
                                downloadVideoAsset(activeVer.videoUrl, downloadHint);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Download className="w-3 h-3 text-[#6B655E] dark:text-[#9B958C] shrink-0" />
                              <span>Tải MP4 ⬇️</span>
                            </button>

                            {isConfirmingDelete ? (
                              <div className="inline-flex items-center gap-1 ml-auto">
                                <button
                                  type="button"
                                  disabled={isDeleting}
                                  onClick={() => {
                                    playSoftTap();
                                    void handleDeleteHistory(record.id);
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                                >
                                  {isDeleting ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Trash2 className="w-3 h-3" />
                                  )}
                                  <span>Xác nhận</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isDeleting}
                                  onClick={() => {
                                    playSoftTap();
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-2 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                                >
                                  Hủy
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  playSoftTap();
                                  setConfirmDeleteId(record.id);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-transparent text-[11px] font-medium text-[#8A837A] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50/70 dark:hover:bg-rose-950/30 transition-colors whitespace-nowrap ml-auto cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3 shrink-0" />
                                <span>Xóa</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                Lưu tự động tối đa {MAX_VIDEO_RECORDS} video gần nhất trong trình duyệt (IndexedDB)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    setActiveTab('create');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-500/40 bg-indigo-50/80 dark:bg-indigo-950/30 text-xs font-semibold text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100/80 dark:hover:bg-indigo-950/50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>Tạo video mới 🎬</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    onClose();
                  }}
                  className="px-4 py-2 rounded-xl border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

interface InteractiveGeneratedVideoProps {
  title: string;
  versions: GeneratedVideoVersion[];
  activeVersionIndex: number;
  onSelectVersion: (index: number) => void;
  onRevise: (feedback: string, baseVersion: GeneratedVideoVersion) => Promise<void> | void;
  revising?: boolean;
  revisionError?: string | null;
  onClearRevisionError?: () => void;
  onClose?: () => void;
  userName?: string;
  companionName?: string;
  compact?: boolean;
}

export const InteractiveGeneratedVideo: React.FC<InteractiveGeneratedVideoProps> = ({
  title,
  versions,
  activeVersionIndex,
  onSelectVersion,
  onRevise,
  revising = false,
  revisionError = null,
  onClearRevisionError,
  onClose,
  userName = 'Anh',
  companionName = 'Em',
  compact = false,
}) => {
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [downloadedRecently, setDownloadedRecently] = useState(false);
  const feedbackInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (feedbackOpen) {
      requestAnimationFrame(() => feedbackInputRef.current?.focus());
    }
  }, [feedbackOpen]);

  if (!versions || versions.length === 0) return null;

  const safeIdx = Math.max(0, Math.min(activeVersionIndex, versions.length - 1));
  const activeVersion = versions[safeIdx] || versions[0];
  const anhLower = (userName || 'Anh').trim().toLowerCase() || 'anh';
  const em = (companionName || 'Em').trim() || 'Em';
  const downloadHint =
    versions.length > 1 ? `${title}-ban-${safeIdx + 1}` : title;

  const handleSubmitRevision = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = feedbackText.trim();
    if (!clean || revising) return;
    playSoftTap();
    onClearRevisionError?.();
    await onRevise(clean, activeVersion);
    setFeedbackText('');
  };

  return (
    <div className="w-full rounded-xl overflow-hidden border border-indigo-200/80 dark:border-indigo-800/60 bg-[#FFFFFF] dark:bg-[#1C1B19] shadow-[0_1px_3px_rgba(28,25,23,0.05)]">
      {/* Header */}
      <div className="px-3.5 py-2 border-b border-[#EFECE6] dark:border-[#262422] bg-indigo-50/60 dark:bg-indigo-950/25 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5 min-w-0">
          <Film className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span className="truncate">{title}</span>
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-[#FFFFFF]/90 dark:bg-[#1C1B19] text-indigo-800 dark:text-indigo-200 border border-indigo-200/80 dark:border-indigo-800/60 whitespace-nowrap">
            Gemini Omni 1.2 Flash · có âm thanh gốc
          </span>
          {onClose && (
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                onClose();
              }}
              className="p-0.5 text-[#8A837A] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
              aria-label="Đóng thẻ video"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Version Strip & Video Specs */}
      <div className="px-3.5 py-2 border-b border-[#EFECE6] dark:border-[#262422] bg-[#FAF9F6] dark:bg-[#161513] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C] mr-1">
            <Layers className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
            <span>Phiên bản:</span>
          </span>
          {versions.map((ver, idx) => {
            const isSelected = idx === safeIdx;
            return (
              <button
                key={ver.id}
                type="button"
                onClick={() => {
                  playSoftTap();
                  onSelectVersion(idx);
                }}
                title={ver.feedback ? `Góp ý: ${ver.feedback}` : `Phiên bản ${idx + 1}`}
                className={`px-2 py-0.5 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                    : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                }`}
              >
                Bản {idx + 1}
              </button>
            );
          })}
        </div>

        <span className="text-[10px] font-mono text-[#6B655E] dark:text-[#9B958C]">
          {activeVersion.duration} · {activeVersion.resolution} · {activeVersion.aspectRatio}
        </span>
      </div>

      {/* Video Player */}
      <div className="relative p-3 bg-[#FAF9F6] dark:bg-[#141312]">
        <video
          key={activeVersion.id}
          src={activeVersion.videoUrl}
          controls
          playsInline
          className={`w-full rounded-xl bg-black ${compact ? 'max-h-72' : 'max-h-[440px]'}`}
        />

        {revising && (
          <div className="absolute inset-3 rounded-xl bg-black/60 backdrop-blur-[1.5px] flex flex-col items-center justify-center gap-2 p-4 text-center">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-300" />
            <span className="text-xs font-medium text-white">
              {em} đang dựng Bản {versions.length + 1} từ video này bằng Gemini Omni 1.2 Flash...
            </span>
          </div>
        )}
      </div>

      {/* Caption & Actions */}
      <div className="px-3.5 py-3 space-y-2.5 border-t border-[#EFECE6] dark:border-[#262422]">
        {activeVersion.feedback ? (
          <p className="text-[11px] font-medium text-indigo-800 dark:text-indigo-300">
            Bản {safeIdx + 1} · Đã chỉnh tiếp theo góp ý: “{activeVersion.feedback}”
          </p>
        ) : (
          <p className="text-xs text-[#57534E] dark:text-[#B5AFA6] leading-relaxed line-clamp-2">
            {activeVersion.prompt}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setFeedbackOpen((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              feedbackOpen
                ? 'border-indigo-600/80 dark:border-indigo-400/80 bg-indigo-50/90 dark:bg-indigo-950/45 text-indigo-950 dark:text-indigo-200'
                : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
            }`}
          >
            <MessageSquarePlus className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Chưa ưng · Góp ý sửa video ✨</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSoftTap();
              downloadVideoAsset(activeVersion.videoUrl, downloadHint);
              setDownloadedRecently(true);
              window.setTimeout(() => setDownloadedRecently(false), 1800);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] whitespace-nowrap cursor-pointer"
          >
            {downloadedRecently ? (
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Download className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            )}
            <span>{downloadedRecently ? 'Đang tải MP4 ✓' : 'Tải MP4 ⬇️'}</span>
          </button>
        </div>
      </div>

      {/* Collapsible Multi-Turn Video Feedback Drawer */}
      {(feedbackOpen || revising || Boolean(revisionError)) && (
        <div className="px-3.5 py-3 border-t border-[#EFECE6] dark:border-[#262422] bg-[#FAF9F6] dark:bg-[#161513] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>
                Chưa ưng · Góp ý sửa trực tiếp Bản {safeIdx + 1} (giữ lại các bản cũ)
              </span>
            </span>
            {!revising && (
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  setFeedbackOpen(false);
                  onClearRevisionError?.();
                }}
                className="text-[11px] text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
              >
                Ẩn
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_VIDEO_FEEDBACK_CHIPS.map((chip) => {
              const selected = hasVideoFeedbackChip(feedbackText, chip);
              return (
                <button
                  key={chip}
                  type="button"
                  disabled={revising}
                  onClick={() => {
                    playSoftTap();
                    setFeedbackText((prev) => toggleVideoFeedbackChip(prev, chip));
                    requestAnimationFrame(() => feedbackInputRef.current?.focus());
                  }}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-45 ${
                    selected
                      ? 'border-indigo-600/80 dark:border-indigo-400/80 bg-indigo-50/90 dark:bg-indigo-950/45 text-indigo-950 dark:text-indigo-200'
                      : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#B5AFA6] hover:border-[#C8C2B6] dark:hover:border-[#4A4640] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                  }`}
                >
                  {chip}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmitRevision} className="flex flex-col sm:flex-row gap-2">
            <input
              ref={feedbackInputRef}
              type="text"
              value={feedbackText}
              disabled={revising}
              onChange={(e) => setFeedbackText(e.target.value)}
              onKeyDown={(e) => {
                if (!e.ctrlKey && !e.metaKey && !e.altKey) {
                  playTypingKeySound(e.key);
                }
              }}
              placeholder="Nhập góp ý sửa video (VD: đổi nền sang tối dịu mắt, thêm hiệu ứng sáng ô mảng)..."
              className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9B958C] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
            />
            <button
              type="submit"
              disabled={!feedbackText.trim() || revising}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {revising ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>
                {revising ? `Đang sửa Bản ${versions.length + 1}...` : 'Sửa video theo góp ý ✨'}
              </span>
            </button>
          </form>

          {revising && (
            <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
              {em} đang chỉnh trực tiếp Bản {safeIdx + 1} thành Bản {versions.length + 1} bằng Gemini Omni 1.2 Flash cho {anhLower} — xong sẽ tự chuyển sang bản mới nhé 🎬
            </p>
          )}

          {revisionError && !revising && (
            <div className="px-3 py-2 rounded-lg border border-rose-200 dark:border-rose-800/60 bg-rose-50/70 dark:bg-rose-950/30 text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between gap-2">
              <span>{revisionError}</span>
              {onClearRevisionError && (
                <button
                  type="button"
                  onClick={onClearRevisionError}
                  className="p-0.5 text-rose-700 dark:text-rose-300 hover:opacity-80 cursor-pointer"
                  aria-label="Đóng thông báo lỗi"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Clock,
  Download,
  Eraser,
  FilePlus2,
  History,
  Image as ImageIcon,
  Layers,
  Loader2,
  MessageSquarePlus,
  Minus,
  Palette,
  Paperclip,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Scissors,
  Sparkles,
  Target,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import { playSoftTap, playTypingKeySound } from '../utils/audio';
import {
  IllustrationAspectRatio,
  IllustrationTone,
  ImageEditMode,
  ImageLayerInfo,
  ImageOutputFormat,
  ImageResolution,
} from '../services/aiClient';
import {
  SavedIllustrationRecord,
  SavedIllustrationSource,
  SavedIllustrationVersion,
  deleteIllustrationRecord,
  listIllustrations,
  saveIllustrationRecord,
  subscribeIllustrationHistory,
} from '../utils/illustrationHistoryStorage';

export type ImageAspectRatio = IllustrationAspectRatio;
export type ImageTone = IllustrationTone;

export const TRANSPARENT_CHECKERBOARD_CLS =
  'bg-[#F5F3EE] dark:bg-[#1B1A18] bg-[linear-gradient(45deg,rgba(120,113,108,0.16)_25%,transparent_25%,transparent_75%,rgba(120,113,108,0.16)_75%,rgba(120,113,108,0.16)),linear-gradient(45deg,rgba(120,113,108,0.16)_25%,transparent_25%,transparent_75%,rgba(120,113,108,0.16)_75%,rgba(120,113,108,0.16))] bg-[length:16px_16px] bg-[position:0_0,8px_8px]';

export function formatImageModelBadge(model?: string, modelUsed?: string): string {
  const effective = (modelUsed || model || 'gemini-nano-banana-3').trim().toLowerCase();
  if (effective.includes('nano-banana-3')) return 'Nano Banana 3';
  if (effective.includes('nano-banana-2.1')) return 'Nano Banana 2.1 (Dự phòng)';
  if (effective.includes('gemini-4')) return 'Nano Banana 3 · Vector';
  return 'Nano Banana 3';
}

export function isSvgAsset(version?: {
  outputFormat?: ImageOutputFormat;
  svgContent?: string;
  imageUrl?: string;
} | null): boolean {
  if (!version) return false;
  return (
    version.outputFormat === 'svg' ||
    Boolean(version.svgContent && version.svgContent.trim()) ||
    Boolean(version.imageUrl && version.imageUrl.startsWith('data:image/svg+xml'))
  );
}

export function decodeSvgFromVersion(version?: {
  svgContent?: string;
  imageUrl?: string;
} | null): string | null {
  if (!version) return null;
  if (version.svgContent && version.svgContent.trim()) {
    return version.svgContent.trim();
  }
  const url = version.imageUrl || '';
  if (!url.startsWith('data:image/svg+xml')) return null;
  try {
    const b64Match = /^data:image\/svg\+xml;base64,([\s\S]+)$/.exec(url);
    if (b64Match) {
      const binary = atob(b64Match[1]);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      return new TextDecoder('utf-8').decode(bytes);
    }
    const commaIdx = url.indexOf(',');
    if (commaIdx !== -1) {
      return decodeURIComponent(url.slice(commaIdx + 1));
    }
  } catch {
    return null;
  }
  return null;
}

export function encodeSvgToDataUrl(svgMarkup: string): string {
  const bytes = new TextEncoder().encode(svgMarkup);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return `data:image/svg+xml;base64,${btoa(binary)}`;
}

export interface EditableSvgTextEntry {
  index: number;
  text: string;
}

export function extractEditableSvgTexts(svgMarkup: string): EditableSvgTextEntry[] {
  if (typeof DOMParser === 'undefined' || !svgMarkup.trim()) return [];
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgMarkup, 'image/svg+xml');
    if (doc.querySelector('parsererror')) return [];
    const nodes = Array.from(doc.querySelectorAll('text'));
    const out: EditableSvgTextEntry[] = [];
    nodes.forEach((node, idx) => {
      const val = (node.textContent || '').replace(/\s+/g, ' ').trim();
      if (val) {
        out.push({ index: idx, text: val });
      }
    });
    return out;
  } catch {
    return [];
  }
}

export function applyEditedSvgTexts(
  svgMarkup: string,
  updates: Record<number, string>
): string | null {
  if (typeof DOMParser === 'undefined' || typeof XMLSerializer === 'undefined') return null;
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgMarkup, 'image/svg+xml');
    if (doc.querySelector('parsererror')) return null;
    const nodes = Array.from(doc.querySelectorAll('text'));
    Object.entries(updates).forEach(([rawIdx, nextText]) => {
      const idx = Number(rawIdx);
      const node = nodes[idx];
      if (!node) return;
      const tspans = Array.from(node.querySelectorAll('tspan'));
      if (tspans.length === 1) {
        tspans[0].textContent = nextText;
      } else {
        node.textContent = nextText;
      }
    });
    // Defense-in-depth client sanitization before serializing
    doc.querySelectorAll('script, foreignObject, iframe, object, embed').forEach((el) => el.remove());
    return new XMLSerializer().serializeToString(doc.documentElement);
  } catch {
    return null;
  }
}

export interface ImageStylePreset {
  id: 'study_diagram' | 'clear_infographic' | 'warm_illustration' | 'minimal_chalkboard';
  label: string;
  promptDirective: string;
}

export const IMAGE_STYLE_PRESETS: ImageStylePreset[] = [
  {
    id: 'study_diagram',
    label: 'Sơ đồ học tập',
    promptDirective:
      'Phong cách sơ đồ học tập trực quan, bố cục khối hộp và mũi tên rõ ràng, dễ hiểu và gọn gàng.',
  },
  {
    id: 'clear_infographic',
    label: 'Infographic rõ chữ',
    promptDirective:
      'Phong cách infographic học thuật hiện đại, chia mục khoa học, chữ nhãn sắc nét dễ đọc, màu sắc hài hòa.',
  },
  {
    id: 'warm_illustration',
    label: 'Minh họa ấm áp',
    promptDirective:
      'Phong cách tranh minh họa vẽ tay tinh tế, tông màu ấm áp nhẹ nhàng, gần gũi và truyền cảm hứng học tập.',
  },
  {
    id: 'minimal_chalkboard',
    label: 'Bảng phấn tối giản',
    promptDirective:
      'Phong cách bảng phấn tối giản, nét vẽ nổi bật, tập trung chặt chẽ vào các ý chính cốt lõi.',
  },
];

export const IMAGE_ASPECT_OPTIONS: Array<{
  id: ImageAspectRatio;
  label: string;
  hint: string;
}> = [
  { id: '16:9', label: '16:9 Ngang', hint: 'Rộng, hợp sơ đồ luồng' },
  { id: '1:1', label: '1:1 Vuông', hint: 'Cân đối, hợp thẻ học' },
  { id: '4:3', label: '4:3 Chuẩn', hint: 'Gọn đẹp như slide giảng' },
];

export const IMAGE_TONE_OPTIONS: Array<{
  id: ImageTone;
  label: string;
  hint: string;
}> = [
  { id: 'light', label: 'Giấy ấm sáng ☀️', hint: 'Nền kem sáng sắc nét' },
  { id: 'dark', label: 'Nền tối dịu 🌙', hint: 'Nền trầm dịu mắt học đêm' },
];

export const IMAGE_FORMAT_OPTIONS: Array<{
  id: ImageOutputFormat;
  label: string;
  hint: string;
}> = [
  { id: 'png', label: '🖼️ Ảnh PNG', hint: 'Ảnh raster sắc nét, hỗ trợ 1K–8K & nền trong suốt RGBA' },
  {
    id: 'svg',
    label: '📐 Sơ đồ SVG (sửa chữ được)',
    hint: 'Vector sắc nét mọi kích thước, chỉnh chữ trực tiếp không cần gọi AI lại',
  },
];

export const IMAGE_RESOLUTION_OPTIONS: Array<{
  id: ImageResolution;
  label: string;
  subLabel: string;
}> = [
  { id: '1K', label: '1K Chuẩn', subLabel: '~$0.034' },
  { id: '2K', label: '2K Sắc nét', subLabel: 'Slide / Ghi chú' },
  { id: '4K', label: '4K Siêu nét', subLabel: 'In ấn / Chi tiết cao' },
  { id: '8K', label: '8K Điện ảnh', subLabel: 'Nghệ thuật cực nét' },
];

export interface HexPalettePreset {
  id: string;
  label: string;
  colors: string[];
  badgeText: string;
}

export const HEX_PALETTE_PRESETS: HexPalettePreset[] = [
  {
    id: 'warm_paper',
    label: 'Giấy Ấm',
    colors: ['#F7F4ED', '#1E293B'],
    badgeText: '#F7F4ED / #1E293B',
  },
  {
    id: 'moss_forest',
    label: 'Rừng Rêu',
    colors: ['#0F766E', '#ECFDF5', '#134E4A'],
    badgeText: '#0F766E',
  },
  {
    id: 'amber_glow',
    label: 'Hổ Phách',
    colors: ['#D97706', '#FFFBEB', '#78350F'],
    badgeText: '#D97706',
  },
  {
    id: 'starry_night',
    label: 'Đêm Sao',
    colors: ['#0F172A', '#38BDF8'],
    badgeText: '#0F172A / #38BDF8',
  },
];

export const IMAGE_EDIT_MODE_OPTIONS: Array<{
  id: ImageEditMode;
  label: string;
  shortHint: string;
  defaultFeedback: string;
}> = [
  {
    id: 'precision',
    label: '🎯 Sửa chính xác 1 vùng',
    shortHint: 'Giữ 100% bố cục & chữ còn lại, chỉ chỉnh đúng vùng/chi tiết anh mô tả',
    defaultFeedback: '',
  },
  {
    id: 'cutout',
    label: '✂️ Tách nền PNG',
    shortHint: 'Cô lập chủ thể sạch đẹp sang nền trong suốt PNG RGBA',
    defaultFeedback: 'Cô lập chủ thể chính và tách nền trong suốt PNG RGBA sạch sắc nét',
  },
  {
    id: 'decompose',
    label: '🧩 Tách lớp',
    shortHint: 'Tách rõ các thành phần Nền · Chủ thể · Chữ để dễ biên tập',
    defaultFeedback: 'Tách rõ cấu trúc các lớp Nền, Chủ thể và Chữ thật sạch sẽ, dễ đọc',
  },
];

export const QUICK_PROMPT_SUGGESTIONS: Array<{
  id: string;
  label: string;
  addition: string;
}> = [
  {
    id: 'flowchart_example',
    label: 'Sơ đồ khối có ví dụ số',
    addition: 'Trình bày dạng sơ đồ khối từng bước kèm ví dụ số cụ thể chạy minh họa rõ ràng.',
  },
  {
    id: 'compare_two',
    label: 'So sánh 2 khái niệm',
    addition: 'Chia bố cục 2 cột so sánh trực diện điểm giống, điểm khác nhau và khi nào nên dùng.',
  },
  {
    id: 'real_life_analogy',
    label: 'Liên tưởng đời thực dễ nhớ',
    addition: 'Kết hợp hình ảnh liên tưởng đời thực gần gũi để nhìn 5 giây là nhớ ngay bản chất.',
  },
];

export const QUICK_IMAGE_FEEDBACK_CHIPS: string[] = [
  'Chữ to & rõ hơn',
  'Màu dịu mắt hơn',
  'Thêm ví dụ số cụ thể',
  'Vẽ tối giản hơn',
  'Đổi bố cục khác 🔄',
];

const RECENT_PROMPTS_STORAGE_KEY = 'scholaros_recent_image_prompts_v1';
const MAX_RECENT_PROMPTS = 5;

function loadRecentImagePrompts(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_PROMPTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map((item) => item.trim())
      .slice(0, MAX_RECENT_PROMPTS);
  } catch {
    return [];
  }
}

function saveRecentImagePrompt(prompt: string): string[] {
  const cleaned = prompt.trim();
  if (!cleaned) return loadRecentImagePrompts();
  const prev = loadRecentImagePrompts();
  const next = [cleaned, ...prev.filter((p) => p !== cleaned)].slice(0, MAX_RECENT_PROMPTS);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(RECENT_PROMPTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }
  return next;
}

function clearRecentImagePrompts(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(RECENT_PROMPTS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function toggleFeedbackChipText(current: string, chip: string): string {
  const cleanChip = chip.trim();
  const parts = current
    .split(/[,;\n]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const existingIdx = parts.findIndex((p) => p.toLowerCase() === cleanChip.toLowerCase());
  if (existingIdx !== -1) {
    parts.splice(existingIdx, 1);
    return parts.join(', ');
  }
  parts.push(cleanChip);
  return parts.join(', ');
}

function hasFeedbackChip(current: string, chip: string): boolean {
  const target = chip.trim().toLowerCase();
  return current
    .split(/[,;\n]+/)
    .map((p) => p.trim().toLowerCase())
    .includes(target);
}

function parseHexToken(raw: string): string | null {
  const cleaned = raw.trim().replace(/^#*/, '');
  if (/^([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return null;
}

function readFileAsReferenceImage(
  file: File
): Promise<{ dataUrl: string; base64: string; mimeType: string; name: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/.exec(dataUrl);
      if (!match) {
        reject(new Error('Định dạng ảnh tham chiếu chưa hợp lệ (hỗ trợ PNG/JPG/WebP).'));
        return;
      }
      resolve({
        dataUrl,
        mimeType: match[1] === 'image/jpg' ? 'image/jpeg' : match[1],
        base64: match[2],
        name: file.name || 'anh-tham-chieu.png',
      });
    };
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh tham chiếu.'));
    reader.readAsDataURL(file);
  });
}

export interface CustomImagePromptSubmitPayload {
  finalPrompt: string;
  userPrompt: string;
  styleId: ImageStylePreset['id'];
  styleLabel: string;
  aspectRatio: ImageAspectRatio;
  tone: ImageTone;
  outputFormat: ImageOutputFormat;
  resolution: ImageResolution;
  transparentBg: boolean;
  hexPalette?: string[];
  referenceImageBase64?: string;
  referenceMimeType?: string;
}

interface CustomImagePromptModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: CustomImagePromptSubmitPayload) => void | Promise<void>;
  initialPrompt?: string;
  initialTab?: 'create' | 'history';
  contextBadge?: string;
  submitting?: boolean;
  userName?: string;
  companionName?: string;
}

export const CustomImagePromptModal: React.FC<CustomImagePromptModalProps> = ({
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
  const [selectedStyleId, setSelectedStyleId] =
    useState<ImageStylePreset['id']>('study_diagram');
  const [aspectRatio, setAspectRatio] = useState<ImageAspectRatio>('16:9');
  const [tone, setTone] = useState<ImageTone>('light');
  const [outputFormat, setOutputFormat] = useState<ImageOutputFormat>('png');
  const [resolution, setResolution] = useState<ImageResolution>('1K');
  const [transparentBg, setTransparentBg] = useState<boolean>(false);
  const [hexPalette, setHexPalette] = useState<string[]>([]);
  const [customHexInput, setCustomHexInput] = useState<string>('');
  const [hexError, setHexError] = useState<string | null>(null);
  const [referenceImage, setReferenceImage] = useState<{
    dataUrl: string;
    base64: string;
    mimeType: string;
    name: string;
  } | null>(null);
  const [refError, setRefError] = useState<string | null>(null);
  const [recentPrompts, setRecentPrompts] = useState<string[]>([]);
  const [historyRecords, setHistoryRecords] = useState<SavedIllustrationRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const refFileInputRef = useRef<HTMLInputElement | null>(null);

  const anhLower = (userName || 'Anh').trim().toLowerCase() || 'anh';
  const em = (companionName || 'Em').trim() || 'Em';

  const refreshHistoryRecords = useCallback(async (showSpinner = false) => {
    if (showSpinner) setHistoryLoading(true);
    try {
      const items = await listIllustrations();
      setHistoryRecords(items);
    } finally {
      if (showSpinner) setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setActiveTab(initialTab);
    setPromptText(initialPrompt);
    setRecentPrompts(loadRecentImagePrompts());
    setHexError(null);
    setRefError(null);
    void refreshHistoryRecords(historyRecords.length === 0);
    const unsubscribe = subscribeIllustrationHistory(() => {
      void refreshHistoryRecords(false);
    });
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialPrompt, initialTab, refreshHistoryRecords]);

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
        if (document.querySelector('[data-image-lightbox-modal="true"]')) {
          return;
        }
        e.stopImmediatePropagation();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [open, submitting, onClose]);

  const handleAttachReferenceFile = useCallback(async (file: File) => {
    setRefError(null);
    if (!file.type.startsWith('image/')) {
      setRefError('Vui lòng chọn tệp ảnh hợp lệ (PNG, JPG, WebP hoặc GIF).');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setRefError('Ảnh tham chiếu vượt quá 12MB. Anh chọn ảnh nhẹ hơn giúp em nhé.');
      return;
    }
    try {
      const loaded = await readFileAsReferenceImage(file);
      setReferenceImage(loaded);
      playSoftTap();
    } catch (err) {
      setRefError(err instanceof Error ? err.message : 'Không thể đọc ảnh tham chiếu.');
    }
  }, []);

  const handleModalPaste = useCallback(
    (e: React.ClipboardEvent) => {
      if (submitting || activeTab !== 'create') return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            void handleAttachReferenceFile(file);
            return;
          }
        }
      }
    },
    [submitting, activeTab, handleAttachReferenceFile]
  );

  if (!open || typeof document === 'undefined') return null;

  const activeStyle =
    IMAGE_STYLE_PRESETS.find((s) => s.id === selectedStyleId) || IMAGE_STYLE_PRESETS[0];

  const handleApplySuggestion = (addition: string) => {
    playSoftTap();
    setPromptText((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return addition;
      if (trimmed.toLowerCase().includes(addition.toLowerCase())) return prev;
      return `${trimmed}\n${addition}`;
    });
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
  };

  const handleReuseFromHistory = (reusedPrompt: string, record: SavedIllustrationRecord) => {
    playSoftTap();
    const safeIdx = Math.max(0, Math.min(record.activeVersionIndex || 0, record.versions.length - 1));
    const selectedVersion = record.versions[safeIdx];
    setPromptText(reusedPrompt);
    if (selectedVersion?.aspectRatio) {
      setAspectRatio(selectedVersion.aspectRatio);
    }
    if (selectedVersion?.tone) {
      setTone(selectedVersion.tone);
    }
    if (selectedVersion?.outputFormat) {
      setOutputFormat(selectedVersion.outputFormat);
    }
    if (selectedVersion?.resolution) {
      setResolution(selectedVersion.resolution);
    }
    if (typeof selectedVersion?.transparentBg === 'boolean') {
      setTransparentBg(selectedVersion.transparentBg);
    }
    if (Array.isArray(selectedVersion?.hexPalette)) {
      setHexPalette(selectedVersion.hexPalette);
    }
    setActiveTab('create');
  };

  const handleAddCustomHex = () => {
    setHexError(null);
    const tokens = customHexInput
      .split(/[\s,;/]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (tokens.length === 0) return;

    const validParsed: string[] = [];
    for (const token of tokens) {
      const parsed = parseHexToken(token);
      if (!parsed) {
        setHexError(`Mã màu "${token}" chưa đúng chuẩn #Hex (ví dụ: #0F766E hoặc #D97706).`);
        return;
      }
      validParsed.push(parsed);
    }
    playSoftTap();
    setHexPalette((prev) => Array.from(new Set([...prev, ...validParsed])).slice(0, 6));
    setCustomHexInput('');
  };

  const handleTogglePresetPalette = (preset: HexPalettePreset) => {
    playSoftTap();
    setHexError(null);
    const same =
      hexPalette.length === preset.colors.length &&
      preset.colors.every((c, idx) => hexPalette[idx] === c);
    if (same) {
      setHexPalette([]);
    } else {
      setHexPalette([...preset.colors]);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleaned = promptText.trim();
    if (!cleaned || submitting) return;
    playSoftTap();
    const updatedHistory = saveRecentImagePrompt(cleaned);
    setRecentPrompts(updatedHistory);
    const finalPrompt = `${cleaned}\n\nYêu cầu phong cách: ${activeStyle.promptDirective}`;
    void onSubmit({
      finalPrompt,
      userPrompt: cleaned,
      styleId: activeStyle.id,
      styleLabel: activeStyle.label,
      aspectRatio,
      tone,
      outputFormat,
      resolution,
      transparentBg: outputFormat === 'png' ? transparentBg : false,
      hexPalette: hexPalette.length > 0 ? hexPalette : undefined,
      referenceImageBase64: referenceImage?.base64,
      referenceMimeType: referenceImage?.mimeType,
    });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Xưởng vẽ ảnh minh họa Nano Banana 3"
      onPaste={handleModalPaste}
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
        } max-h-[92vh] flex flex-col rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#181715] shadow-2xl overflow-hidden transition-[max-width] duration-200`}
      >
        {/* Modal Header */}
        <div className="px-5 pt-4 pb-3 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-amber-500/12 dark:bg-amber-400/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <ImageIcon className="w-4 h-4" />
                </span>
                <h3 className="text-base font-editorial font-semibold leading-snug text-[#1C1917] dark:text-[#F2EFE9]">
                  Studio Ảnh Nano Banana 3
                </h3>
                <span className="px-2 py-0.5 rounded-md border border-amber-400/50 bg-amber-50/90 dark:bg-amber-950/45 text-[10px] font-mono font-semibold text-amber-900 dark:text-amber-200 whitespace-nowrap">
                  gemini-nano-banana-3
                </span>
              </div>
              <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                PNG RGBA trong suốt · Sơ đồ Vector SVG sửa chữ trực tiếp · Độ phân giải 1K–8K · Mã màu #Hex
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
              aria-label="Đóng hộp vẽ ảnh"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 2 Quick Switch Tabs */}
          <div
            role="tablist"
            aria-label="Chế độ xưởng vẽ ảnh minh họa"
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
              <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Tạo ảnh mới ✨</span>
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
              <History className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Lịch sử ảnh đã vẽ ({historyRecords.length}) 🖼️</span>
            </button>
          </div>
        </div>

        {/* Modal Tab Content */}
        {activeTab === 'create' ? (
          <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-4">
              {contextBadge && (
                <p className="text-xs leading-relaxed text-[#6B655E] dark:text-[#9B958C] line-clamp-2">
                  Ngữ cảnh gợi ý ·{' '}
                  <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    {contextBadge}
                  </span>
                </p>
              )}

              {/* Prompt Textarea */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="custom-image-prompt-input"
                    className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]"
                  >
                    Mô tả điều {anhLower} muốn {em.toLowerCase()} vẽ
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
                  id="custom-image-prompt-input"
                  ref={textareaRef}
                  rows={3}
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
                  placeholder="Ví dụ: Vẽ sơ đồ so sánh Stack và Heap trong bộ nhớ C++ có mũi tên minh họa con trỏ..."
                  className="w-full px-3.5 py-2.5 text-sm leading-relaxed rounded-xl border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9B958C] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9] resize-y min-h-[88px]"
                />

                {/* 3 Quick Prompt Suggestions */}
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C] mr-0.5">
                    Thêm ý nhanh:
                  </span>
                  {QUICK_PROMPT_SUGGESTIONS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      disabled={submitting}
                      onClick={() => handleApplySuggestion(s.addition)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[11px] font-medium text-[#57534E] dark:text-[#D6D3CD] hover:border-amber-500/70 hover:text-amber-900 dark:hover:text-amber-200 hover:bg-amber-50/70 dark:hover:bg-amber-950/30 transition-colors cursor-pointer disabled:opacity-45"
                    >
                      <Plus className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>{s.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Recent Prompt History (max 5 in localStorage) */}
              {recentPrompts.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                      <Clock className="w-3.5 h-3.5 text-[#8A837A]" />
                      <span>Mô tả gần đây</span>
                    </span>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        playSoftTap();
                        clearRecentImagePrompts();
                        setRecentPrompts([]);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] text-[#8A837A] hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Xóa lịch sử</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {recentPrompts.map((item, idx) => (
                      <button
                        key={`${idx}-${item.slice(0, 24)}`}
                        type="button"
                        disabled={submitting}
                        onClick={() => {
                          playSoftTap();
                          setPromptText(item);
                          requestAnimationFrame(() => textareaRef.current?.focus());
                        }}
                        title={item}
                        className="max-w-full sm:max-w-[270px] truncate px-2.5 py-1 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#141312] text-[11px] text-[#57534E] dark:text-[#B5AFA6] hover:border-[#C8C2B6] dark:hover:border-[#4A4640] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] transition-colors cursor-pointer"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* NANO BANANA 3 CAPABILITY 1 & 2: Output Format (PNG vs SVG) & Resolution (1K / 2K / 4K / 8K) */}
              <div className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3.5">
                {/* Format Selector */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    Định dạng xuất
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {IMAGE_FORMAT_OPTIONS.map((opt) => {
                      const active = outputFormat === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={submitting}
                          onClick={() => {
                            playSoftTap();
                            setOutputFormat(opt.id);
                          }}
                          title={opt.hint}
                          className={`px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                            active
                              ? 'border-amber-600/80 dark:border-amber-400/80 bg-amber-50/90 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100 ring-1 ring-amber-500/20'
                              : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#57534E] dark:text-[#B5AFA6] hover:border-[#C8C2B6] dark:hover:border-[#4A4640] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                          }`}
                        >
                          <div className="text-xs font-semibold">{opt.label}</div>
                          <div className="text-[10.5px] opacity-75 mt-0.5 line-clamp-1">{opt.hint}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Resolution Selector + Native Transparent PNG Switch */}
                {outputFormat === 'png' && (
                  <>
                    <div className="space-y-1.5">
                      <span className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                        Độ phân giải (Nano Banana 3)
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {IMAGE_RESOLUTION_OPTIONS.map((opt) => {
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
                              className={`px-2 py-2 rounded-xl border text-center transition-all cursor-pointer ${
                                active
                                  ? 'border-amber-600/80 dark:border-amber-400/80 bg-amber-50/90 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100 ring-1 ring-amber-500/20'
                                  : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#57534E] dark:text-[#B5AFA6] hover:border-[#C8C2B6] dark:hover:border-[#4A4640] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                              }`}
                            >
                              <div className="text-[11px] font-semibold leading-tight">{opt.label}</div>
                              <div className="text-[10px] opacity-75 mt-0.5 font-mono">{opt.subLabel}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Native Transparent PNG RGBA Switch */}
                    <div className="pt-2 border-t border-[#EFECE6] dark:border-[#262422] flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                          🏁 Nền trong suốt (PNG RGBA)
                        </span>
                        <span className="block text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                          Xuất kênh alpha trong suốt — dán trực tiếp sơ đồ/icon vào Sổ tay, Docs, Slides
                        </span>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={transparentBg}
                        disabled={submitting}
                        onClick={() => {
                          playSoftTap();
                          setTransparentBg((v) => !v);
                        }}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                          transparentBg
                            ? 'bg-amber-600 dark:bg-amber-400'
                            : 'bg-[#D8D3C8] dark:bg-[#34322E]'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-[#FFFFFF] dark:bg-[#141312] transition-transform ${
                            transparentBg ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* 4 Quick Style Chips */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  Phong cách minh họa
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {IMAGE_STYLE_PRESETS.map((preset) => {
                    const isSelected = preset.id === selectedStyleId;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={submitting}
                        onClick={() => {
                          playSoftTap();
                          setSelectedStyleId(preset.id);
                        }}
                        className={`px-2.5 py-2 rounded-xl border text-[11px] font-medium text-center transition-all whitespace-nowrap truncate cursor-pointer ${
                          isSelected
                            ? 'border-amber-600/80 dark:border-amber-400/80 bg-amber-50/90 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 ring-1 ring-amber-500/20'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#B5AFA6] hover:border-[#C8C2B6] dark:hover:border-[#4A4640] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Aspect Ratio & Background Tone Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    Tỷ lệ khung hình
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {IMAGE_ASPECT_OPTIONS.map((opt) => {
                      const active = aspectRatio === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={submitting}
                          onClick={() => {
                            playSoftTap();
                            setAspectRatio(opt.id);
                          }}
                          title={opt.hint}
                          className={`px-2 py-2 rounded-xl border text-[11px] font-medium text-center transition-all whitespace-nowrap cursor-pointer ${
                            active
                              ? 'border-amber-600/80 dark:border-amber-400/80 bg-amber-50/90 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 ring-1 ring-amber-500/20'
                              : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#B5AFA6] hover:border-[#C8C2B6] dark:hover:border-[#4A4640] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    Tông nền {transparentBg && outputFormat === 'png' ? '(tạm tắt khi nền trong suốt)' : ''}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {IMAGE_TONE_OPTIONS.map((opt) => {
                      const active = tone === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={submitting || (transparentBg && outputFormat === 'png')}
                          onClick={() => {
                            playSoftTap();
                            setTone(opt.id);
                          }}
                          title={opt.hint}
                          className={`px-2.5 py-2 rounded-xl border text-[11px] font-medium text-center transition-all whitespace-nowrap cursor-pointer disabled:opacity-45 ${
                            active
                              ? 'border-amber-600/80 dark:border-amber-400/80 bg-amber-50/90 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 ring-1 ring-amber-500/20'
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

              {/* NANO BANANA 3 CAPABILITY 5: Hex Color Palette Control & Reference Image */}
              <div className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3.5">
                {/* Hex Color Palette */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                      <Palette className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>Tông màu mã #Hex (tùy chọn)</span>
                    </span>
                    {hexPalette.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          setHexPalette([]);
                        }}
                        className="text-[11px] text-[#8A837A] hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                      >
                        Xóa bảng màu
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {HEX_PALETTE_PRESETS.map((preset) => {
                      const active =
                        hexPalette.length === preset.colors.length &&
                        preset.colors.every((c, idx) => hexPalette[idx] === c);
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          disabled={submitting}
                          onClick={() => handleTogglePresetPalette(preset)}
                          className={`px-2.5 py-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                            active
                              ? 'border-amber-600/80 dark:border-amber-400/80 bg-amber-50/90 dark:bg-[#232018] text-amber-950 dark:text-amber-100'
                              : 'border-[#E6E2DA] dark:border-[#26334A] bg-[#FAF9F6] dark:bg-[#121927] text-[#57534E] dark:text-[#CBD5E1] hover:border-[#C8C2B6] dark:hover:border-[#3A4D6E]'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="inline-flex items-center -space-x-1 shrink-0">
                              {preset.colors.slice(0, 2).map((hex) => (
                                <span
                                  key={hex}
                                  className="w-3 h-3 rounded-full border border-black/20 dark:border-white/25 inline-block"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </span>
                            <span className="text-[11px] font-semibold truncate">{preset.label}</span>
                          </div>
                          <div className="text-[9.5px] font-mono opacity-75 truncate mt-0.5">
                            {preset.badgeText}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={customHexInput}
                      disabled={submitting}
                      onChange={(e) => {
                        setCustomHexInput(e.target.value);
                        if (hexError) setHexError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomHex();
                        }
                      }}
                      placeholder="Nhập mã #Hex tùy ý (VD: #0F766E, #F59E0B)..."
                      className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9B958C] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                    />
                    <button
                      type="button"
                      disabled={!customHexInput.trim() || submitting}
                      onClick={handleAddCustomHex}
                      className="px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#24221F] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EFECE6] dark:hover:bg-[#2E2B27] disabled:opacity-45 whitespace-nowrap cursor-pointer"
                    >
                      + Thêm mã
                    </button>
                  </div>

                  {hexError && (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400">{hexError}</p>
                  )}

                  {hexPalette.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {hexPalette.map((hex) => (
                        <span
                          key={hex}
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[11px] font-mono text-[#1C1917] dark:text-[#F2EFE9]"
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-black/20 dark:border-white/25 shrink-0"
                            style={{ backgroundColor: hex }}
                          />
                          <span>{hex}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setHexPalette((prev) => prev.filter((item) => item !== hex))
                            }
                            aria-label={`Xóa màu ${hex}`}
                            className="text-[#8A837A] hover:text-rose-600 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Reference Image Upload / Ctrl+V */}
                <div className="pt-3 border-t border-[#EFECE6] dark:border-[#262422] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                      <Paperclip className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>Ảnh tham chiếu phong cách / chủ thể (Ctrl+V hoặc chọn ảnh)</span>
                    </span>
                    <input
                      ref={refFileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          void handleAttachReferenceFile(file);
                        }
                        e.target.value = '';
                      }}
                    />
                  </div>

                  {referenceImage ? (
                    <div className="flex items-center gap-3 p-2 rounded-lg border border-amber-300/70 dark:border-amber-700/60 bg-amber-50/50 dark:bg-amber-950/25">
                      <img
                        src={referenceImage.dataUrl}
                        alt="Ảnh tham chiếu"
                        className="w-14 h-14 rounded-md object-cover border border-[#E6E2DA] dark:border-[#2D2B28] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                          {referenceImage.name}
                        </p>
                        <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                          Nano Banana 3 sẽ giữ đồng nhất phong cách & chủ thể từ ảnh này
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          setReferenceImage(null);
                        }}
                        className="p-1.5 rounded-lg text-[#6B655E] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
                        title="Gỡ ảnh tham chiếu"
                        aria-label="Gỡ ảnh tham chiếu"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => refFileInputRef.current?.click()}
                      className="w-full px-3 py-2.5 rounded-xl border border-dashed border-[#D8D3C8] dark:border-[#3A3732] bg-[#FAF9F6] dark:bg-[#141312] hover:border-amber-500/70 hover:bg-amber-50/40 dark:hover:bg-amber-950/20 text-xs text-[#6B655E] dark:text-[#9B958C] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Paperclip className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>Nhấn chọn ảnh hoặc dán Ctrl+V ảnh mẫu vào hộp thoại này</span>
                    </button>
                  )}

                  {refError && (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400">{refError}</p>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-[#8A837A] dark:text-[#78716C]">
                Mẹo: Nhấn Ctrl+Enter (hoặc ⌘+Enter) để vẽ ngay · Dán Ctrl+V ảnh bất kỳ để dùng làm ảnh tham chiếu.
              </p>
            </div>

            {/* Sticky Footer Actions */}
            <div className="px-5 py-3.5 border-t border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-wrap items-center justify-end gap-2 shrink-0">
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
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>
                  {outputFormat === 'svg'
                    ? 'Tạo sơ đồ SVG (Nano Banana 3) 📐'
                    : `Vẽ ảnh ${resolution} (Nano Banana 3) ✨`}
                </span>
              </button>
            </div>
          </form>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5">
              <IllustrationHistoryGallery
                records={historyRecords}
                loading={historyLoading}
                compact
                columns={2}
                userName={userName}
                companionName={companionName}
                onReusePrompt={handleReuseFromHistory}
                onCreateNew={() => {
                  playSoftTap();
                  setActiveTab('create');
                }}
              />
            </div>

            <div className="px-5 py-3.5 border-t border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                Lưu tự động tối đa 60 bộ ảnh gần nhất trên trình duyệt
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    setActiveTab('create');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-500/40 bg-amber-50/80 dark:bg-amber-950/30 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100/80 dark:hover:bg-amber-950/50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Tạo ảnh mới ✨</span>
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

export interface GeneratedImageVersion {
  id: string;
  imageUrl: string;
  caption: string;
  model: string;
  modelUsed?: string;
  prompt: string;
  userPrompt?: string;
  aspectRatio?: ImageAspectRatio;
  tone?: ImageTone;
  resolution?: ImageResolution;
  outputFormat?: ImageOutputFormat;
  transparentBg?: boolean;
  editMode?: ImageEditMode;
  hexPalette?: string[];
  svgContent?: string;
  layers?: ImageLayerInfo[];
  feedback?: string;
  createdAt?: string;
}

function renderEditModeIcon(mode: ImageEditMode, className = 'w-3 h-3 shrink-0'): React.ReactNode {
  if (mode === 'precision') return <Target className={className} />;
  if (mode === 'cutout') return <Scissors className={className} />;
  return <Layers className={className} />;
}

interface ImageLightboxModalProps {
  open: boolean;
  src: string;
  alt?: string;
  caption?: string;
  titleHint?: string;
  onClose: () => void;
  versions?: GeneratedImageVersion[];
  activeVersionIndex?: number;
  onSelectVersion?: (index: number) => void;
  onRevise?: (
    feedback: string,
    baseVersion: GeneratedImageVersion,
    options?: { editMode?: ImageEditMode }
  ) => Promise<void> | void;
  onUpdateSvgContent?: (versionId: string, nextSvg: string, nextDataUrl: string) => void;
  revising?: boolean;
  revisionError?: string | null;
  onClearRevisionError?: () => void;
  userName?: string;
  companionName?: string;
}

const MIN_ZOOM = 50;
const MAX_ZOOM = 250;
const ZOOM_STEP = 25;

function clampZoom(val: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(val)));
}

export function downloadImageAsset(
  imageUrl: string,
  titleHint?: string,
  svgContent?: string
): void {
  if ((!imageUrl && !svgContent) || typeof document === 'undefined') return;
  const slug =
    (titleHint || 'minh-hoa-nano-banana-3')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'minh-hoa-scholaros';

  const decodedSvg =
    svgContent?.trim() ||
    (imageUrl.startsWith('data:image/svg+xml')
      ? decodeSvgFromVersion({ imageUrl })
      : null);

  if (decodedSvg) {
    const blob = new Blob([decodedSvg], { type: 'image/svg+xml;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = `${slug}.svg`;
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    return;
  }

  const ext = imageUrl.startsWith('data:image/jpeg')
    ? 'jpg'
    : imageUrl.startsWith('data:image/webp')
      ? 'webp'
      : imageUrl.startsWith('data:image/gif')
        ? 'gif'
        : 'png';

  const link = document.createElement('a');
  link.href = imageUrl;
  link.download = `${slug}.${ext}`;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export const ImageLightboxModal: React.FC<ImageLightboxModalProps> = ({
  open,
  src,
  alt = 'Ảnh minh họa học tập',
  caption,
  titleHint,
  onClose,
  versions,
  activeVersionIndex = 0,
  onSelectVersion,
  onRevise,
  onUpdateSvgContent,
  revising = false,
  revisionError = null,
  onClearRevisionError,
  userName = 'Anh',
  companionName = 'Em',
}) => {
  const [zoom, setZoom] = useState<number>(100);
  const [imgError, setImgError] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackInput, setFeedbackInput] = useState('');
  const [selectedEditMode, setSelectedEditMode] = useState<ImageEditMode | undefined>(undefined);
  const [svgEditorOpen, setSvgEditorOpen] = useState(false);
  const [svgTextDrafts, setSvgTextDrafts] = useState<Record<number, string>>({});
  const [svgApplyNotice, setSvgApplyNotice] = useState(false);
  const [localSvgOverrides, setLocalSvgOverrides] = useState<
    Record<string, { svgContent: string; imageUrl: string }>
  >({});
  const feedbackInputRef = useRef<HTMLInputElement | null>(null);

  const safeVersions = versions && versions.length > 0 ? versions : null;
  const clampedIdx = safeVersions
    ? Math.max(0, Math.min(activeVersionIndex, safeVersions.length - 1))
    : 0;
  const activeVersion = safeVersions ? safeVersions[clampedIdx] : null;
  const activeKey = activeVersion?.id || '__single__';
  const svgOverride = localSvgOverrides[activeKey];

  const baseSvgContent = useMemo(
    () => decodeSvgFromVersion(activeVersion || { imageUrl: src }),
    [activeVersion, src]
  );
  const effectiveSvgContent = svgOverride?.svgContent ?? baseSvgContent;
  const effectiveSrc = svgOverride?.imageUrl || activeVersion?.imageUrl || src;
  const isSvg = isSvgAsset({
    outputFormat: activeVersion?.outputFormat,
    svgContent: effectiveSvgContent || undefined,
    imageUrl: effectiveSrc,
  });
  const showCheckerboard = Boolean(activeVersion?.transparentBg || isSvg);
  const editableSvgEntries = useMemo(
    () => (effectiveSvgContent ? extractEditableSvgTexts(effectiveSvgContent) : []),
    [effectiveSvgContent]
  );

  const effectiveCaption = activeVersion?.caption ?? caption;
  const effectiveAlt = alt || effectiveCaption || titleHint || 'Ảnh minh họa học tập';
  const effectiveDownloadHint =
    safeVersions && safeVersions.length > 1
      ? `${titleHint || alt || 'minh-hoa'}-ban-${clampedIdx + 1}`
      : titleHint || alt;

  const anhLower = (userName || 'Anh').trim().toLowerCase() || 'anh';
  const em = (companionName || 'Em').trim() || 'Em';

  useEffect(() => {
    if (open) {
      setZoom(100);
      setImgError(false);
    } else {
      setFeedbackOpen(false);
      setFeedbackInput('');
      setSelectedEditMode(undefined);
      setSvgEditorOpen(false);
      setSvgApplyNotice(false);
    }
  }, [open, effectiveSrc]);

  useEffect(() => {
    if (!svgEditorOpen) return;
    const nextDrafts: Record<number, string> = {};
    editableSvgEntries.forEach((entry) => {
      nextDrafts[entry.index] = entry.text;
    });
    setSvgTextDrafts(nextDrafts);
  }, [svgEditorOpen, editableSvgEntries]);

  useEffect(() => {
    if (feedbackOpen) {
      requestAnimationFrame(() => feedbackInputRef.current?.focus());
    }
  }, [feedbackOpen]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        e.stopPropagation();
        e.preventDefault();
        onClose();
        return;
      }

      if (isTyping) return;

      if (e.key === '+' || e.key === '=') {
        setZoom((z) => clampZoom(z + ZOOM_STEP));
      } else if (e.key === '-') {
        setZoom((z) => clampZoom(z - ZOOM_STEP));
      } else if (e.key === '0') {
        setZoom(100);
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open, onClose]);

  if (!open || !effectiveSrc || typeof document === 'undefined') return null;

  const displayCaption = (
    effectiveCaption || (effectiveAlt && effectiveAlt !== 'Ảnh minh họa học tập' ? effectiveAlt : '')
  ).trim();

  const selectedEditModeOption = selectedEditMode
    ? IMAGE_EDIT_MODE_OPTIONS.find((opt) => opt.id === selectedEditMode)
    : undefined;
  const effectiveFeedbackToSend =
    feedbackInput.trim() || selectedEditModeOption?.defaultFeedback || '';

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target && target.closest('[data-lightbox-no-zoom="true"]')) {
      return;
    }
    e.preventDefault();
    const delta = e.deltaY < 0 ? 15 : -15;
    setZoom((z) => clampZoom(z + delta));
  };

  const handleSubmitLightboxRevision = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!effectiveFeedbackToSend || !onRevise || !activeVersion || revising) return;
    playSoftTap();
    onClearRevisionError?.();
    await onRevise(effectiveFeedbackToSend, activeVersion, {
      editMode: selectedEditMode,
    });
    setFeedbackInput('');
    setSelectedEditMode(undefined);
  };

  const handleApplySvgTextEdits = () => {
    if (!effectiveSvgContent) return;
    const updatedSvg = applyEditedSvgTexts(effectiveSvgContent, svgTextDrafts);
    if (!updatedSvg) return;
    playSoftTap();
    const nextDataUrl = encodeSvgToDataUrl(updatedSvg);
    setLocalSvgOverrides((prev) => ({
      ...prev,
      [activeKey]: { svgContent: updatedSvg, imageUrl: nextDataUrl },
    }));
    if (activeVersion) {
      onUpdateSvgContent?.(activeVersion.id, updatedSvg, nextDataUrl);
    }
    setSvgApplyNotice(true);
    window.setTimeout(() => setSvgApplyNotice(false), 1800);
  };

  const handleResetSvgTextEdits = () => {
    if (!baseSvgContent) return;
    playSoftTap();
    setLocalSvgOverrides((prev) => {
      const next = { ...prev };
      delete next[activeKey];
      return next;
    });
    if (activeVersion) {
      onUpdateSvgContent?.(activeVersion.id, baseSvgContent, encodeSvgToDataUrl(baseSvgContent));
    }
    const baseEntries = extractEditableSvgTexts(baseSvgContent);
    const resetDrafts: Record<number, string> = {};
    baseEntries.forEach((entry) => {
      resetDrafts[entry.index] = entry.text;
    });
    setSvgTextDrafts(resetDrafts);
  };

  return createPortal(
    <div
      data-image-lightbox-modal="true"
      className="fixed inset-0 z-[110] flex flex-col bg-black/88 backdrop-blur-sm select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Xem ảnh phóng to"
      onWheel={handleWheel}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          playSoftTap();
          onClose();
        }
      }}
    >
      {/* Top Control Bar */}
      <div
        data-lightbox-no-zoom="true"
        className="px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 bg-black/60 backdrop-blur-md shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0 text-white/90 text-xs font-medium">
            <ZoomIn className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="truncate max-w-[180px] sm:max-w-xs">
              {titleHint || effectiveAlt || 'Xem ảnh chi tiết'}
            </span>
          </div>

          <div className="hidden md:inline-flex items-center gap-1.5 text-[10px] font-mono">
            <span className="px-1.5 py-0.5 rounded bg-white/10 text-amber-200 border border-white/15">
              {formatImageModelBadge(activeVersion?.model, activeVersion?.modelUsed)}
            </span>
            {isSvg ? (
              <span className="px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-200 border border-teal-400/35">
                SVG Vector
              </span>
            ) : (
              <>
                {activeVersion?.resolution && (
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-white/85 border border-white/15">
                    {activeVersion.resolution}
                  </span>
                )}
                {activeVersion?.transparentBg && (
                  <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-200 border border-sky-400/35">
                    PNG RGBA
                  </span>
                )}
              </>
            )}
          </div>

          {safeVersions && safeVersions.length > 1 && onSelectVersion && (
            <div className="inline-flex items-center gap-1 pl-2 border-l border-white/15">
              {safeVersions.map((ver, idx) => {
                const isSelected = idx === clampedIdx;
                return (
                  <button
                    key={ver.id}
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      onSelectVersion(idx);
                    }}
                    title={ver.feedback ? `Góp ý: ${ver.feedback}` : `Phiên bản ${idx + 1}`}
                    className={`px-2 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'bg-amber-400 text-[#141312] font-semibold'
                        : 'bg-white/10 text-white/80 hover:bg-white/20 hover:text-white'
                    }`}
                  >
                    Bản {idx + 1}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {isSvg && editableSvgEntries.length > 0 && (
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                setSvgEditorOpen((v) => !v);
                if (!svgEditorOpen) setFeedbackOpen(false);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                svgEditorOpen
                  ? 'border-teal-400 bg-teal-400 text-[#141312] font-semibold'
                  : 'border-teal-400/45 bg-teal-500/20 hover:bg-teal-500/30 text-teal-100'
              }`}
              title="Sửa trực tiếp các nhãn chữ trong SVG mà không cần gọi AI lại"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Sửa chữ trên SVG</span>
            </button>
          )}

          {onRevise && activeVersion && (
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                setFeedbackOpen((v) => !v);
                if (!feedbackOpen) setSvgEditorOpen(false);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                feedbackOpen
                  ? 'border-amber-400 bg-amber-400 text-[#141312] font-semibold'
                  : 'border-amber-400/45 bg-amber-500/20 hover:bg-amber-500/30 text-amber-100'
              }`}
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>Chưa ưng · Góp ý sửa ảnh ✨</span>
            </button>
          )}

          {/* Zoom Out / Percentage / Zoom In */}
          <div className="inline-flex items-center rounded-xl border border-white/15 bg-white/10 overflow-hidden">
            <button
              type="button"
              disabled={zoom <= MIN_ZOOM}
              onClick={() => {
                playSoftTap();
                setZoom((z) => clampZoom(z - ZOOM_STEP));
              }}
              className="px-2.5 py-1.5 text-white hover:bg-white/15 disabled:opacity-35 transition-colors cursor-pointer"
              title="Thu nhỏ (−)"
              aria-label="Thu nhỏ"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-2.5 py-1.5 text-xs font-mono tabular-nums text-white min-w-[3.5rem] text-center border-x border-white/15">
              {zoom}%
            </span>
            <button
              type="button"
              disabled={zoom >= MAX_ZOOM}
              onClick={() => {
                playSoftTap();
                setZoom((z) => clampZoom(z + ZOOM_STEP));
              }}
              className="px-2.5 py-1.5 text-white hover:bg-white/15 disabled:opacity-35 transition-colors cursor-pointer"
              title="Phóng to (+)"
              aria-label="Phóng to"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setZoom(100);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-white/15 bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Đặt lại kích thước 100%"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">100%</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSoftTap();
              downloadImageAsset(
                effectiveSrc,
                effectiveDownloadHint,
                effectiveSvgContent || undefined
              );
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-400/40 bg-amber-500/20 hover:bg-amber-500/30 text-xs font-medium text-amber-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={isSvg ? 'Tải sơ đồ vector SVG về máy' : 'Tải ảnh PNG về máy'}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isSvg ? 'Tải sơ đồ SVG ⬇️' : 'Tải ảnh PNG ⬇️'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSoftTap();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/20 bg-white/15 hover:bg-white/25 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Đóng (Esc)"
          >
            <X className="w-3.5 h-3.5" />
            <span>Đóng (Esc)</span>
          </button>
        </div>
      </div>

      {/* Main Zoomable Image Viewport */}
      <div
        className="relative flex-1 min-h-0 overflow-auto flex items-center justify-center p-4 sm:p-8"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            playSoftTap();
            onClose();
          }
        }}
      >
        {imgError ? (
          <div className="px-6 py-8 rounded-2xl border border-white/15 bg-white/5 text-center space-y-2 max-w-md">
            <ImageIcon className="w-8 h-8 mx-auto text-white/60" />
            <p className="text-sm text-white/85">Không thể hiển thị ảnh này ở chế độ phóng to.</p>
          </div>
        ) : (
          <img
            src={effectiveSrc}
            alt={effectiveAlt}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            onDoubleClick={() => setZoom((z) => (z === 100 ? 175 : 100))}
            style={{
              transform: `scale(${zoom / 100})`,
              transformOrigin: 'center center',
            }}
            className={`max-w-full max-h-[72vh] rounded-xl object-contain shadow-2xl transition-transform duration-150 ease-out cursor-grab active:cursor-grabbing ${
              showCheckerboard
                ? `${TRANSPARENT_CHECKERBOARD_CLS} border border-white/20 p-2`
                : 'bg-[#141312]/40'
            }`}
          />
        )}

        {revising && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2.5 rounded-xl border border-amber-400/40 bg-black/80 backdrop-blur-md text-xs text-amber-200 inline-flex items-center gap-2 shadow-xl">
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            <span>
              {em} đang vẽ Bản {(safeVersions?.length || 1) + 1} bằng Nano Banana 3 theo góp ý của{' '}
              {anhLower}...
            </span>
          </div>
        )}
      </div>

      {/* Direct SVG Text Editor Drawer (No AI call needed!) */}
      {svgEditorOpen && isSvg && effectiveSvgContent && editableSvgEntries.length > 0 && (
        <div
          data-lightbox-no-zoom="true"
          className="px-4 sm:px-6 py-3.5 border-t border-teal-400/25 bg-[#121918]/95 backdrop-blur-md select-text shrink-0 max-h-[34vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="max-w-4xl mx-auto space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-teal-200 inline-flex items-center gap-1.5">
                <Pencil className="w-3.5 h-3.5" />
                <span>
                  Sửa chữ trực tiếp trên SVG ({editableSvgEntries.length} nhãn chữ — cập nhật tức thì,
                  không tốn lượt AI)
                </span>
              </span>
              <div className="flex items-center gap-2">
                {svgApplyNotice && (
                  <span className="text-[11px] font-medium text-emerald-300 inline-flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    Đã cập nhật SVG!
                  </span>
                )}
                {svgOverride && (
                  <button
                    type="button"
                    onClick={handleResetSvgTextEdits}
                    className="text-[11px] text-white/70 hover:text-white underline cursor-pointer"
                  >
                    Khôi phục chữ gốc
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleApplySvgTextEdits}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-teal-400 text-[#141312] text-xs font-semibold hover:bg-teal-300 transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Áp dụng lên SVG</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSvgEditorOpen(false)}
                  className="text-[11px] text-white/60 hover:text-white cursor-pointer"
                >
                  Thu gọn
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {editableSvgEntries.map((entry, listIdx) => (
                <label
                  key={entry.index}
                  className="flex flex-col gap-1 text-[10px] text-white/65"
                >
                  <span>Nhãn #{listIdx + 1}</span>
                  <input
                    type="text"
                    value={svgTextDrafts[entry.index] ?? entry.text}
                    onChange={(e) =>
                      setSvgTextDrafts((prev) => ({
                        ...prev,
                        [entry.index]: e.target.value,
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleApplySvgTextEdits();
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-white/20 bg-white/10 text-xs text-white focus:outline-none focus:border-teal-400"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* In-Lightbox Direct Revision Feedback Drawer */}
      {feedbackOpen && onRevise && activeVersion && (
        <div
          data-lightbox-no-zoom="true"
          className="px-4 sm:px-6 py-3.5 border-t border-white/15 bg-[#181715]/95 backdrop-blur-md select-text shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="max-w-3xl mx-auto space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-amber-200 inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  Góp ý sửa Bản {clampedIdx + 1} bằng Nano Banana 3 (giữ lại bản cũ để so sánh)
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  setFeedbackOpen(false);
                }}
                className="text-[11px] text-white/60 hover:text-white cursor-pointer"
              >
                Thu gọn
              </button>
            </div>

            {/* 3 Quick Nano Banana 3 Edit Mode Buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              {IMAGE_EDIT_MODE_OPTIONS.map((modeOpt) => {
                const active = selectedEditMode === modeOpt.id;
                return (
                  <button
                    key={modeOpt.id}
                    type="button"
                    disabled={revising}
                    title={modeOpt.shortHint}
                    onClick={() => {
                      playSoftTap();
                      setSelectedEditMode((prev) =>
                        prev === modeOpt.id ? undefined : modeOpt.id
                      );
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-45 ${
                      active
                        ? 'border-amber-400 bg-amber-400 text-[#141312]'
                        : 'border-amber-400/35 bg-amber-500/10 text-amber-100 hover:bg-amber-500/20'
                    }`}
                  >
                    {renderEditModeIcon(modeOpt.id)}
                    <span>{modeOpt.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_IMAGE_FEEDBACK_CHIPS.map((chip) => {
                const selected = hasFeedbackChip(feedbackInput, chip);
                return (
                  <button
                    key={chip}
                    type="button"
                    disabled={revising}
                    onClick={() => {
                      playSoftTap();
                      setFeedbackInput((prev) => toggleFeedbackChipText(prev, chip));
                      requestAnimationFrame(() => feedbackInputRef.current?.focus());
                    }}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-45 ${
                      selected
                        ? 'border-amber-400 bg-amber-400/20 text-amber-100'
                        : 'border-white/15 bg-white/5 text-white/80 hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmitLightboxRevision} className="flex flex-col sm:flex-row gap-2">
              <input
                ref={feedbackInputRef}
                type="text"
                value={feedbackInput}
                disabled={revising}
                onChange={(e) => setFeedbackInput(e.target.value)}
                onKeyDown={(e) => {
                  if (!e.ctrlKey && !e.metaKey && !e.altKey) {
                    playTypingKeySound(e.key);
                  }
                }}
                placeholder={
                  selectedEditModeOption?.shortHint ||
                  'Gõ điểm chưa ưng (VD: đổi mũi tên sang màu cam, bỏ bớt chữ rườm rà)...'
                }
                className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-white/20 bg-white/10 text-xs text-white placeholder:text-white/45 focus:outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                disabled={!effectiveFeedbackToSend || revising}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 text-[#141312] text-xs font-semibold hover:bg-amber-300 transition-colors disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {revising ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{revising ? 'Đang vẽ lại...' : 'Vẽ lại theo góp ý ✨'}</span>
              </button>
            </form>

            {revisionError && (
              <div className="px-3 py-2 rounded-lg border border-rose-400/40 bg-rose-950/50 text-xs text-rose-200 flex items-center justify-between gap-2">
                <span>{revisionError}</span>
                {onClearRevisionError && (
                  <button
                    type="button"
                    onClick={onClearRevisionError}
                    className="p-0.5 text-rose-200/80 hover:text-white cursor-pointer"
                    aria-label="Đóng thông báo lỗi"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom Caption & Layers Bar */}
      {(displayCaption || (activeVersion?.layers && activeVersion.layers.length > 0)) && (
        <div
          data-lightbox-no-zoom="true"
          className="px-4 sm:px-6 py-3 border-t border-white/10 bg-black/60 backdrop-blur-md text-center shrink-0 space-y-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          {displayCaption && (
            <p className="max-w-3xl mx-auto text-xs sm:text-[13px] leading-relaxed text-white/85">
              {displayCaption}
            </p>
          )}
          {activeVersion?.layers && activeVersion.layers.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-4xl mx-auto">
              {activeVersion.layers.map((layer, idx) => (
                <span
                  key={`${layer.name}-${idx}`}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-white/15 bg-white/10 text-[11px] text-white/85"
                >
                  <strong className="text-amber-300">{layer.name}:</strong>
                  <span className="truncate max-w-[220px]">{layer.description}</span>
                </span>
              ))}
            </div>
          )}
          {activeVersion?.feedback && (
            <p className="text-[11px] text-amber-300/85">
              Bản {clampedIdx + 1} · Đã chỉnh theo góp ý: “{activeVersion.feedback}”
            </p>
          )}
          <p className="text-[11px] text-white/50">
            Cuộn chuột để phóng to/thu nhỏ · Nhấn đúp để đổi mức thu phóng · Bấm Esc hoặc nền tối để đóng
          </p>
        </div>
      )}
    </div>,
    document.body
  );
};

export interface InteractiveGeneratedImageProps {
  title: string;
  versions: GeneratedImageVersion[];
  activeVersionIndex: number;
  onSelectVersion: (index: number) => void;
  onRevise: (
    feedback: string,
    baseVersion: GeneratedImageVersion,
    options?: { editMode?: ImageEditMode }
  ) => Promise<void> | void;
  onUpdateSvgContent?: (versionId: string, nextSvg: string, nextDataUrl: string) => void;
  revising?: boolean;
  revisionError?: string | null;
  onClearRevisionError?: () => void;
  onEditPrompt?: () => void;
  onSaveToNote?: (activeVersion: GeneratedImageVersion) => void;
  saved?: boolean;
  savedLabel?: string;
  onClose?: () => void;
  accent?: 'amber' | 'teal';
  layout?: 'vertical' | 'compact-horizontal';
  renderMarkdownCaption?: (caption: string) => React.ReactNode;
  userName?: string;
  companionName?: string;
  titleHint?: string;
  maxImageHeightClass?: string;
}

export const InteractiveGeneratedImage: React.FC<InteractiveGeneratedImageProps> = ({
  title,
  versions,
  activeVersionIndex,
  onSelectVersion,
  onRevise,
  onUpdateSvgContent,
  revising = false,
  revisionError = null,
  onClearRevisionError,
  onEditPrompt,
  onSaveToNote,
  saved = false,
  savedLabel = 'Đã lưu vào Sổ tay ✓',
  onClose,
  accent = 'amber',
  layout = 'vertical',
  renderMarkdownCaption,
  userName = 'Anh',
  companionName = 'Em',
  titleHint,
  maxImageHeightClass = 'max-h-[420px]',
}) => {
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [selectedEditMode, setSelectedEditMode] = useState<ImageEditMode | undefined>(undefined);
  const [svgEditorOpen, setSvgEditorOpen] = useState(false);
  const [svgTextDrafts, setSvgTextDrafts] = useState<Record<number, string>>({});
  const [svgApplyNotice, setSvgApplyNotice] = useState(false);
  const [localSvgOverrides, setLocalSvgOverrides] = useState<
    Record<string, { svgContent: string; imageUrl: string }>
  >({});
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [brokenVersionIds, setBrokenVersionIds] = useState<Record<string, boolean>>({});
  const feedbackInputRef = useRef<HTMLInputElement | null>(null);

  const anhLower = (userName || 'Anh').trim().toLowerCase() || 'anh';
  const em = (companionName || 'Em').trim() || 'Em';

  useEffect(() => {
    if (feedbackOpen) {
      requestAnimationFrame(() => feedbackInputRef.current?.focus());
    }
  }, [feedbackOpen]);

  const safeIdx = versions && versions.length > 0
    ? Math.max(0, Math.min(activeVersionIndex, versions.length - 1))
    : 0;
  const rawActiveVersion = versions && versions.length > 0 ? versions[safeIdx] : null;
  const activeSvgOverride = rawActiveVersion ? localSvgOverrides[rawActiveVersion.id] : undefined;
  const baseSvgContent = useMemo(
    () => decodeSvgFromVersion(rawActiveVersion),
    [rawActiveVersion]
  );
  const effectiveSvgContent = activeSvgOverride?.svgContent ?? baseSvgContent;
  const editableSvgEntries = useMemo(
    () => (effectiveSvgContent ? extractEditableSvgTexts(effectiveSvgContent) : []),
    [effectiveSvgContent]
  );

  useEffect(() => {
    if (!svgEditorOpen) return;
    const nextDrafts: Record<number, string> = {};
    editableSvgEntries.forEach((entry) => {
      nextDrafts[entry.index] = entry.text;
    });
    setSvgTextDrafts(nextDrafts);
  }, [svgEditorOpen, editableSvgEntries]);

  if (!rawActiveVersion) return null;

  const activeVersion: GeneratedImageVersion = activeSvgOverride
    ? {
        ...rawActiveVersion,
        svgContent: activeSvgOverride.svgContent,
        imageUrl: activeSvgOverride.imageUrl,
      }
    : rawActiveVersion;

  const effectiveVersions = versions.map((ver) => {
    const ov = localSvgOverrides[ver.id];
    return ov ? { ...ver, svgContent: ov.svgContent, imageUrl: ov.imageUrl } : ver;
  });

  const isSvg = isSvgAsset(activeVersion);
  const showCheckerboard = Boolean(activeVersion.transparentBg || isSvg);
  const isBroken = Boolean(brokenVersionIds[activeVersion.id]);

  const isTeal = accent === 'teal';
  const cardBorderCls = isTeal
    ? 'border-teal-200/80 dark:border-teal-800/60'
    : 'border-amber-200/80 dark:border-amber-800/50';
  const headerBgCls = isTeal
    ? 'bg-teal-50/55 dark:bg-teal-950/25'
    : 'bg-amber-50/50 dark:bg-amber-950/20';
  const iconCls = isTeal
    ? 'text-teal-600 dark:text-teal-400'
    : 'text-amber-600 dark:text-amber-400';
  const activeVersionTabCls = isTeal
    ? 'bg-teal-700 text-white dark:bg-teal-400 dark:text-[#141312] border-teal-700 dark:border-teal-400'
    : 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] border-[#1C1917] dark:border-[#F2EFE9]';
  const feedbackBtnActiveCls = isTeal
    ? 'border-teal-600 bg-teal-50 text-teal-900 dark:border-teal-400 dark:bg-teal-950/50 dark:text-teal-200'
    : 'border-amber-600 bg-amber-50 text-amber-950 dark:border-amber-400 dark:bg-amber-950/50 dark:text-amber-200';
  const downloadHint =
    versions.length > 1
      ? `${titleHint || title}-ban-${safeIdx + 1}`
      : titleHint || title;

  const selectedEditModeOption = selectedEditMode
    ? IMAGE_EDIT_MODE_OPTIONS.find((opt) => opt.id === selectedEditMode)
    : undefined;
  const effectiveFeedbackToSend =
    feedbackText.trim() || selectedEditModeOption?.defaultFeedback || '';

  const handleSubmitRevision = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!effectiveFeedbackToSend || revising) return;
    playSoftTap();
    onClearRevisionError?.();
    await onRevise(effectiveFeedbackToSend, activeVersion, {
      editMode: selectedEditMode,
    });
    setFeedbackText('');
    setSelectedEditMode(undefined);
  };

  const handleUpdateSvg = (versionId: string, nextSvg: string, nextDataUrl: string) => {
    setLocalSvgOverrides((prev) => ({
      ...prev,
      [versionId]: { svgContent: nextSvg, imageUrl: nextDataUrl },
    }));
    onUpdateSvgContent?.(versionId, nextSvg, nextDataUrl);
  };

  const handleApplyInlineSvgTexts = () => {
    if (!effectiveSvgContent) return;
    const updatedSvg = applyEditedSvgTexts(effectiveSvgContent, svgTextDrafts);
    if (!updatedSvg) return;
    playSoftTap();
    const nextDataUrl = encodeSvgToDataUrl(updatedSvg);
    handleUpdateSvg(activeVersion.id, updatedSvg, nextDataUrl);
    setSvgApplyNotice(true);
    window.setTimeout(() => setSvgApplyNotice(false), 1800);
  };

  const handleResetInlineSvgTexts = () => {
    if (!baseSvgContent) return;
    playSoftTap();
    setLocalSvgOverrides((prev) => {
      const next = { ...prev };
      delete next[activeVersion.id];
      return next;
    });
    onUpdateSvgContent?.(activeVersion.id, baseSvgContent, encodeSvgToDataUrl(baseSvgContent));
    const resetEntries = extractEditableSvgTexts(baseSvgContent);
    const resetDrafts: Record<number, string> = {};
    resetEntries.forEach((entry) => {
      resetDrafts[entry.index] = entry.text;
    });
    setSvgTextDrafts(resetDrafts);
  };

  const hasMetaInStrip = Boolean(
    versions.length > 1 ||
      activeVersion.aspectRatio ||
      activeVersion.tone ||
      activeVersion.resolution ||
      activeVersion.transparentBg ||
      isSvg ||
      (activeVersion.hexPalette && activeVersion.hexPalette.length > 0)
  );

  const versionStrip = (
    <div className="px-3.5 py-2 border-b border-[#EFECE6] dark:border-[#262422] bg-[#FAF9F6] dark:bg-[#161513] flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C] mr-0.5">
          <Layers className="w-3 h-3" />
          <span>Phiên bản:</span>
        </span>
        {effectiveVersions.map((ver, idx) => {
          const isCurrent = idx === safeIdx;
          return (
            <button
              key={ver.id}
              type="button"
              onClick={() => {
                playSoftTap();
                onSelectVersion(idx);
              }}
              title={ver.feedback ? `Góp ý: ${ver.feedback}` : `Phiên bản ${idx + 1}`}
              className={`px-2 py-0.5 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                isCurrent
                  ? activeVersionTabCls
                  : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#B5AFA6] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
              }`}
            >
              Bản {idx + 1}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-[#6B655E] dark:text-[#9B958C]">
        {isSvg ? (
          <span className="px-1.5 py-0.5 rounded bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200 border border-teal-300/60 dark:border-teal-700/60">
            📐 SVG Vector
          </span>
        ) : (
          <>
            {activeVersion.resolution && (
              <span className="px-1.5 py-0.5 rounded bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E6E2DA] dark:border-[#2D2B28] font-semibold">
                {activeVersion.resolution}
              </span>
            )}
            {activeVersion.transparentBg && (
              <span className="px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 border border-sky-300/60 dark:border-sky-700/60">
                🏁 PNG RGBA
              </span>
            )}
          </>
        )}
        {activeVersion.aspectRatio && <span>{activeVersion.aspectRatio}</span>}
        {activeVersion.tone && !activeVersion.transparentBg && (
          <span>· {activeVersion.tone === 'dark' ? 'Nền tối 🌙' : 'Giấy sáng ☀️'}</span>
        )}
        {activeVersion.hexPalette && activeVersion.hexPalette.length > 0 && (
          <span className="inline-flex items-center gap-0.5 pl-1" title={activeVersion.hexPalette.join(', ')}>
            {activeVersion.hexPalette.slice(0, 4).map((hex) => (
              <span
                key={hex}
                className="w-2.5 h-2.5 rounded-full border border-black/20 dark:border-white/25 inline-block"
                style={{ backgroundColor: hex }}
              />
            ))}
          </span>
        )}
      </div>
    </div>
  );

  const imageBlock = (
    <div
      className={
        layout === 'compact-horizontal'
          ? 'relative group w-full sm:w-64 shrink-0'
          : 'relative group w-full'
      }
    >
      {isBroken ? (
        <div className="aspect-video w-full flex flex-col items-center justify-center gap-2 p-6 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-gradient-to-br from-stone-50 to-stone-100 dark:from-stone-900 dark:to-stone-950 text-center">
          <ImageIcon className={`w-7 h-7 ${iconCls}`} />
          <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            Không hiển thị được Bản {safeIdx + 1} của ảnh này.
          </p>
        </div>
      ) : (
        <>
          <img
            src={activeVersion.imageUrl}
            alt={activeVersion.caption || title}
            title="Nhấn để phóng to"
            referrerPolicy="no-referrer"
            onClick={() => {
              playSoftTap();
              setLightboxOpen(true);
            }}
            onError={() =>
              setBrokenVersionIds((prev) => ({
                ...prev,
                [activeVersion.id]: true,
              }))
            }
            className={`w-full rounded-lg object-contain border border-[#E6E2DA] dark:border-[#2D2B28] cursor-zoom-in transition-transform duration-200 group-hover:scale-[1.005] ${
              showCheckerboard
                ? `${TRANSPARENT_CHECKERBOARD_CLS} p-1.5`
                : 'bg-[#FFFFFF] dark:bg-[#141312]'
            } ${layout === 'compact-horizontal' ? 'max-h-44' : maxImageHeightClass}`}
          />
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setLightboxOpen(true);
            }}
            className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/70 hover:bg-black/85 text-white text-[11px] font-medium backdrop-blur-sm opacity-90 group-hover:opacity-100 transition-opacity cursor-pointer"
            title="Nhấn để phóng to"
          >
            <ZoomIn className="w-3 h-3" />
            <span>Phóng to</span>
          </button>
        </>
      )}

      {revising && (
        <div className="absolute inset-0 rounded-lg bg-black/50 backdrop-blur-[1.5px] flex flex-col items-center justify-center gap-2 p-4 text-center">
          <Loader2 className="w-5 h-5 animate-spin text-amber-300" />
          <span className="text-xs font-medium text-white">
            {em} đang vẽ Bản {versions.length + 1} bằng Nano Banana 3...
          </span>
        </div>
      )}
    </div>
  );

  const layersStrip = activeVersion.layers && activeVersion.layers.length > 0 && (
    <div className="p-2.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#161513] space-y-1.5">
      <div className="text-[11px] font-semibold text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5">
        <Layers className={`w-3.5 h-3.5 ${iconCls}`} />
        <span>Cấu trúc tách lớp (Nền · Chủ thể · Chữ)</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
        {activeVersion.layers.map((layer, idx) => (
          <div
            key={`${layer.name}-${idx}`}
            className="px-2.5 py-1.5 rounded-md border border-[#EFECE6] dark:border-[#262422] bg-[#FFFFFF] dark:bg-[#1C1B19]"
          >
            <div className="text-[10.5px] font-semibold text-amber-800 dark:text-amber-300">
              {layer.name}
            </div>
            <p className="text-[11px] text-[#57534E] dark:text-[#B5AFA6] leading-snug">
              {layer.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );

  const actionButtons = (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => {
          playSoftTap();
          setFeedbackOpen((v) => !v);
          if (!feedbackOpen) setSvgEditorOpen(false);
        }}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
          feedbackOpen
            ? feedbackBtnActiveCls
            : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
        }`}
      >
        <MessageSquarePlus className={`w-3.5 h-3.5 ${iconCls}`} />
        <span>Chưa ưng · Góp ý sửa ảnh ✨</span>
      </button>

      {isSvg && editableSvgEntries.length > 0 && (
        <button
          type="button"
          onClick={() => {
            playSoftTap();
            setSvgEditorOpen((v) => !v);
            if (!svgEditorOpen) setFeedbackOpen(false);
          }}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            svgEditorOpen
              ? 'border-teal-600 bg-teal-50 text-teal-900 dark:border-teal-400 dark:bg-teal-950/50 dark:text-teal-200'
              : 'border-teal-400/50 dark:border-teal-700/60 bg-teal-50/70 dark:bg-teal-950/25 text-teal-900 dark:text-teal-200 hover:bg-teal-100/80 dark:hover:bg-teal-950/45'
          }`}
          title="Sửa trực tiếp các nhãn chữ trên SVG mà không cần gọi AI lại"
        >
          <Pencil className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
          <span>Sửa chữ SVG ✏️</span>
        </button>
      )}

      {onSaveToNote && (
        <button
          type="button"
          onClick={() => {
            playSoftTap();
            onSaveToNote(activeVersion);
          }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] whitespace-nowrap cursor-pointer"
        >
          {saved ? (
            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <FilePlus2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
          )}
          <span>{saved ? savedLabel : 'Lưu vào Sổ tay 📝'}</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => {
          playSoftTap();
          downloadImageAsset(
            activeVersion.imageUrl,
            downloadHint,
            effectiveSvgContent || undefined
          );
        }}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] whitespace-nowrap cursor-pointer"
      >
        <Download className={`w-3.5 h-3.5 ${iconCls}`} />
        <span>{isSvg ? 'Tải sơ đồ SVG ⬇️' : 'Tải ảnh PNG ⬇️'}</span>
      </button>
    </div>
  );

  const svgEditorDrawer = svgEditorOpen && isSvg && effectiveSvgContent && editableSvgEntries.length > 0 && (
    <div className="px-3.5 py-3 border-t border-teal-200/80 dark:border-teal-800/60 bg-teal-50/40 dark:bg-teal-950/20 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-teal-950 dark:text-teal-200 inline-flex items-center gap-1.5">
          <Pencil className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
          <span>Sửa chữ trực tiếp trên sơ đồ SVG ({editableSvgEntries.length} nhãn)</span>
        </span>
        <div className="flex items-center gap-2">
          {svgApplyNotice && (
            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1">
              <Check className="w-3 h-3" />
              Đã cập nhật!
            </span>
          )}
          {activeSvgOverride && (
            <button
              type="button"
              onClick={handleResetInlineSvgTexts}
              className="text-[11px] text-[#6B655E] dark:text-[#9B958C] hover:underline cursor-pointer"
            >
              Khôi phục gốc
            </button>
          )}
          <button
            type="button"
            onClick={handleApplyInlineSvgTexts}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-400 dark:text-[#141312] text-white text-[11px] font-semibold transition-colors cursor-pointer"
          >
            <Check className="w-3 h-3" />
            <span>Áp dụng</span>
          </button>
          <button
            type="button"
            onClick={() => setSvgEditorOpen(false)}
            className="text-[11px] text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
          >
            Ẩn
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
        {editableSvgEntries.map((entry, idx) => (
          <label
            key={entry.index}
            className="flex flex-col gap-0.5 text-[10px] text-[#6B655E] dark:text-[#9B958C]"
          >
            <span>Nhãn #{idx + 1}</span>
            <input
              type="text"
              value={svgTextDrafts[entry.index] ?? entry.text}
              onChange={(e) =>
                setSvgTextDrafts((prev) => ({
                  ...prev,
                  [entry.index]: e.target.value,
                }))
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleApplyInlineSvgTexts();
                }
              }}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
            />
          </label>
        ))}
      </div>
    </div>
  );

  const feedbackDrawer = (feedbackOpen || revising || Boolean(revisionError)) && (
    <div className="px-3.5 py-3 border-t border-[#EFECE6] dark:border-[#262422] bg-[#FAF9F6] dark:bg-[#161513] space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5">
          <Sparkles className={`w-3.5 h-3.5 ${iconCls}`} />
          <span>Góp ý sửa Bản {safeIdx + 1} bằng Nano Banana 3 (giữ nguyên các bản cũ)</span>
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

      {/* 3 Quick Nano Banana 3 Precision / Cutout / Decompose Buttons */}
      <div className="flex flex-wrap items-center gap-1.5">
        {IMAGE_EDIT_MODE_OPTIONS.map((modeOpt) => {
          const active = selectedEditMode === modeOpt.id;
          return (
            <button
              key={modeOpt.id}
              type="button"
              disabled={revising}
              title={modeOpt.shortHint}
              onClick={() => {
                playSoftTap();
                setSelectedEditMode((prev) => (prev === modeOpt.id ? undefined : modeOpt.id));
                requestAnimationFrame(() => feedbackInputRef.current?.focus());
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-45 ${
                active
                  ? feedbackBtnActiveCls
                  : 'border-amber-400/45 dark:border-amber-700/55 bg-amber-50/60 dark:bg-amber-950/20 text-amber-950 dark:text-amber-200 hover:bg-amber-100/80 dark:hover:bg-amber-950/40'
              }`}
            >
              {renderEditModeIcon(modeOpt.id)}
              <span>{modeOpt.label}</span>
            </button>
          );
        })}
      </div>

      {/* 5 Quick 1-Tap Feedback Chips */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_IMAGE_FEEDBACK_CHIPS.map((chip) => {
          const selected = hasFeedbackChip(feedbackText, chip);
          return (
            <button
              key={chip}
              type="button"
              disabled={revising}
              onClick={() => {
                playSoftTap();
                setFeedbackText((prev) => toggleFeedbackChipText(prev, chip));
                requestAnimationFrame(() => feedbackInputRef.current?.focus());
              }}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-45 ${
                selected
                  ? feedbackBtnActiveCls
                  : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#B5AFA6] hover:border-[#C8C2B6] dark:hover:border-[#4A4640] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
              }`}
            >
              {chip}
            </button>
          );
        })}
      </div>

      {/* Freeform Feedback Input + Submit */}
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
          placeholder={
            selectedEditModeOption?.shortHint ||
            'Nhập điểm chưa ưng (VD: đổi mũi tên sang màu cam, bỏ bớt chữ rườm rà)...'
          }
          className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9B958C] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
        />
        <button
          type="submit"
          disabled={!effectiveFeedbackToSend || revising}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {revising ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Sparkles className="w-3.5 h-3.5" />
          )}
          <span>
            {revising ? `Đang vẽ Bản ${versions.length + 1}...` : 'Vẽ lại theo góp ý ✨'}
          </span>
        </button>
      </form>

      {revising && (
        <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
          {em} đang vẽ lại Bản {versions.length + 1} theo góp ý của {anhLower} bằng Nano Banana 3 — vẽ
          xong sẽ tự chuyển sang bản mới nhất nhé 🎨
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
  );

  return (
    <div
      className={`w-full rounded-xl overflow-hidden border ${cardBorderCls} bg-[#FFFFFF] dark:bg-[#1C1B19] shadow-[0_1px_3px_rgba(28,25,23,0.05)]`}
    >
      {/* Header Bar */}
      <div
        className={`px-3.5 py-2 border-b border-[#EFECE6] dark:border-[#262422] flex items-center justify-between gap-2 ${headerBgCls}`}
      >
        <span className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5 truncate">
          <ImageIcon className={`w-3.5 h-3.5 ${iconCls} shrink-0`} />
          <span className="truncate">{title}</span>
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#FFFFFF]/80 dark:bg-[#1C1B19] text-[#6B655E] dark:text-[#9B958C] border border-[#E6E2DA]/70 dark:border-[#2D2B28]">
            {formatImageModelBadge(activeVersion.model, activeVersion.modelUsed)}
          </span>
          {onEditPrompt && (
            <button
              type="button"
              disabled={revising}
              onClick={() => {
                playSoftTap();
                onEditPrompt();
              }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium text-[#57534E] dark:text-[#B5AFA6] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-45"
              title="Mở hộp mô tả để vẽ bản mới"
            >
              <RefreshCw className="w-3 h-3" />
              <span className="hidden sm:inline">Vẽ mới</span>
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                onClose();
              }}
              className="p-0.5 text-[#8A837A] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
              aria-label="Đóng ảnh minh họa"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Version Switcher & Nano Banana 3 Metadata Strip */}
      {hasMetaInStrip && versionStrip}

      {/* Main Content Body */}
      {layout === 'compact-horizontal' ? (
        <div className="p-3 flex flex-col sm:flex-row gap-3 items-start bg-[#FAF9F6]/60 dark:bg-[#141312]/60">
          {imageBlock}
          <div className="flex-1 min-w-0 space-y-2.5">
            {activeVersion.feedback && (
              <p className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                Bản {safeIdx + 1} · Đã chỉnh theo góp ý: “{activeVersion.feedback}”
              </p>
            )}
            {activeVersion.caption && (
              <div className="text-xs text-[#292524] dark:text-[#E5E0D8] leading-relaxed">
                {renderMarkdownCaption ? (
                  renderMarkdownCaption(activeVersion.caption)
                ) : (
                  <p>{activeVersion.caption}</p>
                )}
              </div>
            )}
            {layersStrip}
            {actionButtons}
          </div>
        </div>
      ) : (
        <>
          <div className="p-3 bg-[#FAF9F6] dark:bg-[#141312]">{imageBlock}</div>
          <div className="px-3.5 py-3 space-y-2.5 border-t border-[#EFECE6] dark:border-[#262422]">
            {activeVersion.feedback && (
              <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
                Bản {safeIdx + 1} · Đã chỉnh theo góp ý: “{activeVersion.feedback}”
              </p>
            )}
            {activeVersion.caption && (
              <div className="text-xs text-[#292524] dark:text-[#E5E0D8] leading-relaxed [&>div>p]:my-0 [&>div>p]:text-xs">
                {renderMarkdownCaption ? (
                  renderMarkdownCaption(activeVersion.caption)
                ) : (
                  <p>{activeVersion.caption}</p>
                )}
              </div>
            )}
            {layersStrip}
            {actionButtons}
          </div>
        </>
      )}

      {/* Collapsible Inline SVG Direct Text Editor */}
      {svgEditorDrawer}

      {/* Collapsible Inline Revision Feedback Box */}
      {feedbackDrawer}

      {/* Integrated Lightbox with Version Switcher, Direct SVG Editor & Direct Revision */}
      <ImageLightboxModal
        open={lightboxOpen}
        src={activeVersion.imageUrl}
        alt={activeVersion.caption || title}
        caption={activeVersion.caption}
        titleHint={titleHint || title}
        onClose={() => setLightboxOpen(false)}
        versions={effectiveVersions}
        activeVersionIndex={safeIdx}
        onSelectVersion={onSelectVersion}
        onRevise={onRevise}
        onUpdateSvgContent={handleUpdateSvg}
        revising={revising}
        revisionError={revisionError}
        onClearRevisionError={onClearRevisionError}
        userName={userName}
        companionName={companionName}
      />
    </div>
  );
};

const SOURCE_BADGE_STYLES: Record<SavedIllustrationSource, string> = {
  lesson:
    'border-amber-300/70 dark:border-amber-700/60 bg-amber-50/90 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200',
  tutor:
    'border-teal-300/70 dark:border-teal-700/60 bg-teal-50/90 dark:bg-teal-950/40 text-teal-900 dark:text-teal-200',
  drawer:
    'border-sky-300/70 dark:border-sky-700/60 bg-sky-50/90 dark:bg-sky-950/40 text-sky-900 dark:text-sky-200',
  notes:
    'border-emerald-300/70 dark:border-emerald-700/60 bg-emerald-50/90 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200',
};

const SOURCE_FILTER_LABELS: Record<SavedIllustrationSource, string> = {
  lesson: 'Môn học',
  tutor: 'Hỏi Em',
  drawer: 'Góc vẽ',
  notes: 'Sổ tay',
};

function formatIllustrationTimestamp(isoString?: string): string {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${hh}:${mm} · ${dd}/${mo}/${yyyy}`;
}

function getRecordPromptText(record: SavedIllustrationRecord, versionIndex: number): string {
  const safeIdx = Math.max(0, Math.min(versionIndex, record.versions.length - 1));
  const active = record.versions[safeIdx];
  return (
    active?.userPrompt?.trim() ||
    active?.prompt?.trim() ||
    active?.caption?.trim() ||
    record.title ||
    ''
  );
}

function getRecordDescriptionSnippet(
  record: SavedIllustrationRecord,
  versionIndex: number
): string {
  const safeIdx = Math.max(0, Math.min(versionIndex, record.versions.length - 1));
  const active = record.versions[safeIdx];
  return (
    active?.userPrompt?.trim() ||
    active?.caption?.trim() ||
    active?.prompt?.trim() ||
    ''
  );
}

export interface IllustrationInsertToNotesPayload {
  record: SavedIllustrationRecord;
  version: SavedIllustrationVersion;
  versionIndex: number;
}

export interface IllustrationHistoryGalleryProps {
  records?: SavedIllustrationRecord[];
  loading?: boolean;
  sourceFilter?: SavedIllustrationSource | 'all';
  onReusePrompt?: (promptText: string, record: SavedIllustrationRecord) => void;
  onInsertToNotes?: (payload: IllustrationInsertToNotesPayload) => void | Promise<void>;
  onDeleteRecord?: (id: string) => void | Promise<void>;
  onSelectRecordVersion?: (recordId: string, versionIndex: number) => void;
  onCreateNew?: () => void;
  compact?: boolean;
  columns?: 2 | 3;
  userName?: string;
  companionName?: string;
  emptyTitle?: string;
  emptyDescription?: string;
}

export const IllustrationHistoryGallery: React.FC<IllustrationHistoryGalleryProps> = ({
  records: externalRecords,
  loading: externalLoading,
  sourceFilter,
  onReusePrompt,
  onInsertToNotes,
  onDeleteRecord,
  onSelectRecordVersion,
  onCreateNew,
  compact = false,
  columns = 2,
  userName = 'Anh',
  companionName = 'Em',
  emptyTitle = 'Chưa có ảnh minh họa nào được lưu',
  emptyDescription = 'Mỗi khi vẽ sơ đồ PNG, nền trong suốt hoặc Vector SVG bằng Nano Banana 3, ảnh và toàn bộ các phiên bản Bản 1, Bản 2... sẽ tự động xuất hiện tại đây.',
}) => {
  const [internalRecords, setInternalRecords] = useState<SavedIllustrationRecord[]>([]);
  const [internalLoading, setInternalLoading] = useState<boolean>(!externalRecords);
  const [selectedSource, setSelectedSource] = useState<SavedIllustrationSource | 'all'>(
    sourceFilter || 'all'
  );
  const [cardVersionMap, setCardVersionMap] = useState<Record<string, number>>({});
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);
  const [insertedVersionKey, setInsertedVersionKey] = useState<string | null>(null);
  const insertedTimerRef = useRef<number | null>(null);
  const [lightboxRecordId, setLightboxRecordId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (insertedTimerRef.current) {
        window.clearTimeout(insertedTimerRef.current);
      }
    };
  }, []);

  const isControlled = externalRecords !== undefined;

  useEffect(() => {
    if (sourceFilter) {
      setSelectedSource(sourceFilter);
    }
  }, [sourceFilter]);

  useEffect(() => {
    if (isControlled) return;
    let active = true;
    const load = async (initial: boolean) => {
      if (initial) setInternalLoading(true);
      try {
        const list = await listIllustrations();
        if (active) setInternalRecords(list);
      } finally {
        if (active && initial) setInternalLoading(false);
      }
    };
    void load(true);
    const unsubscribe = subscribeIllustrationHistory(() => {
      void load(false);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [isControlled]);

  const allRecords = isControlled ? externalRecords : internalRecords;
  const isLoading = isControlled ? Boolean(externalLoading) : internalLoading;

  const availableSources = useMemo(() => {
    const counts: Partial<Record<SavedIllustrationSource, number>> = {};
    for (const rec of allRecords) {
      counts[rec.source] = (counts[rec.source] || 0) + 1;
    }
    return (['lesson', 'tutor', 'notes', 'drawer'] as SavedIllustrationSource[]).filter(
      (s) => (counts[s] || 0) > 0
    );
  }, [allRecords]);

  const effectiveSource = sourceFilter || selectedSource;
  const visibleRecords = useMemo(() => {
    if (effectiveSource === 'all') return allRecords;
    return allRecords.filter((rec) => rec.source === effectiveSource);
  }, [allRecords, effectiveSource]);

  const getActiveVersionIndex = useCallback(
    (record: SavedIllustrationRecord): number => {
      const override = cardVersionMap[record.id];
      const rawIdx = typeof override === 'number' ? override : record.activeVersionIndex || 0;
      return Math.max(0, Math.min(rawIdx, Math.max(0, record.versions.length - 1)));
    },
    [cardVersionMap]
  );

  const handleSelectVersion = useCallback(
    (record: SavedIllustrationRecord, nextIdx: number) => {
      const clamped = Math.max(0, Math.min(nextIdx, Math.max(0, record.versions.length - 1)));
      setCardVersionMap((prev) => ({ ...prev, [record.id]: clamped }));
      onSelectRecordVersion?.(record.id, clamped);
      if (record.activeVersionIndex !== clamped) {
        void saveIllustrationRecord({
          ...record,
          activeVersionIndex: clamped,
        });
      }
    },
    [onSelectRecordVersion]
  );

  const handleUpdateRecordSvg = useCallback(
    (record: SavedIllustrationRecord, versionId: string, nextSvg: string, nextDataUrl: string) => {
      const nextVersions = record.versions.map((ver) =>
        ver.id === versionId
          ? { ...ver, svgContent: nextSvg, imageUrl: nextDataUrl, outputFormat: 'svg' as const }
          : ver
      );
      void saveIllustrationRecord({
        ...record,
        versions: nextVersions,
        updatedAt: new Date().toISOString(),
      });
    },
    []
  );

  const handleDelete = useCallback(
    async (id: string) => {
      setDeletingId(id);
      try {
        if (onDeleteRecord) {
          await onDeleteRecord(id);
        } else {
          await deleteIllustrationRecord(id);
        }
        if (lightboxRecordId === id) {
          setLightboxRecordId(null);
        }
        setConfirmDeleteId((prev) => (prev === id ? null : prev));
      } finally {
        setDeletingId(null);
      }
    },
    [onDeleteRecord, lightboxRecordId]
  );

  const handleReuse = useCallback(
    (record: SavedIllustrationRecord) => {
      playSoftTap();
      const idx = getActiveVersionIndex(record);
      const text = getRecordPromptText(record, idx);
      if (onReusePrompt) {
        onReusePrompt(text, { ...record, activeVersionIndex: idx });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard && text) {
        void navigator.clipboard.writeText(text).then(() => {
          setCopiedPromptId(record.id);
          window.setTimeout(() => {
            setCopiedPromptId((prev) => (prev === record.id ? null : prev));
          }, 1800);
        });
      }
    },
    [getActiveVersionIndex, onReusePrompt]
  );

  const handleInsertToNotes = useCallback(
    (record: SavedIllustrationRecord, version: SavedIllustrationVersion, versionIndex: number) => {
      if (!onInsertToNotes) return;
      playSoftTap();
      const key = `${record.id}:${version.id}`;
      void Promise.resolve(onInsertToNotes({ record, version, versionIndex }));
      setInsertedVersionKey(key);
      if (insertedTimerRef.current) {
        window.clearTimeout(insertedTimerRef.current);
      }
      insertedTimerRef.current = window.setTimeout(() => {
        setInsertedVersionKey((prev) => (prev === key ? null : prev));
      }, 2200);
    },
    [onInsertToNotes]
  );

  const lightboxRecord = useMemo(
    () => (lightboxRecordId ? allRecords.find((r) => r.id === lightboxRecordId) || null : null),
    [allRecords, lightboxRecordId]
  );
  const lightboxActiveIdx = lightboxRecord ? getActiveVersionIndex(lightboxRecord) : 0;
  const lightboxActiveVersion = lightboxRecord?.versions[lightboxActiveIdx] || null;

  const gridColsClass =
    columns === 3
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2';

  if (isLoading) {
    return (
      <div className="py-12 flex flex-col items-center justify-center gap-2.5 text-center">
        <Loader2 className="w-5 h-5 animate-spin text-amber-600 dark:text-amber-400" />
        <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
          Đang tải thư viện ảnh minh họa đã lưu...
        </p>
      </div>
    );
  }

  if (allRecords.length === 0) {
    return (
      <div className="py-10 px-6 rounded-2xl border border-dashed border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF]/70 dark:bg-[#1C1B19]/60 flex flex-col items-center justify-center text-center gap-3">
        <span className="w-11 h-11 rounded-2xl bg-amber-500/12 dark:bg-amber-400/15 text-amber-700 dark:text-amber-300 flex items-center justify-center">
          <ImageIcon className="w-5 h-5" />
        </span>
        <div className="space-y-1 max-w-md">
          <h4 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
            {emptyTitle}
          </h4>
          <p className="text-xs leading-relaxed text-[#6B655E] dark:text-[#9B958C]">
            {emptyDescription}
          </p>
        </div>
        {onCreateNew && (
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              onCreateNew();
            }}
            className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Tạo ảnh đầu tiên ✨</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {/* Optional Source Filter Bar when multiple sources exist */}
      {!sourceFilter && availableSources.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setSelectedSource('all');
            }}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
              selectedSource === 'all'
                ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#B5AFA6] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
            }`}
          >
            Tất cả ({allRecords.length})
          </button>
          {availableSources.map((src) => {
            const count = allRecords.filter((r) => r.source === src).length;
            const active = selectedSource === src;
            return (
              <button
                key={src}
                type="button"
                onClick={() => {
                  playSoftTap();
                  setSelectedSource(src);
                }}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                    : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#B5AFA6] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                }`}
              >
                {SOURCE_FILTER_LABELS[src]} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Gallery Grid */}
      {visibleRecords.length === 0 ? (
        <div className="py-8 px-4 rounded-xl border border-dashed border-[#D8D3C8] dark:border-[#34322E] text-center">
          <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
            Chưa có ảnh minh họa nào trong mục này.
          </p>
        </div>
      ) : (
        <div className={`grid ${gridColsClass} gap-3.5`}>
          {visibleRecords.map((record) => {
            const activeIdx = getActiveVersionIndex(record);
            const activeVer = record.versions[activeIdx] || record.versions[0];
            if (!activeVer) return null;

            const versionCount = record.versions.length;
            const versionBadgeText =
              versionCount > 1 ? `Bản 1..${versionCount}` : 'Bản 1';
            const timeLabel = formatIllustrationTimestamp(
              activeVer.createdAt || record.updatedAt || record.createdAt
            );
            const descriptionSnippet = getRecordDescriptionSnippet(record, activeIdx);
            const thumbKey = `${record.id}:${activeVer.id}`;
            const isBroken = Boolean(brokenThumbs[thumbKey]);
            const isConfirmingDelete = confirmDeleteId === record.id;
            const isDeleting = deletingId === record.id;
            const isCopied = copiedPromptId === record.id;
            const sourceBadgeCls =
              SOURCE_BADGE_STYLES[record.source] || SOURCE_BADGE_STYLES.lesson;
            const downloadHint =
              versionCount > 1 ? `${record.title}-ban-${activeIdx + 1}` : record.title;
            const isSvg = isSvgAsset(activeVer);
            const showCheckerboard = Boolean(activeVer.transparentBg || isSvg);

            return (
              <article
                key={record.id}
                className="group flex flex-col rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden shadow-[0_1px_3px_rgba(28,25,23,0.04)] hover:border-[#CFC8BC] dark:hover:border-[#423F3A] transition-colors"
              >
                {/* Crisp Thumbnail */}
                <div
                  className={`relative w-full ${
                    compact ? 'aspect-[16/10]' : 'aspect-video'
                  } ${
                    showCheckerboard
                      ? TRANSPARENT_CHECKERBOARD_CLS
                      : 'bg-[#F5F3EE] dark:bg-[#141312]'
                  } border-b border-[#EFECE6] dark:border-[#262422] overflow-hidden flex items-center justify-center`}
                >
                  {isBroken ? (
                    <div className="flex flex-col items-center justify-center gap-1.5 p-4 text-center">
                      <ImageIcon className="w-6 h-6 text-[#9B958C]" />
                      <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                        Không hiển thị được ảnh xem trước
                      </span>
                    </div>
                  ) : (
                    <img
                      src={activeVer.imageUrl}
                      alt={activeVer.caption || record.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onClick={() => {
                        playSoftTap();
                        setLightboxRecordId(record.id);
                      }}
                      onError={() =>
                        setBrokenThumbs((prev) => ({
                          ...prev,
                          [thumbKey]: true,
                        }))
                      }
                      className="w-full h-full object-contain p-1.5 cursor-zoom-in transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                  )}

                  {/* Top-left Source Badge */}
                  <span
                    className={`absolute top-2 left-2 max-w-[60%] truncate px-2 py-0.5 rounded-md border text-[10px] font-semibold backdrop-blur-sm ${sourceBadgeCls}`}
                    title={record.sourceLabel}
                  >
                    {record.sourceLabel}
                  </span>

                  {/* Top-right Version & Format Badge */}
                  <div className="absolute top-2 right-2 flex items-center gap-1">
                    {isSvg ? (
                      <span className="px-1.5 py-0.5 rounded-md bg-teal-600/90 text-white text-[10px] font-semibold backdrop-blur-sm">
                        SVG
                      </span>
                    ) : activeVer.transparentBg ? (
                      <span className="px-1.5 py-0.5 rounded-md bg-sky-600/90 text-white text-[10px] font-semibold backdrop-blur-sm">
                        RGBA
                      </span>
                    ) : activeVer.resolution && activeVer.resolution !== '1K' ? (
                      <span className="px-1.5 py-0.5 rounded-md bg-amber-600/90 text-white text-[10px] font-semibold backdrop-blur-sm">
                        {activeVer.resolution}
                      </span>
                    ) : null}
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/72 text-white text-[10px] font-medium backdrop-blur-sm"
                      title={`Đang xem Bản ${activeIdx + 1} / ${versionCount}`}
                    >
                      <Layers className="w-2.5 h-2.5 text-amber-300 shrink-0" />
                      <span>{versionBadgeText}</span>
                    </span>
                  </div>
                </div>

                {/* Card Meta & Content */}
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
                        <span className="inline-flex items-center gap-1 text-[10px] text-[#8A837A] dark:text-[#8E877E] whitespace-nowrap shrink-0">
                          <Clock className="w-2.5 h-2.5 shrink-0" />
                          <span>{timeLabel}</span>
                        </span>
                      )}
                    </div>

                    {descriptionSnippet && (
                      <p
                        className="text-[11px] leading-relaxed text-[#57534E] dark:text-[#B5AFA6] line-clamp-2"
                        title={descriptionSnippet}
                      >
                        {descriptionSnippet}
                      </p>
                    )}
                  </div>

                  {/* Quick Inline Version Selector when multiple versions exist */}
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
                              handleSelectVersion(record, idx);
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

                  {/* Clear Action Buttons */}
                  <div className="mt-auto pt-2 border-t border-[#F0EDE7] dark:border-[#262422] flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        setLightboxRecordId(record.id);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <ZoomIn className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>Phóng to 🔍</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleReuse(record)}
                      className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-amber-400/50 dark:border-amber-700/60 bg-amber-50/75 dark:bg-amber-950/30 text-[11px] font-medium text-amber-950 dark:text-amber-200 hover:bg-amber-100/80 dark:hover:bg-amber-950/50 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {isCopied ? (
                        <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <Sparkles className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                      )}
                      <span>{isCopied ? 'Đã chép mô tả ✓' : 'Dùng lại mô tả ✨'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        downloadImageAsset(activeVer.imageUrl, downloadHint, activeVer.svgContent);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Download className="w-3 h-3 text-[#6B655E] dark:text-[#9B958C] shrink-0" />
                      <span>{isSvg ? 'Tải SVG ⬇️' : 'Tải PNG ⬇️'}</span>
                    </button>

                    {onInsertToNotes && (() => {
                      const isJustInserted = insertedVersionKey === thumbKey;
                      return (
                        <button
                          type="button"
                          onClick={() => handleInsertToNotes(record, activeVer, activeIdx)}
                          className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                            isJustInserted
                              ? 'border-emerald-500/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                              : 'border-emerald-500/45 dark:border-emerald-700/60 bg-emerald-50/70 dark:bg-emerald-950/25 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/45'
                          }`}
                          title="Tạo ghi chú mới trong Sổ tay chứa ảnh minh họa này (#anh-minh-hoa)"
                        >
                          {isJustInserted ? (
                            <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          ) : (
                            <FilePlus2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          )}
                          <span>{isJustInserted ? 'Đã lưu Sổ tay ✓' : 'Chèn vào Sổ tay 📝'}</span>
                        </button>
                      );
                    })()}

                    {isConfirmingDelete ? (
                      <div className="inline-flex items-center gap-1 ml-auto">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => {
                            playSoftTap();
                            void handleDelete(record.id);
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

      {/* Lightbox Modal with Version Switcher, Direct SVG Editor & Zoom */}
      {lightboxRecord && lightboxActiveVersion && (
        <ImageLightboxModal
          open={Boolean(lightboxRecord)}
          src={lightboxActiveVersion.imageUrl}
          alt={lightboxActiveVersion.caption || lightboxRecord.title}
          caption={lightboxActiveVersion.caption}
          titleHint={`${lightboxRecord.title} · ${lightboxRecord.sourceLabel}`}
          onClose={() => setLightboxRecordId(null)}
          versions={lightboxRecord.versions}
          activeVersionIndex={lightboxActiveIdx}
          onSelectVersion={(idx) => handleSelectVersion(lightboxRecord, idx)}
          onUpdateSvgContent={(versionId, nextSvg, nextDataUrl) =>
            handleUpdateRecordSvg(lightboxRecord, versionId, nextSvg, nextDataUrl)
          }
          userName={userName}
          companionName={companionName}
        />
      )}
    </div>
  );
};

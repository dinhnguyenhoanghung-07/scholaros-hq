import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  Box,
  Brain,
  Check,
  Code2,
  Copy,
  Edit3,
  ExternalLink,
  FileCode2,
  FilePlus2,
  FileText,
  Film,
  Globe,
  Image as ImageIcon,
  Layers,
  Loader2,
  Maximize2,
  MessageCircleHeart,
  Mic,
  MicOff,
  Music2,
  Paperclip,
  Plus,
  RotateCcw,
  Scissors,
  Send,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {
  ChatAttachment,
  ChatThread,
  ChatThreadMessage,
  DomainId,
  GeminiModelId,
  GeneratedVideoVersion,
  Math3DSceneSpec,
  PastedImageData,
  RegionCapturePayload,
  TutorContextInfo,
  TutorMemoryItem,
  TutorMode,
  WebSearchSource,
  getAIModelDefinition,
  getGeminiModelShortLabel,
} from '../types';
import { createId, readFileAsBase64 } from '../utils/helpers';
import {
  isTypingSoundEnabled,
  playReceiveChime,
  playSendWhoosh,
  playSoftTap,
  playTypingKeySound,
  setTypingSoundEnabled,
  speakTutorReply,
  stopTutorSpeech,
  subscribeAudioPrefs,
} from '../utils/audio';
import { MemoizedMarkdown } from './MemoizedMarkdown';
import { useSmartChatScroll } from '../hooks/useSmartChatScroll';
import {
  AIStatus,
  IllustrateOptions,
  ImageEditMode,
  generateAIMusic,
  generateAIVideo,
  illustrateConcept,
  streamTutorChat,
} from '../services/aiClient';
import { AIModelAdvisorModal, ModelAdvisorToast } from './AIModelAdvisorModal';
import { AIModelPicker } from './AIModelPicker';
import {
  CustomImagePromptModal,
  GeneratedImageVersion,
  ImageLightboxModal,
  InteractiveGeneratedImage,
  isSvgAsset,
} from './ImageStudioModals';
import {
  InteractiveGeneratedVideo,
  VideoStudioModal,
  VideoStudioSubmitPayload,
  saveVideoRecord,
} from './VideoStudioModal';
import {
  InteractiveGeneratedMusic,
  MusicStudioModal,
  type MusicStudioSubmitPayload,
} from './MusicStudioModal';
import {
  requestOpenFocusMusic,
  saveMusicTrack,
} from '../utils/musicHistoryStorage';
import { saveIllustrationRecord } from '../utils/illustrationHistoryStorage';
import { Math3DViewerCanvas } from './Math3DViewerCanvas';
import {
  TUTOR_OVERLAY_EVENT,
  getTutorOverlaySnapshot,
  mergeAndSortThreadMessages,
  nextMonotonicIso,
  updateTutorOverlayThread,
} from '../utils/tutorOverlayStore';
import {
  getMediaSyncPersistenceStatus,
  subscribeMediaSyncPersistenceStatus,
  type MediaSyncPersistenceStatus,
} from '../storage/mediaSyncState';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionConstructor(): (new () => SpeechRecognitionInstanceLike) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstanceLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstanceLike;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

const TEXT_CODE_EXTS = ['.cpp', '.h', '.hpp', '.py', '.js', '.ts', '.tsx', '.md', '.txt'];

interface GlobalTutorDrawerProps {
  open: boolean;
  onClose: () => void;
  onExpandFullPage: () => void;
  threads: ChatThread[];
  activeThread: ChatThread;
  onSelectThread: (threadId: string) => void;
  onCreateNewThread: (domain?: DomainId | 'general') => void;
  detectedContext: TutorContextInfo | null;
  contextDismissed: boolean;
  onDismissContext: () => void;
  onRestoreContext: () => void;
  sending: boolean;
  errorMsg: string | null;
  onClearError: () => void;
  aiModel: GeminiModelId;
  onChangeAiModel: (model: GeminiModelId) => void;
  aiStatus?: AIStatus;
  onRefreshAIStatus?: () => void;
  userName: string;
  companionName: string;
  memories?: TutorMemoryItem[];
  onAddMemory?: (text: string) => void;
  onUpdateMemory?: (id: string, text: string) => void;
  onDeleteMemory?: (id: string) => void;
  onSendMessage: (payload: {
    text: string;
    attachment?: ChatAttachment;
    includeContext: boolean;
  }) => void;
  hintMode?: boolean;
  onToggleHintMode?: () => void;
  onSaveReplyToNote: (replyContent: string, userQuestion?: string, domain?: DomainId) => void;
  onCreateFlashcardFromReply: (replyContent: string, userQuestion?: string, domain?: DomainId) => void;
  pendingAttachment?: ChatAttachment | null;
  pendingPrompt?: string | null;
  onConsumePendingDraft?: () => void;
  hiddenWhileCapturing?: boolean;
  onStartRegionCapture?: () => void;
  pendingRegionCapture?: RegionCapturePayload | null;
  onConsumePendingRegionCapture?: () => void;
  onOpenMath3DStudio?: (initialPrompt?: string, initialScene?: Math3DSceneSpec | null) => void;
  onConvertRegionTo3D?: (payload: RegionCapturePayload) => void;
}

const CODE_LANGUAGES = ['cpp', 'python', 'typescript', 'javascript', 'html', 'sql', 'bash'];

const TUTOR_MODE_OPTIONS: Array<{ id: TutorMode; label: string; title: string }> = [
  {
    id: 'feynman',
    label: 'Dễ hiểu (Feynman)',
    title: 'Giải thích đời thực bằng ngôn ngữ gần gũi, ví von dễ hình dung',
  },
  {
    id: 'socratic',
    label: 'Gợi mở (Socratic)',
    title: 'Đặt câu hỏi gợi mở từng bước để anh tự suy luận',
  },
  {
    id: 'cpp-review',
    label: 'Soi & sửa code C++',
    title: 'Soi bug, edge case, tràn số int/long long và phân tích Big-O',
  },
  {
    id: 'exam-cram',
    label: 'Luyện thi ngắn gọn',
    title: 'Đi thẳng vào đáp án, công thức trọng tâm và bẫy hay gặp trong đề',
  },
];

const TUTOR_MODE_STORAGE_KEY = 'scholaros_tutor_mode_v1';
const TUTOR_WEB_SEARCH_STORAGE_KEY = 'scholaros_tutor_web_search_v1';
const TUTOR_EXPANDED_STORAGE_KEY = 'scholaros_tutor_expanded_v1';
const TUTOR_PREFS_EVENT = 'scholaros:tutor-prefs-changed';
const MAX_PASTED_IMAGES = 6;

interface PastedImageItem extends PastedImageData {
  id: string;
  previewUrl: string;
  sizeBytes?: number;
}

function formatImageByteSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'Ảnh chụp';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function normalizeClipboardImageMime(rawMime?: string): string {
  const cleaned = (rawMime || '').trim().toLowerCase();
  if (cleaned === 'image/jpg') return 'image/jpeg';
  if (cleaned.startsWith('image/')) return cleaned;
  return 'image/png';
}

function extractClipboardImageFiles(clipboardData: DataTransfer): File[] {
  const imageFiles: File[] = [];
  if (clipboardData.items && clipboardData.items.length > 0) {
    for (let i = 0; i < clipboardData.items.length; i++) {
      const item = clipboardData.items[i];
      if (item.kind === 'file' && (item.type.startsWith('image/') || !item.type)) {
        const file = item.getAsFile();
        if (
          file &&
          (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|heic)$/i.test(file.name))
        ) {
          imageFiles.push(file);
        }
      }
    }
  }
  if (imageFiles.length === 0 && clipboardData.files && clipboardData.files.length > 0) {
    for (let i = 0; i < clipboardData.files.length; i++) {
      const file = clipboardData.files[i];
      if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|heic)$/i.test(file.name)) {
        imageFiles.push(file);
      }
    }
  }
  return imageFiles;
}



function loadSavedTutorMode(fallbackHintMode: boolean): TutorMode {
  if (typeof window === 'undefined') return fallbackHintMode ? 'socratic' : 'feynman';
  try {
    const raw = window.localStorage.getItem(TUTOR_MODE_STORAGE_KEY);
    if (raw === 'feynman' || raw === 'socratic' || raw === 'cpp-review' || raw === 'exam-cram') {
      return raw;
    }
  } catch {
    // Ignore storage read errors
  }
  return fallbackHintMode ? 'socratic' : 'feynman';
}

function loadSavedWebSearch(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(TUTOR_WEB_SEARCH_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function loadSavedDrawerExpanded(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(TUTOR_EXPANDED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function getSafeWebSources(sources?: WebSearchSource[]): Array<{ title: string; uri: string }> {
  if (!Array.isArray(sources) || sources.length === 0) return [];
  const seen = new Set<string>();
  const out: Array<{ title: string; uri: string }> = [];
  for (const s of sources) {
    if (!s || typeof s.uri !== 'string') continue;
    try {
      const parsed = new URL(s.uri.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') continue;
      const href = parsed.toString();
      if (seen.has(href)) continue;
      seen.add(href);
      const cleanTitle =
        typeof s.title === 'string' && s.title.trim()
          ? s.title.trim()
          : parsed.hostname.replace(/^www\./, '');
      out.push({ title: cleanTitle, uri: href });
    } catch {
      // Ignore malformed URLs
    }
  }
  return out;
}

function formatAssistantModelLabel(
  companionLabel: string,
  msg: ChatThreadMessage
): string | null {
  const targetModel = msg.resolvedModel || msg.usedModel;
  if (!targetModel) return null;
  const shortLabel = getGeminiModelShortLabel(targetModel);
  const isAutoRouted = Boolean(msg.routingReason) || msg.usedModel === 'auto';
  let label = isAutoRouted
    ? `${companionLabel} · Auto → ${shortLabel}`
    : `${companionLabel} · ${shortLabel}`;
  if (msg.routingReason) {
    label += ` (${msg.routingReason})`;
  }
  if (msg.fallbackUsed) {
    label += ' · dự phòng mượt';
  }
  return label;
}

export const GlobalTutorDrawer: React.FC<GlobalTutorDrawerProps> = ({
  open,
  onClose,
  onExpandFullPage,
  threads,
  activeThread,
  onSelectThread,
  onCreateNewThread,
  detectedContext,
  contextDismissed,
  onDismissContext,
  onRestoreContext,
  sending,
  errorMsg,
  onClearError,
  aiModel,
  onChangeAiModel,
  aiStatus,
  onRefreshAIStatus,
  userName,
  companionName,
  memories = [],
  onAddMemory,
  onUpdateMemory,
  onDeleteMemory,
  hintMode = false,
  onSaveReplyToNote,
  onCreateFlashcardFromReply,
  pendingAttachment,
  pendingPrompt,
  onConsumePendingDraft,
  hiddenWhileCapturing = false,
  onStartRegionCapture,
  pendingRegionCapture,
  onConsumePendingRegionCapture,
  onOpenMath3DStudio,
  onConvertRegionTo3D,
}) => {
  // 4 Tutor Modes + Web Search + Streaming Overlay State (synced with TutorWorkspace)
  const [tutorMode, setTutorMode] = useState<TutorMode>(() => loadSavedTutorMode(hintMode));
  const [enableWebSearch, setEnableWebSearch] = useState<boolean>(() => loadSavedWebSearch());
  const [overlayMessagesByThread, setOverlayMessagesByThread] = useState<
    Record<string, ChatThreadMessage[]>
  >(() => getTutorOverlaySnapshot());
  const [localSending, setLocalSending] = useState(false);
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const streamAbortRef = useRef<AbortController | null>(null);

  const [draft, setDraft] = useState('');
  const [attachment, setAttachment] = useState<ChatAttachment | null>(null);
  const [pastedImages, setPastedImages] = useState<PastedImageItem[]>([]);
  const [regionCaptureMeta, setRegionCaptureMeta] = useState<{
    id: string;
    sourceLabel: string;
    extractedText: string;
    payload?: RegionCapturePayload;
  } | null>(null);
  const [regionHighlight, setRegionHighlight] = useState(false);
  const consumedRegionIdsRef = useRef<Set<string>>(new Set());
  const pastedImagesCountRef = useRef(0);
  pastedImagesCountRef.current = pastedImages.length;
  const appendClipboardImagesRef = useRef<(files: File[]) => Promise<void>>(async () => {});
  const [attachError, setAttachError] = useState<string | null>(null);
  const [mediaSyncStatus, setMediaSyncStatus] = useState<MediaSyncPersistenceStatus>(() =>
    getMediaSyncPersistenceStatus()
  );
  useEffect(() => {
    setMediaSyncStatus(getMediaSyncPersistenceStatus());
    return subscribeMediaSyncPersistenceStatus(setMediaSyncStatus);
  }, []);
  const [codePopoverOpen, setCodePopoverOpen] = useState(false);
  const [codeLang, setCodeLang] = useState('cpp');
  const [codeSnippet, setCodeSnippet] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [memoryOpen, setMemoryOpen] = useState(false);
  const [newMemoryText, setNewMemoryText] = useState('');
  const [editingMemId, setEditingMemId] = useState<string | null>(null);
  const [editingMemText, setEditingMemText] = useState('');

  const [voiceLang, setVoiceLang] = useState<'vi-VN' | 'en-US'>('vi-VN');
  const [isListening, setIsListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  // speechSynthesis is shared with the Listening Studio, even while this drawer is hidden.
  // Use a ref (compatible with React 18 & all React 19.x builds, no useEffectEvent dependency).
  const speakingMsgIdRef = useRef<string | null>(null);
  speakingMsgIdRef.current = speakingMsgId;

  // Nano Banana 3 Educational Illustration studio state (messages live chronologically in thread stream)
  const [illustrating, setIllustrating] = useState(false);
  const [illustrateError, setIllustrateError] = useState<string | null>(null);
  const [imagePromptOpen, setImagePromptOpen] = useState(false);

  // Gemini Omni 1.2 Flash AI Video studio state (messages live chronologically in thread stream)
  const [generatingVideo, setGeneratingVideo] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [videoModalOpen, setVideoModalOpen] = useState(false);

  // Google Lyria 4 AI Music studio state (messages live chronologically in thread stream)
  const [generatingMusic, setGeneratingMusic] = useState(false);
  const [musicError, setMusicError] = useState<string | null>(null);
  const [musicModalOpen, setMusicModalOpen] = useState(false);

  const [lightboxImage, setLightboxImage] = useState<{
    src: string;
    alt: string;
    caption?: string;
    titleHint?: string;
  } | null>(null);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [advisorToast, setAdvisorToast] = useState<string | null>(null);
  const [typingSoundOn, setTypingSoundOn] = useState<boolean>(() => isTypingSoundEnabled());
  const [drawerExpanded, setDrawerExpanded] = useState<boolean>(() => loadSavedDrawerExpanded());
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const toolsMenuRef = useRef<HTMLDivElement | null>(null);
  const activeThreadIdRef = useRef(activeThread.id);
  activeThreadIdRef.current = activeThread.id;
  const activeRequestIdRef = useRef<string | null>(null);
  const sendingLockRef = useRef(false);
  const chunkFlushTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return subscribeAudioPrefs(() => {
      setTypingSoundOn(isTypingSoundEnabled());
    });
  }, []);

  useEffect(() => {
    const syncOverlay = () => {
      setOverlayMessagesByThread(getTutorOverlaySnapshot());
    };
    const syncPrefs = () => {
      setTutorMode(loadSavedTutorMode(hintMode));
      setEnableWebSearch(loadSavedWebSearch());
      setDrawerExpanded(loadSavedDrawerExpanded());
    };
    window.addEventListener(TUTOR_OVERLAY_EVENT, syncOverlay);
    window.addEventListener(TUTOR_PREFS_EVENT, syncPrefs);
    return () => {
      window.removeEventListener(TUTOR_OVERLAY_EVENT, syncOverlay);
      window.removeEventListener(TUTOR_PREFS_EVENT, syncPrefs);
    };
  }, [hintMode]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);

  const anh = (userName || 'Anh').trim() || 'Anh';
  const anhLower = anh.toLowerCase();
  const em = (companionName || 'Em').trim() || 'Em';
  const emLower = em.toLowerCase();

  const activeContext = !contextDismissed ? detectedContext : null;
  const activeModelTitle =
    aiModel === 'auto' ? 'Auto ✨ · Tự động chọn thông minh' : getAIModelDefinition(aiModel).label;
  const isBusySending = sending || localSending;

  const displayMessages = useMemo(() => {
    const base = activeThread.messages || [];
    const extra = overlayMessagesByThread[activeThread.id] || [];
    return mergeAndSortThreadMessages(base, extra);
  }, [activeThread.id, activeThread.messages, overlayMessagesByThread]);

  const activeStreamingLength = useMemo(() => {
    if (!streamingMsgId) return 0;
    const found = displayMessages.find((m) => m.id === streamingMsgId);
    return found ? found.content.length : 0;
  }, [displayMessages, streamingMsgId]);

  useEffect(() => {
    if (!advisorToast) return;
    const timer = window.setTimeout(() => setAdvisorToast(null), 3400);
    return () => window.clearTimeout(timer);
  }, [advisorToast]);

  useEffect(() => {
    if (open) {
      setOverlayMessagesByThread(getTutorOverlaySnapshot());
      setTutorMode(loadSavedTutorMode(hintMode));
      setEnableWebSearch(loadSavedWebSearch());
      if (pendingAttachment) {
        setAttachment(pendingAttachment);
        if (pendingPrompt) setDraft(pendingPrompt);
        onConsumePendingDraft?.();
      }
      if (pendingRegionCapture && !consumedRegionIdsRef.current.has(pendingRegionCapture.id)) {
        consumedRegionIdsRef.current.add(pendingRegionCapture.id);
        setPastedImages((prev) =>
          [
            {
              id: pendingRegionCapture.id,
              name: 'Vùng đã khoanh.png',
              mimeType: pendingRegionCapture.mimeType,
              data: pendingRegionCapture.base64,
              previewUrl: pendingRegionCapture.imageDataUrl,
              sizeBytes: pendingRegionCapture.sizeBytes,
            },
            ...prev.filter((item) => item.id !== pendingRegionCapture.id),
          ].slice(0, MAX_PASTED_IMAGES)
        );
        setRegionCaptureMeta({
          id: pendingRegionCapture.id,
          sourceLabel: pendingRegionCapture.sourceLabel,
          extractedText: pendingRegionCapture.extractedText,
          payload: pendingRegionCapture,
        });
        setRegionHighlight(true);
        window.setTimeout(() => setRegionHighlight(false), 1800);
        onConsumePendingRegionCapture?.();
      }
      requestAnimationFrame(() => inputRef.current?.focus());
    } else {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      if (speakingMsgIdRef.current) {
        stopTutorSpeech();
      }
      setSpeakingMsgId(null);
    }
  }, [
    open,
    hintMode,
    pendingAttachment,
    pendingPrompt,
    onConsumePendingDraft,
    pendingRegionCapture,
    onConsumePendingRegionCapture,
  ]);

  const {
    containerRef: messagesContainerRef,
    contentRef: messagesContentRef,
    showScrollToBottom,
    scrollToBottom,
    forcePinToBottom,
  } = useSmartChatScroll({
    enabled: open,
    threadId: activeThread.id,
    messageCount: displayMessages.length,
    isStreaming: Boolean(streamingMsgId),
    streamingSignature: `${activeStreamingLength}-${isBusySending ? 1 : 0}-${illustrating ? 1 : 0}-${generatingVideo ? 1 : 0}-${generatingMusic ? 1 : 0}`,
  });

  // Reset transient studio drawers, menus, and foreground stream pointers when switching threads.
  useEffect(() => {
    setToolsMenuOpen(false);
    setCodePopoverOpen(false);
    setImagePromptOpen(false);
    setVideoModalOpen(false);
    setMusicModalOpen(false);
    setLocalError(null);
    activeRequestIdRef.current = null;
    if (chunkFlushTimerRef.current !== null) {
      window.clearTimeout(chunkFlushTimerRef.current);
      chunkFlushTimerRef.current = null;
    }
    if (streamAbortRef.current) {
      streamAbortRef.current.abort();
      streamAbortRef.current = null;
    }
    setStreamingMsgId(null);
    setLocalSending(false);
    sendingLockRef.current = false;
  }, [activeThread.id]);

  // Close + Công cụ popover when clicking outside or pressing Escape.
  useEffect(() => {
    if (!toolsMenuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(e.target as Node)) {
        setToolsMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setToolsMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [toolsMenuOpen]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxImage) {
          setLightboxImage(null);
        } else if (musicModalOpen) {
          setMusicModalOpen(false);
        } else if (videoModalOpen) {
          setVideoModalOpen(false);
        } else if (imagePromptOpen) {
          setImagePromptOpen(false);
        } else if (advisorOpen) {
          setAdvisorOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, lightboxImage, musicModalOpen, videoModalOpen, imagePromptOpen, advisorOpen, onClose]);

  useEffect(() => {
    if (!open) return;
    const onWindowPaste = (e: ClipboardEvent) => {
      if (e.target === inputRef.current) return;
      if (advisorOpen || imagePromptOpen || videoModalOpen || musicModalOpen || codePopoverOpen) return;
      const activeEl = document.activeElement as HTMLElement | null;
      if (
        activeEl &&
        activeEl !== inputRef.current &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.tagName === 'SELECT' ||
          activeEl.isContentEditable)
      ) {
        return;
      }
      const clipboardData = e.clipboardData;
      if (!clipboardData) return;
      const imageFiles = extractClipboardImageFiles(clipboardData);
      if (imageFiles.length === 0) return;
      e.preventDefault();
      void appendClipboardImagesRef.current(imageFiles);
      inputRef.current?.focus();
    };
    window.addEventListener('paste', onWindowPaste);
    return () => window.removeEventListener('paste', onWindowPaste);
  }, [open, advisorOpen, imagePromptOpen, videoModalOpen, musicModalOpen, codePopoverOpen]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      streamAbortRef.current?.abort();
      if (speakingMsgIdRef.current) {
        stopTutorSpeech();
      }
    };
  }, []);

  if (!open) return null;

  const handleSelectTutorMode = (nextMode: TutorMode) => {
    playSoftTap();
    setTutorMode(nextMode);
    try {
      window.localStorage.setItem(TUTOR_MODE_STORAGE_KEY, nextMode);
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent(TUTOR_PREFS_EVENT));
  };

  const handleToggleWebSearch = () => {
    playSoftTap();
    setEnableWebSearch((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(TUTOR_WEB_SEARCH_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      window.dispatchEvent(new CustomEvent(TUTOR_PREFS_EVENT));
      return next;
    });
  };

  const updateOverlayForThread = (
    threadId: string,
    updater: (prevMsgs: ChatThreadMessage[]) => ChatThreadMessage[],
    shouldPersist = true
  ) => {
    const nextMap = updateTutorOverlayThread(threadId, updater, shouldPersist);
    setOverlayMessagesByThread(nextMap);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachError(null);
    const lowerName = file.name.toLowerCase();
    const isImage = file.type.startsWith('image/');
    const isPdf = file.type === 'application/pdf' || lowerName.endsWith('.pdf');
    const isTextCode =
      file.type.startsWith('text/') || TEXT_CODE_EXTS.some((ext) => lowerName.endsWith(ext));

    if (!isImage && !isPdf && !isTextCode) {
      setAttachError('Anh chọn ảnh, PDF hoặc tệp code (.cpp, .py, .js, .ts, .md, .txt) giúp em nhé.');
      e.target.value = '';
      return;
    }

    if (isTextCode) {
      if (file.size > 200 * 1024) {
        setAttachError('Tệp hơi dài (> 200KB), anh chọn tệp gọn dưới 40KB giúp em nhé.');
        e.target.value = '';
        return;
      }
      try {
        const textContent = await file.text();
        setAttachment({
          name: file.name,
          mimeType: file.type || 'text/plain',
          data: '',
          kind: 'text',
          textContent: textContent.slice(0, 40000),
        });
      } catch (err) {
        setAttachError(err instanceof Error ? err.message : 'Chưa đọc được tệp.');
      } finally {
        e.target.value = '';
      }
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setAttachError('Tệp hơi lớn (> 8MB), anh chọn tệp gọn hơn giúp em nhé.');
      e.target.value = '';
      return;
    }
    try {
      const parsed = await readFileAsBase64(file);
      setAttachment({
        name: parsed.name,
        mimeType: parsed.mimeType,
        data: parsed.base64,
        kind: isPdf ? 'pdf' : 'image',
      });
    } catch (err) {
      setAttachError(err instanceof Error ? err.message : 'Chưa đọc được tệp.');
    } finally {
      e.target.value = '';
    }
  };

  const handleToggleMic = () => {
    setVoiceNote(null);
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }
    const SpeechRec = getSpeechRecognitionConstructor();
    if (!SpeechRec) {
      setVoiceNote('Trình duyệt chưa hỗ trợ Web Speech API — anh gõ trực tiếp giúp em nhé.');
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = voiceLang;
      rec.interimResults = false;
      rec.continuous = false;
      rec.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const item = event.results[i];
          if (item && item[0]?.transcript) {
            transcript += item[0].transcript + ' ';
          }
        }
        const cleaned = transcript.trim();
        if (cleaned) {
          setDraft((prev) => (prev.trim() ? `${prev.trimEnd()} ${cleaned}` : cleaned));
          requestAnimationFrame(() => inputRef.current?.focus());
        }
      };
      rec.onerror = (ev) => {
        if (ev.error === 'not-allowed') {
          setVoiceNote('Trình duyệt chưa cấp quyền micro.');
        } else if (ev.error !== 'no-speech' && ev.error !== 'aborted') {
          setVoiceNote('Chưa nhận rõ giọng nói, anh thử lại nhé.');
        }
        setIsListening(false);
      };
      rec.onend = () => setIsListening(false);
      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setVoiceNote('Không khởi động được micro lúc này.');
      setIsListening(false);
    }
  };

  const handleToggleSpeakReply = (msgId: string, content: string) => {
    if (speakingMsgId === msgId) {
      stopTutorSpeech();
      setSpeakingMsgId(null);
      return;
    }
    setVoiceNote(null);
    setSpeakingMsgId(msgId);
    const ok = speakTutorReply(content, 'vi-VN', () => {
      setSpeakingMsgId((current) => (current === msgId ? null : current));
    });
    if (!ok) {
      setSpeakingMsgId(null);
      setVoiceNote('Trình duyệt chưa hỗ trợ đọc giọng nói (TTS) lúc này.');
    }
  };

  const handleInsertCode = () => {
    const trimmed = codeSnippet.trim();
    if (!trimmed) return;
    const fenced = `\`\`\`${codeLang}\n${trimmed}\n\`\`\``;
    setDraft((prev) => (prev.trim() ? `${prev.trimEnd()}\n\n${fenced}\n` : `${fenced}\n`));
    setCodeSnippet('');
    setCodePopoverOpen(false);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const appendClipboardImages = async (imageFiles: File[]) => {
    if (imageFiles.length === 0) return;

    setAttachError(null);
    const remainingSlots = MAX_PASTED_IMAGES - pastedImagesCountRef.current;
    if (remainingSlots <= 0) {
      setAttachError(`Anh có thể dán tối đa ${MAX_PASTED_IMAGES} ảnh chụp màn hình mỗi lượt nhé.`);
      return;
    }

    const toProcess = imageFiles.slice(0, remainingSlots);
    const parsedItems: PastedImageItem[] = [];

    for (let idx = 0; idx < toProcess.length; idx++) {
      const file = toProcess[idx];
      if (file.size > 8 * 1024 * 1024) {
        setAttachError('Ảnh chụp màn hình hơi lớn (> 8MB), anh cắt gọn lại giúp em nhé.');
        continue;
      }
      try {
        const parsed = await readFileAsBase64(file);
        const safeMime = normalizeClipboardImageMime(parsed.mimeType || file.type);
        const ext = (safeMime.split('/')[1] || 'png').replace('jpeg', 'jpg').replace(/[^a-z0-9]/gi, '');
        const cleanName =
          parsed.name && parsed.name !== 'image.png'
            ? parsed.name
            : `screenshot-${Date.now()}-${idx + 1}.${ext}`;
        parsedItems.push({
          id: createId('pimg'),
          name: cleanName,
          mimeType: safeMime,
          data: parsed.base64,
          previewUrl: `data:${safeMime};base64,${parsed.base64}`,
          sizeBytes: file.size,
        });
      } catch {
        setAttachError('Chưa đọc được ảnh vừa dán từ clipboard, anh thử dán lại nhé.');
      }
    }

    if (parsedItems.length > 0) {
      playSoftTap();
      setPastedImages((prev) => [...prev, ...parsedItems].slice(0, MAX_PASTED_IMAGES));
    }
  };
  appendClipboardImagesRef.current = appendClipboardImages;

  const handlePasteImages = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const clipboardData = e.clipboardData;
    if (!clipboardData) return;

    const imageFiles = extractClipboardImageFiles(clipboardData);
    if (imageFiles.length === 0) return;

    const plainText = clipboardData.getData('text/plain');
    if (!plainText) {
      e.preventDefault();
    }

    await appendClipboardImages(imageFiles);
  };

  const handleRemovePastedImage = (id: string) => {
    playSoftTap();
    setPastedImages((prev) => prev.filter((item) => item.id !== id));
    setRegionCaptureMeta((prev) => (prev && prev.id === id ? null : prev));
  };

  const handleStopStreaming = () => {
    playSoftTap();
    streamAbortRef.current?.abort();
  };

  const sendStreamingMessage = async (options: {
    text: string;
    attachment?: ChatAttachment;
    pastedList?: PastedImageItem[];
    regionMeta?: { id: string; sourceLabel: string; extractedText: string } | null;
    includeContext: boolean;
  }) => {
    if (isBusySending || sendingLockRef.current) return;
    sendingLockRef.current = true;
    const requestId = createId('req');
    activeRequestIdRef.current = requestId;
    const targetThreadId = activeThread.id;
    const contextInfo = options.includeContext ? activeContext : null;
    const activeAttachment = options.attachment;
    const activePasted = options.pastedList || [];
    const activeRegion = options.regionMeta || null;

    const userCreatedAt = nextMonotonicIso();
    const assistantCreatedAt = nextMonotonicIso();
    const timeLabel = new Date().toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const isImageAttachment = Boolean(
      activeAttachment &&
        (activeAttachment.kind === 'image' || activeAttachment.mimeType.startsWith('image/'))
    );

    const userMsg: ChatThreadMessage = {
      id: createId('msg'),
      role: 'user',
      content: options.text,
      timestamp: timeLabel,
      createdAt: userCreatedAt,
      contextLabel: contextInfo?.label,
      attachmentName: activeAttachment?.name,
      attachmentMimeType: activeAttachment?.mimeType,
      attachmentPreviewUrl:
        activeAttachment && isImageAttachment && activeAttachment.data
          ? `data:${activeAttachment.mimeType};base64,${activeAttachment.data}`
          : undefined,
      pastedImages:
        activePasted.length > 0 ? activePasted.map((img) => img.previewUrl) : undefined,
      regionCaptureSnippet: activeRegion
        ? {
            sourceLabel: activeRegion.sourceLabel,
            extractedText: activeRegion.extractedText,
          }
        : undefined,
      tutorMode,
    };

    const assistantMsgId = createId('msg');
    const initialAssistantMsg: ChatThreadMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: timeLabel,
      createdAt: assistantCreatedAt,
      tutorMode,
    };

    const priorHistory = displayMessages
      .filter((m) => !m.mediaKind && m.content.trim().length > 0)
      .slice(-8)
      .map((m) => ({
        role: m.role,
        content: m.content,
      }));

    updateOverlayForThread(
      targetThreadId,
      (prev) => [...prev, userMsg, initialAssistantMsg],
      true
    );

    setLocalSending(true);
    setStreamingMsgId(assistantMsgId);
    setLocalError(null);
    onClearError();
    playSendWhoosh();
    forcePinToBottom('auto');

    const controller = new AbortController();
    streamAbortRef.current = controller;
    let latestChunkText = '';
    let lastChunkFlushAt = 0;

    const flushChunkNow = (textToFlush: string) => {
      if (
        activeRequestIdRef.current !== requestId ||
        activeThreadIdRef.current !== targetThreadId
      ) {
        return;
      }
      lastChunkFlushAt = performance.now();
      updateOverlayForThread(
        targetThreadId,
        (prev) =>
          prev.map((m) =>
            m.id === assistantMsgId ? { ...m, content: textToFlush } : m
          ),
        false
      );
    };

    const messageForAI = activeRegion
      ? `${options.text}\n\n[Vùng anh vừa khoanh trên màn hình · ${activeRegion.sourceLabel}]:\n${activeRegion.extractedText || '(Xem ảnh chụp vùng khoanh đính kèm)'}`
      : options.text;

    try {
      const result = await streamTutorChat(
        {
          action: 'chat',
          message: messageForAI,
          noteTitle: contextInfo?.title || '',
          noteContent: contextInfo?.content || '',
          history: priorHistory,
          longTermMemory: memories.map((m) => m.text),
          userName: anh,
          companionName: em,
          model: aiModel,
          tutorMode,
          hintMode: tutorMode === 'socratic',
          enableWebSearch,
          attachments: activeAttachment
            ? [
                {
                  mimeType: activeAttachment.mimeType,
                  data: activeAttachment.data,
                  fileName: activeAttachment.name,
                  textContent: activeAttachment.textContent,
                },
              ]
            : undefined,
          pastedImages:
            activePasted.length > 0
              ? activePasted.map((img) => ({
                  mimeType: img.mimeType,
                  data: img.data,
                  name: img.name,
                }))
              : undefined,
        },
        {
          signal: controller.signal,
          onMeta: (meta) => {
            if (
              activeRequestIdRef.current !== requestId ||
              activeThreadIdRef.current !== targetThreadId
            ) {
              return;
            }
            updateOverlayForThread(
              targetThreadId,
              (prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? {
                        ...m,
                        usedModel: meta.usedModel || m.usedModel,
                        resolvedModel: meta.resolvedModel || m.resolvedModel,
                        routingReason: meta.routingReason ?? m.routingReason,
                        fallbackUsed: meta.fallbackUsed ?? m.fallbackUsed,
                        fallbackReason: meta.fallbackReason ?? m.fallbackReason,
                        fallbackNotice: meta.fallbackNotice ?? m.fallbackNotice,
                      }
                    : m
                ),
              false
            );
          },
          onChunk: (_delta, fullText) => {
            if (
              activeRequestIdRef.current !== requestId ||
              activeThreadIdRef.current !== targetThreadId
            ) {
              return;
            }
            latestChunkText = fullText;
            const elapsed = performance.now() - lastChunkFlushAt;
            if (elapsed >= 40) {
              if (chunkFlushTimerRef.current !== null) {
                window.clearTimeout(chunkFlushTimerRef.current);
                chunkFlushTimerRef.current = null;
              }
              flushChunkNow(latestChunkText);
            } else if (chunkFlushTimerRef.current === null) {
              chunkFlushTimerRef.current = window.setTimeout(() => {
                chunkFlushTimerRef.current = null;
                flushChunkNow(latestChunkText);
              }, Math.max(8, 40 - elapsed));
            }
          },
          onSources: (sources) => {
            if (
              activeRequestIdRef.current !== requestId ||
              activeThreadIdRef.current !== targetThreadId
            ) {
              return;
            }
            updateOverlayForThread(
              targetThreadId,
              (prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId ? { ...m, sources } : m
                ),
              false
            );
          },
        }
      );

      if (chunkFlushTimerRef.current !== null) {
        window.clearTimeout(chunkFlushTimerRef.current);
        chunkFlushTimerRef.current = null;
      }
      if (
        activeRequestIdRef.current !== requestId ||
        activeThreadIdRef.current !== targetThreadId
      ) {
        return;
      }

      const doneTime = new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });

      updateOverlayForThread(
        targetThreadId,
        (prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  content: result.reply || result.text || m.content,
                  timestamp: doneTime,
                  usedModel: result.usedModel || m.usedModel,
                  resolvedModel: result.resolvedModel || m.resolvedModel,
                  routingReason: result.routingReason ?? m.routingReason,
                  sources:
                    result.sources && result.sources.length > 0
                      ? result.sources
                      : m.sources,
                  fallbackUsed: result.fallbackUsed ?? m.fallbackUsed,
                  fallbackReason: result.fallbackReason ?? m.fallbackReason,
                  fallbackNotice: result.fallbackNotice ?? m.fallbackNotice,
                }
              : m
          ),
        true
      );
      playReceiveChime();
    } catch (err) {
      const isAbort =
        controller.signal.aborted ||
        (err instanceof DOMException && err.name === 'AbortError');
      if (isAbort) {
        updateOverlayForThread(
          targetThreadId,
          (prev) =>
            prev.filter((m) => !(m.id === assistantMsgId && !m.content.trim())),
          true
        );
      } else {
        updateOverlayForThread(
          targetThreadId,
          (prev) =>
            prev.filter((m) => !(m.id === assistantMsgId && !m.content.trim())),
          true
        );
        setLocalError(
          err instanceof Error
            ? err.message
            : `${em} chưa kết nối được AI lúc này, ${anhLower} thử gửi lại nhé.`
        );
      }
    } finally {
      if (chunkFlushTimerRef.current !== null) {
        window.clearTimeout(chunkFlushTimerRef.current);
        chunkFlushTimerRef.current = null;
      }
      if (streamAbortRef.current === controller) {
        streamAbortRef.current = null;
      }
      if (activeRequestIdRef.current === requestId) {
        activeRequestIdRef.current = null;
      }
      sendingLockRef.current = false;
      setLocalSending(false);
      setStreamingMsgId((cur) => (cur === assistantMsgId ? null : cur));
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isBusySending || sendingLockRef.current) return;
    const cleanText = draft.trim();
    if (!cleanText && !attachment && pastedImages.length === 0 && !regionCaptureMeta) return;
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
    }
    onClearError();
    setLocalError(null);
    const fallbackAttachMsg = regionCaptureMeta
      ? 'Em giải thích chi tiết vùng anh vừa khoanh này giúp anh nhé ✨'
      : pastedImages.length > 0 && !attachment
        ? `Em xem giúp anh ${pastedImages.length > 1 ? `${pastedImages.length} ảnh chụp màn hình` : 'ảnh chụp màn hình'} này nhé ✨`
        : attachment?.kind === 'text'
          ? `Em xem giúp anh tệp ${attachment.name} này nhé ✨`
          : attachment?.kind === 'pdf'
            ? `Em tóm tắt giúp anh tài liệu PDF ${attachment.name} nhé ✨`
            : 'Em xem giúp anh ảnh bài học này nhé ✨';

    const currentAttachment = attachment || undefined;
    const currentPasted = [...pastedImages];
    const currentRegion = regionCaptureMeta;

    setDraft('');
    setAttachment(null);
    setPastedImages([]);
    setRegionCaptureMeta(null);
    setAttachError(null);

    void sendStreamingMessage({
      text: cleanText || fallbackAttachMsg,
      attachment: currentAttachment,
      pastedList: currentPasted,
      regionMeta: currentRegion,
      includeContext: Boolean(activeContext),
    });
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const threadDomainForSave: DomainId =
    activeThread.domain === 'general' ? activeContext?.domain || 'it' : activeThread.domain;

  const buildDefaultIllustrationPrompt = (): string => {
    const cleanDraft = draft.trim();
    if (cleanDraft) return cleanDraft;
    if (activeContext?.title) {
      return `Vẽ sơ đồ minh họa trực quan về: ${activeContext.title}`;
    }
    const lastMessage = displayMessages[displayMessages.length - 1];
    if (lastMessage?.content) {
      const compactSnippet = lastMessage.content
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/[#>*`]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 220);
      if (compactSnippet) return compactSnippet;
    }
    if (
      activeThread.title &&
      !activeThread.title.toLowerCase().includes('cuộc trò chuyện mới')
    ) {
      return activeThread.title;
    }
    return '';
  };

  const handleGenerateIllustration = async (
    customPrompt?: string,
    displayTopicOverride?: string,
    options?: IllustrateOptions
  ) => {
    if (illustrating) return;
    setIllustrateError(null);
    onClearError();

    const lastMessage = displayMessages[displayMessages.length - 1];
    const cleanCustom = (customPrompt || '').trim();
    const cleanDraft = draft.trim();
    const rawTopic =
      cleanCustom ||
      cleanDraft ||
      (activeContext ? `${activeContext.title}\n${activeContext.content.slice(0, 500)}` : '') ||
      (lastMessage ? lastMessage.content.slice(0, 600) : '') ||
      (activeThread.title && !activeThread.title.toLowerCase().includes('cuộc trò chuyện mới')
        ? activeThread.title
        : '');

    if (!rawTopic.trim()) {
      setIllustrateError(`Anh nhập chủ đề vào ô mô tả để ${emLower} vẽ ảnh minh họa nhé 🎨`);
      return;
    }

    const displayTopic =
      (displayTopicOverride || '').trim().slice(0, 80) ||
      cleanDraft.slice(0, 80) ||
      activeContext?.title ||
      (lastMessage ? lastMessage.content.slice(0, 70) : activeThread.title) ||
      'Minh họa học tập';
    const targetThreadId = activeThread.id;

    setIllustrating(true);
    try {
      const result = await illustrateConcept(
        rawTopic,
        activeContext?.title || activeThread.title,
        {
          userName: anh,
          companionName: em,
          model: aiModel,
        },
        options
      );
      const now = nextMonotonicIso();
      const timeLabel = new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const itemId = `ill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const firstVersion: GeneratedImageVersion = {
        id: `imgv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        imageUrl: result.imageUrl,
        caption: result.caption,
        model: result.model || 'gemini-nano-banana-3',
        modelUsed: result.modelUsed || result.model || 'gemini-nano-banana-3',
        prompt: rawTopic,
        userPrompt: displayTopic,
        aspectRatio: result.aspectRatio || options?.aspectRatio || '16:9',
        tone: result.tone || options?.tone || 'light',
        resolution: result.resolution || options?.resolution || '1K',
        outputFormat: result.outputFormat || options?.outputFormat || 'png',
        transparentBg: result.transparentBg ?? options?.transparentBg,
        editMode: result.editMode || options?.editMode,
        hexPalette: result.hexPalette || options?.hexPalette,
        svgContent: result.svgContent,
        layers: result.layers,
        createdAt: now,
      };
      const illustrationMsg: ChatThreadMessage = {
        id: itemId,
        role: 'assistant',
        content: result.caption || `Ảnh minh họa: ${displayTopic}`,
        timestamp: timeLabel,
        createdAt: now,
        mediaKind: 'illustration',
        illustrationData: {
          id: itemId,
          topic: displayTopic,
          versions: [firstVersion],
          activeIndex: 0,
          createdAt: now,
          savedVersionIds: [],
        },
      };
      updateOverlayForThread(targetThreadId, (prev) => [...prev, illustrationMsg], true);
      void saveIllustrationRecord({
        id: itemId,
        title: displayTopic,
        source: 'drawer',
        sourceLabel: activeContext?.title
          ? `Hỏi nhanh · ${activeContext.title}`
          : `Hỏi nhanh · ${activeThread.title || 'Trò chuyện'}`,
        activeVersionIndex: 0,
        versions: [firstVersion],
        createdAt: now,
        updatedAt: now,
      });
      playReceiveChime();
    } catch (err) {
      setIllustrateError(
        err instanceof Error
          ? err.message
          : `${em} chưa vẽ được ảnh minh họa lúc này, ${anhLower} thử lại sau nhé 💛`
      );
    } finally {
      setIllustrating(false);
    }
  };

  const handleReviseIllustration = async (
    threadId: string,
    itemId: string,
    feedback: string,
    baseVersion: GeneratedImageVersion,
    reviseOptions?: { editMode?: ImageEditMode }
  ) => {
    updateOverlayForThread(
      threadId,
      (prev) =>
        prev.map((m) =>
          m.id === itemId && m.illustrationData
            ? {
                ...m,
                illustrationData: {
                  ...m.illustrationData,
                  revising: true,
                  revisionError: null,
                },
              }
            : m
        ),
      false
    );
    try {
      const editMode = reviseOptions?.editMode;
      const canSendBaseRaster =
        Boolean(baseVersion.imageUrl?.startsWith('data:image/')) && !isSvgAsset(baseVersion);
      const effectiveOutputFormat =
        editMode === 'cutout' ? 'png' : baseVersion.outputFormat || 'png';
      const result = await illustrateConcept(
        baseVersion.prompt,
        activeContext?.title || activeThread.title,
        {
          userName: anh,
          companionName: em,
          model: aiModel,
        },
        {
          aspectRatio: baseVersion.aspectRatio || '16:9',
          tone: baseVersion.tone || 'light',
          resolution: baseVersion.resolution || '1K',
          outputFormat: effectiveOutputFormat,
          transparentBg: editMode === 'cutout' ? true : baseVersion.transparentBg,
          editMode,
          hexPalette: baseVersion.hexPalette,
          baseImageBase64: canSendBaseRaster ? baseVersion.imageUrl : undefined,
          feedback,
          previousPrompt: baseVersion.prompt,
        }
      );
      const now = nextMonotonicIso();
      const nextVersion: GeneratedImageVersion = {
        id: `imgv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        imageUrl: result.imageUrl,
        caption: result.caption,
        model: result.model || 'gemini-nano-banana-3',
        modelUsed: result.modelUsed || result.model || 'gemini-nano-banana-3',
        prompt: baseVersion.prompt,
        userPrompt: baseVersion.userPrompt,
        aspectRatio: result.aspectRatio || baseVersion.aspectRatio || '16:9',
        tone: result.tone || baseVersion.tone || 'light',
        resolution: result.resolution || baseVersion.resolution || '1K',
        outputFormat: result.outputFormat || effectiveOutputFormat,
        transparentBg:
          result.transparentBg ?? (editMode === 'cutout' ? true : baseVersion.transparentBg),
        editMode: result.editMode || editMode,
        hexPalette: result.hexPalette || baseVersion.hexPalette,
        svgContent: result.svgContent,
        layers: result.layers,
        feedback,
        createdAt: now,
      };
      const existingItem = (getTutorOverlaySnapshot()[threadId] || []).find(
        (m) => m.id === itemId
      )?.illustrationData;
      const nextVersions = existingItem
        ? [...existingItem.versions, nextVersion]
        : [baseVersion, nextVersion];
      const nextActiveIndex = nextVersions.length - 1;
      const targetThread = threads.find((t) => t.id === threadId) || activeThread;
      updateOverlayForThread(
        threadId,
        (prev) =>
          prev.map((m) => {
            if (m.id !== itemId || !m.illustrationData) return m;
            const updatedVersions = [...m.illustrationData.versions, nextVersion];
            return {
              ...m,
              content: nextVersion.caption || m.content,
              illustrationData: {
                ...m.illustrationData,
                versions: updatedVersions,
                activeIndex: updatedVersions.length - 1,
                revising: false,
                revisionError: null,
              },
            };
          }),
        true
      );
      void saveIllustrationRecord({
        id: itemId,
        title: existingItem?.topic || baseVersion.userPrompt || 'Minh họa học tập',
        source: 'drawer',
        sourceLabel: activeContext?.title
          ? `Hỏi nhanh · ${activeContext.title}`
          : `Hỏi nhanh · ${targetThread?.title || 'Trò chuyện'}`,
        activeVersionIndex: nextActiveIndex,
        versions: nextVersions,
        createdAt: existingItem?.createdAt || now,
        updatedAt: now,
      });
      playReceiveChime();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : `${em} chưa vẽ lại được theo góp ý lúc này, ${anhLower} thử lại nhé 💛`;
      updateOverlayForThread(
        threadId,
        (prev) =>
          prev.map((m) =>
            m.id === itemId && m.illustrationData
              ? {
                  ...m,
                  illustrationData: {
                    ...m.illustrationData,
                    revising: false,
                    revisionError: msg,
                  },
                }
              : m
          ),
        false
      );
    }
  };

  const handleSaveIllustrationToNote = (
    itemId: string,
    topic: string,
    version: GeneratedImageVersion
  ) => {
    const safeAlt = (version.caption || topic || 'Ảnh minh họa học tập')
      .replace(/[\r\n]+/g, ' ')
      .replace(/\[/g, '(')
      .replace(/\]/g, ')')
      .trim()
      .slice(0, 140);
    const md = `### Ảnh minh họa: ${topic}\n\n![${safeAlt}](${version.imageUrl})\n\n> ${version.caption}`;
    onSaveReplyToNote(md, `Ảnh minh họa: ${topic}`, threadDomainForSave);
    updateOverlayForThread(
      activeThread.id,
      (prev) =>
        prev.map((m) =>
          m.id === itemId && m.illustrationData
            ? {
                ...m,
                illustrationData: {
                  ...m.illustrationData,
                  savedVersionIds: Array.from(
                    new Set([...(m.illustrationData.savedVersionIds || []), version.id])
                  ),
                },
              }
            : m
        ),
      true
    );
  };

  const buildDefaultVideoPrompt = (): string => {
    const cleanDraft = draft.trim();
    if (cleanDraft) return cleanDraft;
    if (activeContext?.title) {
      return `Video minh họa trực quan kiến thức về: ${activeContext.title}`;
    }
    return '';
  };

  const handleGenerateMusic = async (payload: MusicStudioSubmitPayload) => {
    if (generatingMusic) return;
    setMusicError(null);
    onClearError();

    const cleanPrompt = payload.prompt.trim();
    if (!cleanPrompt) {
      setMusicError(`Anh nhập mô tả phong cách nhạc để ${emLower} sáng tác bằng Google Lyria 4 nhé 🎵`);
      return;
    }

    const targetThreadId = activeThread.id;
    setGeneratingMusic(true);
    try {
      const result = await generateAIMusic({
        prompt: cleanPrompt,
        mode: payload.mode,
        instrumentalOnly: payload.instrumentalOnly,
        title: payload.title,
      });

      const savedTrack = await saveMusicTrack({
        title: payload.title,
        prompt: cleanPrompt,
        mode: result.mode,
        model: result.model,
        instrumentalOnly: payload.instrumentalOnly,
        audioBase64: result.audioBase64,
        mimeType: result.mimeType,
        description: result.description,
        interactionId: result.interactionId,
        source: 'tutor',
      });

      const now = nextMonotonicIso();
      const timeLabel = new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const musicMsg: ChatThreadMessage = {
        id: `mus-${savedTrack.id}`,
        role: 'assistant',
        content: `Nhạc AI: ${savedTrack.title}`,
        timestamp: timeLabel,
        createdAt: now,
        mediaKind: 'music',
        musicData: savedTrack,
      };
      updateOverlayForThread(targetThreadId, (prev) => [...prev, musicMsg], true);
      playReceiveChime();
    } catch (err) {
      setMusicError(
        err instanceof Error
          ? err.message
          : `${em} chưa thể sáng tác nhạc bằng Lyria 4 lúc này. Anh thử lại sau vài giây nhé 🎵`
      );
    } finally {
      setGeneratingMusic(false);
    }
  };

  const handleGenerateVideo = async (payload: VideoStudioSubmitPayload) => {
    if (generatingVideo) return;
    setVideoError(null);
    onClearError();

    const cleanPrompt = payload.prompt.trim();
    if (!cleanPrompt) {
      setVideoError(`Anh nhập mô tả cảnh quay để ${emLower} tạo video bằng Gemini Omni 1.2 Flash nhé 🎬`);
      return;
    }

    const displayTopic = cleanPrompt.slice(0, 80) || activeThread.title || 'Video học tập AI';
    const targetThreadId = activeThread.id;

    setGeneratingVideo(true);
    try {
      const result = await generateAIVideo({
        prompt: cleanPrompt,
        aspectRatio: payload.aspectRatio,
        resolution: payload.resolution,
        durationSeconds: payload.durationSeconds,
      });

      const now = nextMonotonicIso();
      const timeLabel = new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const itemId = `vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const firstVersion: GeneratedVideoVersion = {
        id: `vidv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        videoUrl: result.videoUrl,
        interactionId: result.interactionId,
        model: result.model || 'gemini-omni-1.2-flash',
        prompt: cleanPrompt,
        duration: result.duration,
        durationSeconds: result.durationSeconds,
        resolution: result.resolution,
        aspectRatio: result.aspectRatio,
        createdAt: now,
      };

      const videoMsg: ChatThreadMessage = {
        id: itemId,
        role: 'assistant',
        content: `Video AI: ${displayTopic}`,
        timestamp: timeLabel,
        createdAt: now,
        mediaKind: 'video',
        videoData: {
          id: itemId,
          topic: displayTopic,
          versions: [firstVersion],
          activeIndex: 0,
          createdAt: now,
        },
      };
      updateOverlayForThread(targetThreadId, (prev) => [...prev, videoMsg], true);

      void saveVideoRecord({
        id: itemId,
        title: displayTopic,
        source: 'drawer',
        sourceLabel: activeContext?.title
          ? `Hỏi nhanh · ${activeContext.title}`
          : `Hỏi nhanh · ${activeThread.title || 'Trò chuyện'}`,
        activeVersionIndex: 0,
        versions: [firstVersion],
        createdAt: now,
        updatedAt: now,
      });
      playReceiveChime();
    } catch (err) {
      setVideoError(
        err instanceof Error
          ? err.message
          : `${em} chưa tạo được video bằng Gemini Omni 1.2 Flash lúc này, ${anhLower} thử lại nhé 🎬`
      );
    } finally {
      setGeneratingVideo(false);
    }
  };

  const handleReviseVideo = async (
    threadId: string,
    itemId: string,
    feedback: string,
    baseVersion: GeneratedVideoVersion
  ) => {
    updateOverlayForThread(
      threadId,
      (prev) =>
        prev.map((m) =>
          m.id === itemId && m.videoData
            ? {
                ...m,
                videoData: {
                  ...m.videoData,
                  revising: true,
                  revisionError: null,
                },
              }
            : m
        ),
      false
    );

    try {
      const revisionPrompt = baseVersion.interactionId
        ? feedback
        : `${baseVersion.prompt}\n\nChỉnh sửa theo góp ý: ${feedback}`;

      const result = await generateAIVideo({
        prompt: revisionPrompt,
        aspectRatio: baseVersion.aspectRatio,
        resolution: baseVersion.resolution,
        durationSeconds: baseVersion.durationSeconds,
        previousInteractionId: baseVersion.interactionId,
      });

      const now = nextMonotonicIso();
      const nextVersion: GeneratedVideoVersion = {
        id: `vidv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        videoUrl: result.videoUrl,
        interactionId: result.interactionId,
        model: result.model || 'gemini-omni-1.2-flash',
        prompt: baseVersion.prompt,
        duration: result.duration,
        durationSeconds: result.durationSeconds,
        resolution: result.resolution,
        aspectRatio: result.aspectRatio,
        feedback,
        createdAt: now,
      };

      const existingItem = (getTutorOverlaySnapshot()[threadId] || []).find(
        (m) => m.id === itemId
      )?.videoData;
      const nextVersions = existingItem
        ? [...existingItem.versions, nextVersion]
        : [baseVersion, nextVersion];
      const nextActiveIndex = nextVersions.length - 1;
      const targetThread = threads.find((t) => t.id === threadId) || activeThread;

      updateOverlayForThread(
        threadId,
        (prev) =>
          prev.map((m) => {
            if (m.id !== itemId || !m.videoData) return m;
            const updatedVersions = [...m.videoData.versions, nextVersion];
            return {
              ...m,
              videoData: {
                ...m.videoData,
                versions: updatedVersions,
                activeIndex: updatedVersions.length - 1,
                revising: false,
                revisionError: null,
              },
            };
          }),
        true
      );

      void saveVideoRecord({
        id: itemId,
        title: existingItem?.topic || baseVersion.prompt.slice(0, 80) || 'Video học tập AI',
        source: 'drawer',
        sourceLabel: activeContext?.title
          ? `Hỏi nhanh · ${activeContext.title}`
          : `Hỏi nhanh · ${targetThread?.title || 'Trò chuyện'}`,
        activeVersionIndex: nextActiveIndex,
        versions: nextVersions,
        createdAt: existingItem?.createdAt || now,
        updatedAt: now,
      });
      playReceiveChime();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : `${em} chưa sửa được video theo góp ý lúc này, ${anhLower} thử lại nhé 🎬`;
      updateOverlayForThread(
        threadId,
        (prev) =>
          prev.map((m) =>
            m.id === itemId && m.videoData
              ? {
                  ...m,
                  videoData: {
                    ...m.videoData,
                    revising: false,
                    revisionError: msg,
                  },
                }
              : m
          ),
        false
      );
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[100] flex justify-end overscroll-contain ${
        hiddenWhileCapturing ? 'hidden' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={`Hỏi ${em} mọi lúc`}
      data-media-sync-state={mediaSyncStatus.state}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-[2px] transition-opacity overscroll-contain"
        onClick={() => {
          playSoftTap();
          onClose();
        }}
      />

      {/* Slide-over Panel */}
      <aside
        className={`drawer-slide-in relative z-10 h-full overflow-hidden overscroll-contain bg-[#FAF9F6] dark:bg-[#141312] border-l border-[#E6E2DA] dark:border-[#2D2B28] shadow-2xl flex flex-col transition-[width] duration-200 ${
          drawerExpanded ? 'w-full sm:w-[680px] max-w-[96vw]' : 'w-full sm:w-[500px] md:w-[520px]'
        }`}
      >
        {/* Drawer Header — compact calm 1-row chrome */}
        <header className="px-3.5 py-2.5 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <img
              src="/em-avatar.jpg"
              alt={em}
              className="w-7 h-7 rounded-full object-cover ring-1 ring-amber-400/70 shadow-xs shrink-0"
            />
            <h2 className="text-sm font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
              {em}
            </h2>
            {aiStatus?.reachable === false && (
              <button
                type="button"
                onClick={onRefreshAIStatus}
                className="inline-flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-300 font-medium hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                title="Nhấn để thử kết nối lại máy chủ AI"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                <span>Ngoại tuyến</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <AIModelPicker
              value={aiModel}
              onChange={onChangeAiModel}
              onOpenAdvisor={() => setAdvisorOpen(true)}
              aiStatus={aiStatus}
              size="sm"
              align="right"
              ariaLabel={`Chọn model AI (${activeModelTitle})`}
            />

            {onAddMemory && (
              <button
                type="button"
                onClick={() => setMemoryOpen((v) => !v)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  memoryOpen
                    ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                    : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EAE6DE] dark:hover:bg-[#24221F]'
                }`}
                title={`Trí nhớ dài hạn (${memories.length})`}
                aria-label="Trí nhớ dài hạn"
              >
                <Brain className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Nhớ ({memories.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                playSoftTap();
                setDrawerExpanded((prev) => {
                  const next = !prev;
                  try {
                    window.localStorage.setItem(TUTOR_EXPANDED_STORAGE_KEY, String(next));
                  } catch {
                    // Ignore storage write errors
                  }
                  window.dispatchEvent(new CustomEvent(TUTOR_PREFS_EVENT));
                  return next;
                });
              }}
              aria-pressed={drawerExpanded}
              className={`hidden sm:inline-flex p-1.5 rounded-lg border transition-all cursor-pointer ${
                drawerExpanded
                  ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                  : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
              }`}
              title={
                drawerExpanded
                  ? 'Thu gọn khung (520px · tự động lưu)'
                  : 'Mở rộng khung đọc code/toán (680px · tự động lưu)'
              }
              aria-label={drawerExpanded ? 'Thu gọn khung Hỏi Em' : 'Mở rộng khung Hỏi Em'}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                playSoftTap();
                onExpandFullPage();
              }}
              className="p-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] active:scale-[0.98] transition-all cursor-pointer"
              title="Mở giao diện Hỏi Em toàn màn hình"
              aria-label="Mở toàn màn hình"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                playSoftTap();
                onClose();
              }}
              className="p-1.5 rounded-lg text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] active:scale-[0.98] transition-all cursor-pointer"
              aria-label="Đóng cửa sổ"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Thread Switcher & Slim Context Chip */}
        <div className="px-3.5 py-2 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE]/80 dark:bg-[#181715] space-y-1.5 shrink-0">
          <div className="flex items-center gap-1.5">
            <select
              value={activeThread.id}
              onChange={(e) => onSelectThread(e.target.value)}
              aria-label="Chọn cuộc trò chuyện"
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none truncate"
            >
              {threads.map((t) => {
                const extra = overlayMessagesByThread[t.id] || [];
                const seenIds = new Set(t.messages.map((m) => m.id));
                const totalCount =
                  t.messages.length + extra.filter((m) => !seenIds.has(m.id)).length;
                return (
                  <option key={t.id} value={t.id}>
                    {t.title} ({totalCount})
                  </option>
                );
              })}
            </select>
            <button
              type="button"
              onClick={() => onCreateNewThread(detectedContext?.domain || 'it')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EFECE6] dark:hover:bg-[#24221F] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Mới</span>
            </button>
          </div>

          {activeContext ? (
            <div className="flex items-center justify-between gap-2 px-2 py-1 rounded-md border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/70 dark:bg-amber-950/25 text-[11px] text-amber-900 dark:text-amber-200">
              <span className="truncate">
                Ngữ cảnh: <strong>{activeContext.label}</strong>
              </span>
              <button
                type="button"
                onClick={onDismissContext}
                className="p-0.5 rounded hover:bg-amber-200/50 dark:hover:bg-amber-800/40 shrink-0 cursor-pointer"
                title="Gỡ ngữ cảnh trang hiện tại"
                aria-label="Gỡ ngữ cảnh"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : detectedContext ? (
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#6B655E] dark:text-[#9B958C]">
              <span className="truncate">Đã gỡ ngữ cảnh trang.</span>
              <button
                type="button"
                onClick={onRestoreContext}
                className="inline-flex items-center gap-1 underline underline-offset-2 text-[#1C1917] dark:text-[#F2EFE9] shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Kèm lại ({detectedContext.label})</span>
              </button>
            </div>
          ) : null}
        </div>

        {/* Collapsible Long-Term Memory Panel inside Drawer */}
        {memoryOpen && onAddMemory && (
          <div className="px-4 py-3 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#181715] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5">
                <Brain className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Trí nhớ dài hạn ({memories.length})</span>
              </span>
              <button
                type="button"
                onClick={() => setMemoryOpen(false)}
                className="text-[11px] text-[#6B655E] hover:underline cursor-pointer"
              >
                Thu gọn
              </button>
            </div>
            <div className="space-y-1 max-h-36 overflow-y-auto overscroll-contain">
              {memories.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[11px]"
                >
                  {editingMemId === item.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (editingMemText.trim()) onUpdateMemory?.(item.id, editingMemText.trim());
                        setEditingMemId(null);
                      }}
                      className="flex-1 flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        autoFocus
                        value={editingMemText}
                        onChange={(e) => setEditingMemText(e.target.value)}
                        className="flex-1 px-2 py-0.5 rounded border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312]"
                      />
                      <button type="submit" className="underline font-medium cursor-pointer">
                        Lưu
                      </button>
                    </form>
                  ) : (
                    <>
                      <span className="flex-1 truncate text-[#1C1917] dark:text-[#F2EFE9]">
                        • {item.text}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMemId(item.id);
                            setEditingMemText(item.text);
                          }}
                          className="p-0.5 text-[#6B655E] hover:text-[#1C1917] cursor-pointer"
                          aria-label="Sửa"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMemory?.(item.id)}
                          className="p-0.5 text-[#6B655E] hover:text-red-600 cursor-pointer"
                          aria-label="Xóa"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newMemoryText.trim()) return;
                onAddMemory(newMemoryText.trim());
                setNewMemoryText('');
              }}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                value={newMemoryText}
                onChange={(e) => setNewMemoryText(e.target.value)}
                placeholder="Thêm ghi nhớ mới cho Em..."
                className="flex-1 px-2.5 py-1 text-[11px] rounded border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]"
              />
              <button
                type="submit"
                disabled={!newMemoryText.trim()}
                className="px-2.5 py-1 rounded bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-[11px] font-medium disabled:opacity-40 cursor-pointer"
              >
                Thêm
              </button>
            </form>
          </div>
        )}

        {/* Messages Stream + Smart Floating Scroll-to-Bottom Pill */}
        <div className="relative flex-1 min-h-0 flex flex-col">
          <div
            ref={messagesContainerRef}
            tabIndex={-1}
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 focus:outline-none"
          >
            <div ref={messagesContentRef} className="space-y-4">
              {displayMessages.length === 0 && (
            <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] shadow-[0_1px_2px_rgba(28,25,23,0.04)] space-y-3">
              <div className="flex items-center gap-3">
                <div className="relative shrink-0">
                  <img
                    src="/em-avatar.jpg"
                    alt={em}
                    className="w-12 h-12 rounded-full object-cover ring-2 ring-amber-300/80 dark:ring-amber-500/60 shadow-sm"
                  />
                  <span
                    className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-[#FFFFFF] dark:ring-[#1C1B19]"
                    aria-hidden="true"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    {em} đang nghe đây {anhLower} ơi ☕✨
                  </p>
                  <p className="text-[11px] text-amber-700 dark:text-amber-300">
                    Gia sư riêng đồng hành cùng {anhLower}
                  </p>
                </div>
              </div>
              <p className="text-xs text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
                {activeContext
                  ? `${em} đang thấy anh mở “${activeContext.title}”. Anh cứ hỏi thẳng chỗ đang vướng, dán ảnh chụp màn hình (Ctrl+V) hoặc gửi tệp code nhé 💛`
                  : `Anh có thể hỏi ${emLower} bất kỳ lúc nào mà không cần rời trang đang học — giải thích khái niệm, soi lỗi code hay dán ảnh chụp màn hình đều được ạ.`}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  disabled={isBusySending}
                  onClick={() =>
                    void sendStreamingMessage({
                      text: activeContext
                        ? `Giải thích thật dễ hiểu trọng tâm của "${activeContext.title}" giúp anh nhé ✨`
                        : 'Giải thích một khái niệm lập trình quan trọng theo cách trực quan giúp anh nhé ✨',
                      includeContext: Boolean(activeContext),
                    })
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EFECE6] dark:hover:bg-[#24221F] disabled:opacity-50 cursor-pointer"
                >
                  Giải thích dễ hiểu ✨
                </button>
                <button
                  type="button"
                  disabled={isBusySending}
                  onClick={() =>
                    void sendStreamingMessage({
                      text: activeContext
                        ? `Cho anh 3 câu hỏi tự kiểm tra để chắc chắn hiểu "${activeContext.title}" nhé 📖`
                        : 'Kiểm tra nhanh giúp anh 3 câu hỏi lập trình cốt lõi nhé 📖',
                      includeContext: Boolean(activeContext),
                    })
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EFECE6] dark:hover:bg-[#24221F] disabled:opacity-50 cursor-pointer"
                >
                  Kiểm tra hiểu bài 📖
                </button>
                <button
                  type="button"
                  onClick={() => setCodePopoverOpen(true)}
                  className="px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EFECE6] dark:hover:bg-[#24221F] cursor-pointer"
                >
                  Dán code nhờ Em sửa 💻
                </button>
              </div>
            </div>
          )}

          {displayMessages.map((msg, idx) => {
            if (msg.mediaKind === 'illustration' && msg.illustrationData) {
              const item = msg.illustrationData;
              const currentVer = item.versions[item.activeIndex] || item.versions[0];
              const isSavedCurrent = currentVer
                ? Boolean(item.savedVersionIds?.includes(currentVer.id))
                : false;
              return (
                <div key={msg.id} className="flex flex-col items-start">
                  <InteractiveGeneratedImage
                    title={`Ảnh minh họa: ${item.topic}`}
                    titleHint={item.topic}
                    versions={item.versions}
                    activeVersionIndex={item.activeIndex}
                    onSelectVersion={(verIdx) =>
                      updateOverlayForThread(
                        activeThread.id,
                        (prev) =>
                          prev.map((m) =>
                            m.id === msg.id && m.illustrationData
                              ? {
                                  ...m,
                                  illustrationData: {
                                    ...m.illustrationData,
                                    activeIndex: verIdx,
                                  },
                                }
                              : m
                          ),
                        true
                      )
                    }
                    onRevise={(feedback, baseVersion, reviseOptions) =>
                      handleReviseIllustration(
                        activeThread.id,
                        msg.id,
                        feedback,
                        baseVersion,
                        reviseOptions
                      )
                    }
                    onUpdateSvgContent={(versionId, nextSvg, nextDataUrl) => {
                      const nextVersions = item.versions.map((v) =>
                        v.id === versionId
                          ? { ...v, svgContent: nextSvg, imageUrl: nextDataUrl, outputFormat: 'svg' as const }
                          : v
                      );
                      updateOverlayForThread(
                        activeThread.id,
                        (prev) =>
                          prev.map((m) =>
                            m.id === msg.id && m.illustrationData
                              ? {
                                  ...m,
                                  illustrationData: {
                                    ...m.illustrationData,
                                    versions: nextVersions,
                                  },
                                }
                              : m
                          ),
                        true
                      );
                      void saveIllustrationRecord({
                        id: item.id,
                        title: item.topic,
                        source: 'drawer',
                        sourceLabel: activeContext?.title
                          ? `Hỏi nhanh · ${activeContext.title}`
                          : `Hỏi nhanh · ${activeThread.title || 'Trò chuyện'}`,
                        activeVersionIndex: item.activeIndex,
                        versions: nextVersions,
                        createdAt: item.createdAt || new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                      });
                    }}
                    revising={Boolean(item.revising)}
                    revisionError={item.revisionError || null}
                    onClearRevisionError={() =>
                      updateOverlayForThread(
                        activeThread.id,
                        (prev) =>
                          prev.map((m) =>
                            m.id === msg.id && m.illustrationData
                              ? {
                                  ...m,
                                  illustrationData: {
                                    ...m.illustrationData,
                                    revisionError: null,
                                  },
                                }
                              : m
                          ),
                        false
                      )
                    }
                    onSaveToNote={(ver) => handleSaveIllustrationToNote(msg.id, item.topic, ver)}
                    saved={isSavedCurrent}
                    savedLabel="Đã lưu ✓"
                    onClose={() =>
                      updateOverlayForThread(
                        activeThread.id,
                        (prev) => prev.filter((m) => m.id !== msg.id),
                        true
                      )
                    }
                    accent="amber"
                    userName={anh}
                    companionName={em}
                    maxImageHeightClass="max-h-72"
                  />
                </div>
              );
            }

            if (msg.mediaKind === 'video' && msg.videoData) {
              const item = msg.videoData;
              return (
                <div key={msg.id} className="flex flex-col items-start">
                  <InteractiveGeneratedVideo
                    title={`Video AI: ${item.topic}`}
                    versions={item.versions}
                    activeVersionIndex={item.activeIndex}
                    onSelectVersion={(verIdx) =>
                      updateOverlayForThread(
                        activeThread.id,
                        (prev) =>
                          prev.map((m) =>
                            m.id === msg.id && m.videoData
                              ? {
                                  ...m,
                                  videoData: {
                                    ...m.videoData,
                                    activeIndex: verIdx,
                                  },
                                }
                              : m
                          ),
                        true
                      )
                    }
                    onRevise={(feedback, baseVersion) =>
                      handleReviseVideo(activeThread.id, msg.id, feedback, baseVersion)
                    }
                    revising={Boolean(item.revising)}
                    revisionError={item.revisionError || null}
                    onClearRevisionError={() =>
                      updateOverlayForThread(
                        activeThread.id,
                        (prev) =>
                          prev.map((m) =>
                            m.id === msg.id && m.videoData
                              ? {
                                  ...m,
                                  videoData: {
                                    ...m.videoData,
                                    revisionError: null,
                                  },
                                }
                              : m
                          ),
                        false
                      )
                    }
                    onClose={() =>
                      updateOverlayForThread(
                        activeThread.id,
                        (prev) => prev.filter((m) => m.id !== msg.id),
                        true
                      )
                    }
                    userName={anh}
                    companionName={em}
                    compact
                  />
                </div>
              );
            }

            if (msg.mediaKind === 'music' && msg.musicData) {
              const track = msg.musicData;
              return (
                <div key={msg.id} className="w-full">
                  <InteractiveGeneratedMusic
                    track={track}
                    onOpenInFocus={(t) => {
                      onClose();
                      requestOpenFocusMusic(t.id);
                    }}
                    onClose={() =>
                      updateOverlayForThread(
                        activeThread.id,
                        (prev) => prev.filter((m) => m.id !== msg.id),
                        true
                      )
                    }
                  />
                </div>
              );
            }

            if (msg.mediaKind === 'math3d' && msg.math3dData) {
              return (
                <div key={msg.id} className="w-full">
                  <Math3DViewerCanvas
                    scene={msg.math3dData}
                    compact
                    onCaptureSnapshot={(dataUrl, sc) => {
                      const base64 = dataUrl.split(',')[1] || '';
                      const sizeBytes = Math.round((base64.length * 3) / 4);
                      const capId = createId('m3dcap');
                      setPastedImages((prev) =>
                        [
                          {
                            id: capId,
                            name: `Góc 3D · ${sc.title.slice(0, 24)}.png`,
                            mimeType: 'image/png',
                            data: base64,
                            previewUrl: dataUrl,
                            sizeBytes,
                          },
                          ...prev,
                        ].slice(0, MAX_PASTED_IMAGES)
                      );
                      setRegionCaptureMeta({
                        id: capId,
                        sourceLabel: `Mô hình 3D: ${sc.title}`,
                        extractedText: sc.prompt,
                      });
                      setRegionHighlight(true);
                      window.setTimeout(() => setRegionHighlight(false), 1800);
                      requestAnimationFrame(() => inputRef.current?.focus());
                    }}
                    onExpandStudio={(sc) => onOpenMath3DStudio?.(sc.prompt, sc)}
                  />
                </div>
              );
            }

            const isUser = msg.role === 'user';
            const prevUserMsg =
              !isUser && idx > 0 && displayMessages[idx - 1]?.role === 'user'
                ? displayMessages[idx - 1].content
                : undefined;
            const isSpeaking = speakingMsgId === msg.id;
            const isStreamingThis = streamingMsgId === msg.id;
            const safeSources = !isUser ? getSafeWebSources(msg.sources) : [];
            const modelLabel = !isUser ? formatAssistantModelLabel(em, msg) : null;

            return (
              <div
                key={msg.id}
                data-capture-source={isUser ? 'Hỏi Em · Câu hỏi' : 'Hỏi Em · Câu trả lời'}
                className={`flex flex-col min-w-0 ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[92%] min-w-0 overflow-hidden rounded-xl px-3.5 py-2.5 text-sm shadow-[0_1px_2px_rgba(28,25,23,0.04)] ${
                    isUser
                      ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]'
                      : 'bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E6E2DA] dark:border-[#2D2B28] text-[#1C1917] dark:text-[#F2EFE9]'
                  }`}
                >
                  {isUser ? (
                    <div className="space-y-2 min-w-0">
                      {msg.contextLabel && (
                        <p className="text-[10px] opacity-75 border-b border-current/15 pb-1">
                          Kèm ngữ cảnh: {msg.contextLabel}
                        </p>
                      )}
                      {msg.regionCaptureSnippet && (
                        <p className="text-[10px] text-amber-200 dark:text-amber-700 font-medium">
                          🎯 Khoanh vùng từ: {msg.regionCaptureSnippet.sourceLabel}
                        </p>
                      )}
                      {msg.attachmentPreviewUrl && (
                        <img
                          src={msg.attachmentPreviewUrl}
                          alt={msg.attachmentName || 'Ảnh đính kèm'}
                          title="Nhấn để phóng to"
                          onClick={() =>
                            setLightboxImage({
                              src: msg.attachmentPreviewUrl!,
                              alt: msg.attachmentName || 'Ảnh đính kèm',
                              titleHint: msg.attachmentName || 'Ảnh đính kèm',
                            })
                          }
                          className="max-h-44 rounded-lg object-contain border border-current/15 cursor-zoom-in"
                        />
                      )}
                      {msg.pastedImages && msg.pastedImages.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {msg.pastedImages.map((srcUrl, imgIdx) => (
                            <img
                              key={`${msg.id}-pimg-${imgIdx}`}
                              src={srcUrl}
                              alt={`Ảnh chụp màn hình ${imgIdx + 1}`}
                              title="Nhấn để phóng to"
                              onClick={() =>
                                setLightboxImage({
                                  src: srcUrl,
                                  alt: `Ảnh chụp màn hình ${imgIdx + 1}`,
                                  titleHint: `Ảnh chụp màn hình ${imgIdx + 1}`,
                                })
                              }
                              className="max-h-36 max-w-full rounded-lg object-contain border border-current/20 cursor-zoom-in hover:opacity-95 transition-opacity"
                            />
                          ))}
                        </div>
                      )}
                      {!msg.attachmentPreviewUrl && msg.attachmentName && (
                        <p className="text-[11px] opacity-85 inline-flex items-center gap-1">
                          <Paperclip className="w-3 h-3" />
                          <span>{msg.attachmentName}</span>
                        </p>
                      )}
                      <p className="whitespace-pre-wrap break-words leading-relaxed text-[13px]">{msg.content}</p>
                    </div>
                  ) : (
                    <div className="min-w-0 max-w-full">
                      {isStreamingThis && !msg.content.trim() ? (
                        <div className="inline-flex items-center gap-2 py-0.5 text-xs text-[#6B655E] dark:text-[#9B958C]">
                          <span className="inline-flex items-center gap-1" aria-hidden="true">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-600 dark:bg-amber-400 animate-bounce [animation-delay:-0.3s]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-600 dark:bg-amber-400 animate-bounce [animation-delay:-0.15s]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-600 dark:bg-amber-400 animate-bounce" />
                          </span>
                          <span>{em} đang viết cho {anhLower}...</span>
                        </div>
                      ) : (
                        <div className="min-w-0 max-w-full">
                          <MemoizedMarkdown content={msg.content} />
                          {isStreamingThis && (
                            <span
                              className="inline-block w-1.5 h-3.5 ml-1 align-middle rounded-[1px] bg-amber-600 dark:bg-amber-400 animate-pulse"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                      )}

                      {safeSources.length > 0 && (
                        <div className="mt-2.5 pt-2 border-t border-[#E6E2DA]/80 dark:border-[#2D2B28] space-y-1.5">
                          <p className="text-[10px] font-medium text-[#6B655E] dark:text-[#9B958C] inline-flex items-center gap-1">
                            <span>Nguồn tham khảo 🌐</span>
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {safeSources.map((src, sIdx) => (
                              <a
                                key={`${msg.id}-src-${sIdx}`}
                                href={src.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={src.uri}
                                className="inline-flex items-center gap-1 max-w-full px-2 py-0.5 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[10px] text-[#1C1917] dark:text-[#F2EFE9] hover:border-amber-500/70 hover:text-amber-800 dark:hover:text-amber-300 transition-colors"
                              >
                                <Globe className="w-2.5 h-2.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                <span className="truncate max-w-[180px]">{src.title}</span>
                                <ExternalLink className="w-2.5 h-2.5 shrink-0 opacity-65" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}

                      {modelLabel && (
                        <p className="mt-2 text-[10px] text-[#8A837A] break-words">
                          {modelLabel}
                        </p>
                      )}
                      {msg.fallbackNotice && (
                        <p className="mt-1 text-[10px] italic text-[#6B655E] dark:text-[#9B958C]">
                          ☕ {msg.fallbackNotice}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {!isUser && !isStreamingThis && msg.content.trim().length > 0 && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 pl-0.5">
                    <button
                      type="button"
                      onClick={() => handleToggleSpeakReply(msg.id, msg.content)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-medium cursor-pointer ${
                        isSpeaking
                          ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200'
                          : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F]'
                      }`}
                    >
                      {isSpeaking ? (
                        <>
                          <Square className="w-2.5 h-2.5 fill-current" />
                          <span>Dừng</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          <span>Nghe Em giảng</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveReplyToNote(msg.content, prevUserMsg, threadDomainForSave)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer"
                    >
                      <FilePlus2 className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                      <span>Lưu vào Sổ tay</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onCreateFlashcardFromReply(msg.content, prevUserMsg, threadDomainForSave)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer"
                    >
                      <Layers className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                      <span>Tạo Flashcard</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[11px] text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                    >
                      {copiedId === msg.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === msg.id ? 'Đã chép' : 'Sao chép'}</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {illustrating && (
            <div className="flex items-start">
              <div className="px-3.5 py-2.5 rounded-xl border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-950/20 inline-flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{em} đang vẽ ảnh minh họa Nano Banana 3... 🎨</span>
              </div>
            </div>
          )}

          {generatingVideo && (
            <div className="flex items-start">
              <div className="px-3.5 py-2.5 rounded-xl border border-indigo-200/80 dark:border-indigo-800/50 bg-indigo-50/50 dark:bg-indigo-950/20 inline-flex items-center gap-2 text-xs text-indigo-900 dark:text-indigo-200">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{em} đang dựng video AI bằng Gemini Omni 1.2 Flash... 🎬</span>
              </div>
            </div>
          )}

          {generatingMusic && (
            <div className="flex items-start">
              <div className="px-3.5 py-2.5 rounded-xl border border-emerald-200/80 dark:border-emerald-800/50 bg-emerald-50/55 dark:bg-emerald-950/25 inline-flex items-center gap-2 text-xs text-emerald-900 dark:text-emerald-200">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{em} đang sáng tác nhạc AI bằng Google Lyria 4... 🎵</span>
              </div>
            </div>
          )}

          {sending && !streamingMsgId && (
            <div className="flex items-start">
              <div className="px-3.5 py-2.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] inline-flex items-center gap-2.5 text-xs text-[#6B655E] dark:text-[#9B958C]">
                <span className="inline-flex items-center gap-1" aria-hidden="true">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-600 dark:bg-amber-400 animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-600 dark:bg-amber-400 animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-600 dark:bg-amber-400 animate-bounce" />
                </span>
                <span>{em} đang suy nghĩ cho {anhLower}...</span>
              </div>
            </div>
          )}

              <div ref={messagesEndRef} />
            </div>
          </div>

          {showScrollToBottom && displayMessages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                scrollToBottom('smooth');
              }}
              className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#D8D3C8] dark:border-[#3A3631] bg-[#FFFFFF]/95 dark:bg-[#22201D]/95 backdrop-blur-sm text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] shadow-lg hover:bg-[#F5F3EE] dark:hover:bg-[#2B2824] active:scale-[0.98] transition-all cursor-pointer"
              aria-label="Cuộn xuống tin nhắn mới nhất"
            >
              <ArrowDown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Xuống mới nhất</span>
            </button>
          )}
        </div>

        {/* Media sync durability status */}
        {mediaSyncStatus.state !== 'clean' && (
          <div
            role="status"
            className={`mx-4 mb-2 px-3 py-1.5 rounded-lg border text-[11px] leading-snug ${
              mediaSyncStatus.state === 'unconfirmed'
                ? 'border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200'
                : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F2EC] dark:bg-[#1E1D1A] text-[#57534E] dark:text-[#A8A29E]'
            }`}
          >
            {mediaSyncStatus.state === 'unconfirmed'
              ? 'Chưa xác nhận ghi dấu lưu bền vững (bộ nhớ đầy hoặc đang bận) — vui lòng chưa đóng tab.'
              : 'Đang đồng bộ ảnh và lịch sử trò chuyện xuống bộ nhớ bền vững...'}
          </div>
        )}

        {/* Errors */}
        {(errorMsg || localError || attachError || voiceNote || illustrateError || videoError || musicError) && (
          <div className="mx-4 mb-2 px-3 py-2 rounded-lg border border-red-300 dark:border-red-900/70 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-2">
            <span className="break-words min-w-0">
              {errorMsg || localError || attachError || voiceNote || illustrateError || videoError || musicError}
            </span>
            <button
              type="button"
              onClick={() => {
                onClearError();
                setLocalError(null);
                setAttachError(null);
                setVoiceNote(null);
                setIllustrateError(null);
                setVideoError(null);
                setMusicError(null);
              }}
              className="underline shrink-0 cursor-pointer"
            >
              Đóng
            </button>
          </div>
        )}

        {/* Code Snippet Helper Popover */}
        {codePopoverOpen && (
          <div className="mx-4 mb-2 p-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] shadow-lg space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Code2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  Chèn đoạn code vào câu hỏi
                </span>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={codeLang}
                  onChange={(e) => setCodeLang(e.target.value)}
                  className="px-2 py-1 text-[11px] rounded border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                >
                  {CODE_LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setCodePopoverOpen(false)}
                  className="p-1 text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <textarea
              rows={4}
              value={codeSnippet}
              onChange={(e) => setCodeSnippet(e.target.value)}
              onKeyDown={(e) => {
                if (!e.ctrlKey && !e.metaKey && !e.altKey) {
                  playTypingKeySound(e.key);
                }
              }}
              placeholder="Dán đoạn code anh muốn em đọc, sửa lỗi hoặc tối ưu..."
              className="w-full px-2.5 py-2 font-mono text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleInsertCode}
                disabled={!codeSnippet.trim()}
                className="px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-40 cursor-pointer"
              >
                Chèn vào ô chat
              </button>
            </div>
          </div>
        )}

        {/* Calm Composer */}
        <form
          onSubmit={handleSubmit}
          className="relative p-3 sm:p-3.5 border-t border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-2 shrink-0"
        >
          {/* Active Tool Status Pills (always visible when an optional tool/mode is active) */}
          {(enableWebSearch || codePopoverOpen || illustrating || generatingVideo || generatingMusic) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {enableWebSearch && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-emerald-500/60 bg-emerald-50 dark:bg-emerald-950/40 text-[11px] font-medium text-emerald-800 dark:text-emerald-200">
                  <Globe className="w-3 h-3 shrink-0" />
                  <span>Tra cứu web: BẬT</span>
                  <button
                    type="button"
                    onClick={handleToggleWebSearch}
                    className="ml-0.5 p-0.5 rounded-full hover:bg-emerald-200/60 dark:hover:bg-emerald-800/50 cursor-pointer"
                    aria-label="Tắt tra cứu web"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              )}
              {codePopoverOpen && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[#D8D3C8] dark:border-[#3A3631] bg-[#F5F3EE] dark:bg-[#262420] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  <Code2 className="w-3 h-3 shrink-0" />
                  <span>Khung dán code</span>
                  <button
                    type="button"
                    onClick={() => setCodePopoverOpen(false)}
                    className="ml-0.5 p-0.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                    aria-label="Đóng khung dán code"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              )}
              {illustrating && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-amber-400/60 bg-amber-50 dark:bg-amber-950/35 text-[11px] font-medium text-amber-800 dark:text-amber-200">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Nano Banana 3 đang vẽ...</span>
                </span>
              )}
              {generatingVideo && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-indigo-400/60 bg-indigo-50 dark:bg-indigo-950/35 text-[11px] font-medium text-indigo-800 dark:text-indigo-200">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Omni 1.2 đang dựng video...</span>
                </span>
              )}
              {generatingMusic && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-emerald-400/60 bg-emerald-50 dark:bg-emerald-950/35 text-[11px] font-medium text-emerald-800 dark:text-emerald-200">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Lyria 4 đang tạo nhạc...</span>
                </span>
              )}
            </div>
          )}

          {regionCaptureMeta && (
            <div className="px-2.5 py-2 rounded-xl border border-amber-300/90 dark:border-amber-700/70 bg-amber-50/90 dark:bg-amber-950/35 flex items-start justify-between gap-2 text-[11px]">
              <div className="min-w-0 space-y-0.5 flex-1">
                <p className="font-semibold text-amber-900 dark:text-amber-200">
                  🎯 Đã khoanh từ <span className="underline">{regionCaptureMeta.sourceLabel}</span> — nhập câu hỏi rồi bấm Gửi
                </p>
                {regionCaptureMeta.extractedText && (
                  <p className="text-amber-900/80 dark:text-amber-200/80 line-clamp-2">
                    “{regionCaptureMeta.extractedText}”
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1 shrink-0">
                {onStartRegionCapture && (
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      const rid = regionCaptureMeta.id;
                      setRegionCaptureMeta(null);
                      setPastedImages((prev) => prev.filter((item) => item.id !== rid));
                      onStartRegionCapture();
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-amber-400/80 dark:border-amber-600/70 bg-white/80 dark:bg-amber-950/50 text-amber-900 dark:text-amber-100 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-[10px] font-semibold cursor-pointer whitespace-nowrap"
                    title="Khoanh lại vùng khác trên màn hình"
                  >
                    <Scissors className="w-3 h-3" />
                    <span>Khoanh lại</span>
                  </button>
                )}
                {onConvertRegionTo3D && (
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      const rid = regionCaptureMeta.id;
                      const matchedImg = pastedImages.find((img) => img.id === rid);
                      const convPayload: RegionCapturePayload | null =
                        regionCaptureMeta.payload ||
                        (matchedImg
                          ? {
                              id: rid,
                              imageDataUrl: matchedImg.previewUrl,
                              base64: matchedImg.data,
                              mimeType: matchedImg.mimeType,
                              sizeBytes: matchedImg.sizeBytes || 0,
                              width: 800,
                              height: 450,
                              extractedText: regionCaptureMeta.extractedText,
                              sourceLabel: regionCaptureMeta.sourceLabel,
                              capturedAt: new Date().toISOString(),
                            }
                          : null);
                      if (convPayload) {
                        setRegionCaptureMeta(null);
                        setPastedImages((prev) => prev.filter((item) => item.id !== rid));
                        onConvertRegionTo3D(convPayload);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 text-[10px] font-semibold cursor-pointer whitespace-nowrap"
                    title="Khoanh vùng 3D: Đọc đề trong vùng khoanh và dựng hình 3D Toán"
                  >
                    <Box className="w-3 h-3" />
                    <span>Dựng 3D</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const rid = regionCaptureMeta.id;
                    setRegionCaptureMeta(null);
                    setPastedImages((prev) => prev.filter((item) => item.id !== rid));
                  }}
                  className="p-0.5 rounded text-amber-700 dark:text-amber-300 hover:bg-amber-200/50 cursor-pointer shrink-0"
                  aria-label="Bỏ vùng khoanh"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Pasted Screenshots Preview (Ctrl+V) */}
          {pastedImages.length > 0 && (
            <div className="px-2.5 py-2 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534E] dark:text-[#C7C2BA]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <ImageIcon className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
                  <span>
                    {pastedImages.length}/{MAX_PASTED_IMAGES} ảnh dán (bấm để xem lớn)
                  </span>
                </span>
                {pastedImages.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setPastedImages([]);
                    }}
                    className="text-[#6B655E] hover:text-red-600 dark:hover:text-red-400 font-medium whitespace-nowrap cursor-pointer"
                  >
                    Xóa hết
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {pastedImages.map((img, idx) => {
                  const extLabel = (img.mimeType.split('/')[1] || 'png')
                    .replace('jpeg', 'jpg')
                    .toUpperCase();
                  return (
                    <div
                      key={img.id}
                      className="flex items-center gap-2 p-1.5 pr-1.5 rounded-lg border border-[#E2DDD4] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] max-w-full sm:max-w-[210px] min-w-0"
                    >
                      <img
                        src={img.previewUrl}
                        alt={img.name || `Ảnh dán ${idx + 1}`}
                        title="Nhấn để phóng to"
                        onClick={() =>
                          setLightboxImage({
                            src: img.previewUrl,
                            alt: img.name || `Ảnh dán ${idx + 1}`,
                            titleHint: img.name || `Ảnh chụp màn hình ${idx + 1}`,
                          })
                        }
                        className="w-10 h-10 rounded-md object-cover border border-[#E6E2DA] dark:border-[#34322E] shrink-0 cursor-zoom-in"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                          {img.name || `Ảnh dán ${idx + 1}`}
                        </p>
                        <p className="text-[10px] text-[#6B655E] dark:text-[#9B958C] tabular-nums whitespace-nowrap">
                          {extLabel} · {formatImageByteSize(img.sizeBytes)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemovePastedImage(img.id)}
                        aria-label="Xóa ảnh dán"
                        title="Gỡ ảnh này"
                        className="w-6 h-6 rounded-md text-[#6B655E] dark:text-[#9B958C] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400 inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {attachment && (
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#F5F3EE] dark:bg-[#181715] border border-[#E6E2DA] dark:border-[#2D2B28] text-xs">
              <div className="flex items-center gap-2 min-w-0">
                {attachment.kind === 'image' || attachment.mimeType.startsWith('image/') ? (
                  <img
                    src={`data:${attachment.mimeType};base64,${attachment.data}`}
                    alt={attachment.name}
                    className="w-8 h-8 rounded object-cover shrink-0"
                  />
                ) : attachment.kind === 'pdf' ? (
                  <FileText className="w-4 h-4 text-rose-600 shrink-0" />
                ) : (
                  <FileCode2 className="w-4 h-4 text-indigo-600 shrink-0" />
                )}
                <span className="truncate text-[#1C1917] dark:text-[#F2EFE9] font-medium">
                  {attachment.name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAttachment(null)}
                className="p-1 text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                aria-label="Gỡ tệp"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <textarea
            ref={inputRef}
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onPaste={handlePasteImages}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
                return;
              }
              if (!e.ctrlKey && !e.metaKey && !e.altKey) {
                playTypingKeySound(e.key);
              }
            }}
            placeholder={`Hỏi ${emLower} · Ctrl+V dán ảnh chụp màn hình (Enter gửi)...`}
            className={`w-full px-3 py-2 text-sm rounded-lg border bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9B958C] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9] resize-none transition-shadow ${
              regionHighlight
                ? 'border-amber-500 ring-2 ring-amber-400/40'
                : 'border-[#E6E2DA] dark:border-[#2D2B28]'
            }`}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div ref={toolsMenuRef} className="relative flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.pdf,.cpp,.h,.py,.js,.ts,.md,.txt"
                onChange={handleFileSelect}
                className="hidden"
              />

              <button
                type="button"
                aria-expanded={toolsMenuOpen}
                aria-haspopup="menu"
                onClick={() => {
                  playSoftTap();
                  setToolsMenuOpen((v) => !v);
                }}
                className={`h-8 inline-flex items-center gap-1 px-2.5 rounded-lg border text-xs font-medium active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  toolsMenuOpen
                    ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                    : 'border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EFECE6] dark:hover:bg-[#24221F]'
                }`}
                title="Mở menu công cụ: Tệp, Code, Khoanh vùng, 3D, Nano Banana, Video, Nhạc"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>Công cụ</span>
              </button>

              {toolsMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 bg-black/25 z-30 sm:hidden"
                    onClick={() => setToolsMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    role="menu"
                    aria-label="Menu công cụ Hỏi Em"
                    className="fixed inset-x-0 bottom-0 sm:absolute sm:inset-x-auto sm:bottom-full sm:left-0 sm:mb-2 z-50 sm:w-64 rounded-t-2xl sm:rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] shadow-2xl max-h-[70dvh] overflow-y-auto p-2 space-y-1"
                  >
                    <div className="flex items-center justify-between px-2 py-1 sm:hidden border-b border-[#E6E2DA] dark:border-[#2D2B28] mb-1">
                      <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        Công cụ học tập
                      </span>
                      <button
                        type="button"
                        onClick={() => setToolsMenuOpen(false)}
                        className="p-1 rounded-lg text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                        aria-label="Đóng menu công cụ"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        playSoftTap();
                        setToolsMenuOpen(false);
                        fileInputRef.current?.click();
                      }}
                      className="w-full min-h-[44px] sm:min-h-[36px] flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] cursor-pointer text-left"
                    >
                      <Paperclip className="w-3.5 h-3.5 text-[#6B655E] dark:text-[#9B958C] shrink-0" />
                      <span>Đính kèm ảnh, PDF, mã nguồn</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        playSoftTap();
                        setToolsMenuOpen(false);
                        inputRef.current?.focus();
                      }}
                      className="w-full min-h-[44px] sm:min-h-[36px] flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] cursor-pointer text-left"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <ImageIcon className="w-3.5 h-3.5 text-[#6B655E] dark:text-[#9B958C] shrink-0" />
                        <span>Dán ảnh màn hình</span>
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/[0.06] dark:bg-white/10">
                        Ctrl+V
                      </span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        playSoftTap();
                        setToolsMenuOpen(false);
                        setCodePopoverOpen((v) => !v);
                      }}
                      className="w-full min-h-[44px] sm:min-h-[36px] flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] cursor-pointer text-left"
                    >
                      <Code2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      <span>Dán đoạn code (có tô màu)</span>
                    </button>
                    {onStartRegionCapture && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          playSoftTap();
                          setToolsMenuOpen(false);
                          onStartRegionCapture();
                        }}
                        className="w-full min-h-[44px] sm:min-h-[36px] flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs text-amber-900 dark:text-amber-200 hover:bg-amber-50 dark:hover:bg-amber-950/35 cursor-pointer text-left"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <Scissors className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                          <span>Khoanh vùng màn hình</span>
                        </span>
                        <span className="text-[10px] font-mono opacity-75">Alt+S</span>
                      </button>
                    )}
                    {onOpenMath3DStudio && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          playSoftTap();
                          setToolsMenuOpen(false);
                          onOpenMath3DStudio(draft.trim() || undefined);
                        }}
                        className="w-full min-h-[44px] sm:min-h-[36px] flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs text-indigo-900 dark:text-indigo-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/35 cursor-pointer text-left"
                      >
                        <Box className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                        <span>Hình 3D Toán (Gemini 4 & Genie 4)</span>
                      </button>
                    )}
                    <div className="my-1 border-t border-[#E6E2DA] dark:border-[#2D2B28]" />
                    <button
                      type="button"
                      role="menuitem"
                      disabled={illustrating}
                      onClick={() => {
                        playSoftTap();
                        setToolsMenuOpen(false);
                        setImagePromptOpen(true);
                      }}
                      className="w-full min-h-[44px] sm:min-h-[36px] flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] disabled:opacity-50 cursor-pointer text-left"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>Vẽ ảnh (Nano Banana 3)</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      disabled={generatingVideo}
                      onClick={() => {
                        playSoftTap();
                        setToolsMenuOpen(false);
                        setVideoModalOpen(true);
                      }}
                      className="w-full min-h-[44px] sm:min-h-[36px] flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] disabled:opacity-50 cursor-pointer text-left"
                    >
                      <Film className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      <span>Tạo video AI (Omni 1.2)</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      disabled={generatingMusic}
                      onClick={() => {
                        playSoftTap();
                        setToolsMenuOpen(false);
                        setMusicModalOpen(true);
                      }}
                      className="w-full min-h-[44px] sm:min-h-[36px] flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] disabled:opacity-50 cursor-pointer text-left"
                    >
                      <Music2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>Tạo nhạc AI (Lyria 4)</span>
                    </button>
                    <div className="my-1 border-t border-[#E6E2DA] dark:border-[#2D2B28]" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        const next = setTypingSoundEnabled(!typingSoundOn);
                        setTypingSoundOn(next);
                        if (next) playTypingKeySound('a', true);
                      }}
                      className="w-full min-h-[44px] sm:min-h-[36px] flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs text-[#6B655E] dark:text-[#9B958C] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] cursor-pointer text-left"
                    >
                      <span>⌨️ Tiếng gõ phím</span>
                      <span className="text-[10px] font-mono uppercase">
                        {typingSoundOn ? 'BẬT' : 'TẮT'}
                      </span>
                    </button>
                  </div>
                </>
              )}

              <select
                value={tutorMode}
                onChange={(e) => handleSelectTutorMode(e.target.value as TutorMode)}
                aria-label="Chế độ Gia sư"
                title="Chọn chế độ phản hồi của Gia sư"
                className="h-8 min-w-[108px] max-w-[138px] shrink-0 px-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none cursor-pointer truncate"
              >
                {TUTOR_MODE_OPTIONS.map((mode) => (
                  <option key={mode.id} value={mode.id}>
                    {mode.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                role="switch"
                aria-checked={enableWebSearch}
                onClick={handleToggleWebSearch}
                className={`h-8 inline-flex items-center gap-1 px-2 rounded-lg border text-[11px] font-medium active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  enableWebSearch
                    ? 'border-emerald-600/75 dark:border-emerald-400/70 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                    : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                }`}
                title={
                  enableWebSearch
                    ? `Đang BẬT Tra cứu web`
                    : `Bật tra cứu Google Search`
                }
              >
                <Globe className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Web</span>
              </button>

              <div className="h-8 inline-flex items-center rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] overflow-hidden shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    handleToggleMic();
                  }}
                  className={`h-full inline-flex items-center gap-1 px-2 text-xs active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer ${
                    isListening
                      ? 'bg-rose-600 text-white animate-pulse'
                      : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                  }`}
                  title="Nói câu hỏi bằng giọng nói"
                >
                  {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    setVoiceLang((l) => (l === 'vi-VN' ? 'en-US' : 'vi-VN'));
                  }}
                  className="h-full inline-flex items-center px-1.5 text-[10px] font-mono leading-none border-l border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C] active:scale-[0.98] transition-all cursor-pointer"
                  title="Đổi ngôn ngữ nhận giọng nói"
                >
                  {voiceLang === 'vi-VN' ? 'VI' : 'EN'}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
              {streamingMsgId ? (
                <button
                  type="button"
                  onClick={handleStopStreaming}
                  className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg border border-rose-500/70 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-200 text-xs font-medium hover:bg-rose-100 dark:hover:bg-rose-900/50 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>Dừng</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={
                    isBusySending ||
                    (!draft.trim() && !attachment && pastedImages.length === 0 && !regionCaptureMeta)
                  }
                  className="h-8 inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-40 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Gửi {emLower}</span>
                  <Send className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </form>
      </aside>

      <AIModelAdvisorModal
        open={advisorOpen}
        onClose={() => setAdvisorOpen(false)}
        activeModel={aiModel}
        aiStatus={aiStatus}
        userName={anh}
        companionName={em}
        onSelectModel={(modelId) => {
          onChangeAiModel(modelId);
          const chosen = getAIModelDefinition(modelId);
          setAdvisorToast(`${em} đã chuyển sang ${chosen.label} — ${chosen.shortTagline} ✨`);
        }}
        onSelectNanoBanana={() => {
          setAdvisorOpen(false);
          setImagePromptOpen(true);
        }}
      />
      <CustomImagePromptModal
        open={imagePromptOpen}
        onClose={() => setImagePromptOpen(false)}
        initialPrompt={buildDefaultIllustrationPrompt()}
        contextBadge={activeContext?.label || activeThread.title}
        submitting={illustrating}
        userName={anh}
        companionName={em}
        onSubmit={({
          finalPrompt,
          userPrompt,
          aspectRatio,
          tone,
          outputFormat,
          resolution,
          transparentBg,
          hexPalette,
          referenceImageBase64,
          referenceMimeType,
        }) => {
          setImagePromptOpen(false);
          void handleGenerateIllustration(finalPrompt, userPrompt, {
            aspectRatio,
            tone,
            outputFormat,
            resolution,
            transparentBg,
            hexPalette,
            referenceImageBase64,
            referenceMimeType,
          });
        }}
      />
      <VideoStudioModal
        open={videoModalOpen}
        onClose={() => setVideoModalOpen(false)}
        initialPrompt={buildDefaultVideoPrompt()}
        contextBadge={activeContext?.label || activeThread.title}
        submitting={generatingVideo}
        userName={anh}
        companionName={em}
        onSubmit={(payload) => {
          setVideoModalOpen(false);
          void handleGenerateVideo(payload);
        }}
      />
      <MusicStudioModal
        open={musicModalOpen}
        onClose={() => setMusicModalOpen(false)}
        source="tutor"
        contextBadge={activeContext?.label || activeThread.title}
        submitting={generatingMusic}
        userName={anh}
        companionName={em}
        onSubmit={(payload) => {
          setMusicModalOpen(false);
          void handleGenerateMusic(payload);
        }}
        onPlayInFocus={(track) => {
          onClose();
          requestOpenFocusMusic(track.id);
        }}
      />
      <ImageLightboxModal
        open={Boolean(lightboxImage)}
        src={lightboxImage?.src || ''}
        alt={lightboxImage?.alt}
        caption={lightboxImage?.caption}
        titleHint={lightboxImage?.titleHint}
        onClose={() => setLightboxImage(null)}
      />
      <ModelAdvisorToast message={advisorToast} onDismiss={() => setAdvisorToast(null)} />
    </div>
  );
};

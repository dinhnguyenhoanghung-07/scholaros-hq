import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Box,
  CalendarClock,
  Check,
  ChevronDown,
  Code,
  Columns2,
  Eye,
  FileAudio,
  FilePlus2,
  GitBranch,
  Hash,
  Image as ImageIcon,
  Layers,
  Link2,
  Loader2,
  MessageSquare,
  Mic,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  PenLine,
  PenTool,
  Pin,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Square,
  Table2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ActiveTab,
  ChatAttachment,
  DOMAIN_MAP,
  DOMAINS,
  DomainId,
  FlashcardDeck,
  GeminiModelId,
  LectureTranscribeResponse,
  LibraryResource,
  Note,
  Quiz,
  TutorMessage,
  VoiceAudioModel,
  getAIModelDefinition,
  getGeminiModelShortLabel,
} from '../types';
import { NOTE_TEMPLATES, NoteTemplate } from '../data/seedData';
import { MarkdownRenderer } from './MarkdownRenderer';
import { KnowledgeGraph } from './KnowledgeGraph';
import { MindmapTool } from './MindmapTool';
import { MathWhiteboardTool } from './MathWhiteboardTool';
import { TagNetworkTool } from './TagNetworkTool';
import { createId, extractWikiLinks, formatShortDateVi } from '../utils/helpers';
import { addDaysToDateStr, getTodayDateStr } from '../utils/sm2';
import {
  askAITutor,
  getScholarAuthHeaders,
  illustrateConcept,
  IllustrateOptions,
  ImageEditMode,
  InboxFlashcardsResult,
  resolveAiUrl,
  runAIInbox,
} from '../services/aiClient';
import { AIModelAdvisorModal, ModelAdvisorToast } from './AIModelAdvisorModal';
import { AIModelPicker } from './AIModelPicker';
import { LectureTranscriberModal } from './LectureTranscriberModal';
import {
  CustomImagePromptModal,
  GeneratedImageVersion,
  InteractiveGeneratedImage,
  isSvgAsset,
} from './ImageStudioModals';
import { saveIllustrationRecord } from '../utils/illustrationHistoryStorage';
import { playTypingKeySound } from '../utils/audio';

interface KnowledgeWorkspaceProps {
  notes: Note[];
  decks: FlashcardDeck[];
  library: LibraryResource[];
  quizzes: Quiz[];
  selectedNoteId: string | null;
  userName: string;
  companionName: string;
  aiModel: GeminiModelId;
  customApiKey?: string;
  onChangeAiModel: (model: GeminiModelId) => void;
  onSelectNote: (id: string) => void;
  onNavigate: (tab: ActiveTab) => void;
  onCreateNote: (note: Note) => void;
  onUpdateNote: (note: Note) => void;
  onDeleteNote: (id: string) => void;
  onSaveFlashcardsDraft: (
    deckIdOrNew: string,
    newDeckTitle: string,
    domain: DomainId,
    cards: Array<{ front: string; back: string; example: string }>
  ) => void;
  onSendWhiteboardToTutor: (attachment: ChatAttachment) => void;
  onTutorOpenChange?: (open: boolean) => void;
  openLectureTranscriberKey?: number;
  onConsumeOpenLectureTranscriber?: () => void;
  onOpenMath3DStudio?: (initialPrompt?: string) => void;
}

export const KnowledgeWorkspace: React.FC<KnowledgeWorkspaceProps> = ({
  notes,
  decks,
  library,
  quizzes,
  selectedNoteId,
  userName,
  companionName,
  aiModel,
  customApiKey,
  onChangeAiModel,
  onSelectNote,
  onNavigate,
  onCreateNote,
  onUpdateNote,
  onDeleteNote,
  onSaveFlashcardsDraft,
  onSendWhiteboardToTutor,
  onTutorOpenChange,
  openLectureTranscriberKey,
  onConsumeOpenLectureTranscriber,
  onOpenMath3DStudio,
}) => {
  const todayStr = getTodayDateStr();
  const anh = userName || 'Anh';
  const em = companionName || 'Em';
  const anhLower = anh.toLowerCase();
  const emLower = em.toLowerCase();

  const [workspaceTool, setWorkspaceTool] = useState<'notes' | 'mindmap' | 'whiteboard' | 'tags'>('notes');
  const [searchQuery, setSearchQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState<DomainId | 'all'>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [editorMode, setEditorMode] = useState<'split' | 'edit' | 'preview' | 'graph'>('split');
  const [tutorOpen, setTutorOpen] = useState(() =>
    typeof window === 'undefined' ? false : window.innerWidth >= 1536
  );
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);
  const [editorToolsMenuOpen, setEditorToolsMenuOpen] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [mobileListOpen, setMobileListOpen] = useState(false);
  const [desktopListOpen, setDesktopListOpen] = useState(() =>
    typeof window === 'undefined' ? true : window.innerWidth > 1440
  );
  const [transcriberOpen, setTranscriberOpen] = useState(false);
  const [audioLectureModalOpen, setAudioLectureModalOpen] = useState(false);
  const [audioSourceTab, setAudioSourceTab] = useState<'upload' | 'record'>('upload');
  const [audioModel, setAudioModel] = useState<VoiceAudioModel>('gemini-4-neon');
  const [audioLanguage, setAudioLanguage] = useState<string>('Tiếng Việt');
  const [audioLectureTitle, setAudioLectureTitle] = useState<string>('');
  const [audioDomain, setAudioDomain] = useState<DomainId>('it');
  const [selectedAudioFile, setSelectedAudioFile] = useState<{
    blob: Blob;
    name: string;
    mimeType: string;
    sizeBytes: number;
    previewUrl: string;
  } | null>(null);
  const [isAudioRecording, setIsAudioRecording] = useState(false);
  const [audioRecordSeconds, setAudioRecordSeconds] = useState(0);
  const [audioWaveBars, setAudioWaveBars] = useState<number[]>(() =>
    Array.from({ length: 20 }, () => 12)
  );
  const [audioTranscribing, setAudioTranscribing] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [audioResult, setAudioResult] = useState<LectureTranscribeResponse | null>(null);
  const [audioEditedTranscript, setAudioEditedTranscript] = useState('');
  const [audioSelectedCards, setAudioSelectedCards] = useState<boolean[]>([]);
  const [audioTargetDeckId, setAudioTargetDeckId] = useState<string>('__new__');
  const [audioNewDeckTitle, setAudioNewDeckTitle] = useState<string>('');
  const [audioSummarySaved, setAudioSummarySaved] = useState(false);
  const [audioCardsSaved, setAudioCardsSaved] = useState(false);
  const [audioTranscriptInserted, setAudioTranscriptInserted] = useState(false);

  const audioFileInputRef = useRef<HTMLInputElement | null>(null);
  const lectureRecorderRef = useRef<MediaRecorder | null>(null);
  const lectureStreamRef = useRef<MediaStream | null>(null);
  const lectureChunksRef = useRef<Blob[]>([]);
  const lectureAudioCtxRef = useRef<AudioContext | null>(null);
  const lectureRafRef = useRef<number | null>(null);
  const editorToolsMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!editorToolsMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (editorToolsMenuRef.current && !editorToolsMenuRef.current.contains(e.target as Node)) {
        setEditorToolsMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditorToolsMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [editorToolsMenuOpen]);

  useEffect(() => {
    if (!openLectureTranscriberKey) return;
    setWorkspaceTool('notes');
    setAudioLectureModalOpen(true);
    onConsumeOpenLectureTranscriber?.();
  }, [openLectureTranscriberKey, onConsumeOpenLectureTranscriber]);

  // Tutor state per note
  const [tutorByNote, setTutorByNote] = useState<Record<string, TutorMessage[]>>({});
  const [tutorInput, setTutorInput] = useState('');
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorError, setTutorError] = useState<string | null>(null);

  // Generate flashcards from current note modal
  const [cardDraftLoading, setCardDraftLoading] = useState(false);
  const [cardDraftError, setCardDraftError] = useState<string | null>(null);
  const [cardDraft, setCardDraft] = useState<
    (InboxFlashcardsResult & { selected: boolean[]; targetDeckId: string }) | null
  >(null);

  // Nano Banana 3 Educational Illustration state per note (with version history)
  const [illustrationsByNote, setIllustrationsByNote] = useState<
    Record<
      string,
      {
        topic: string;
        versions: GeneratedImageVersion[];
        activeIndex: number;
        createdAt?: string;
        savedVersionIds?: string[];
        revising?: boolean;
        revisionError?: string | null;
      }
    >
  >({});
  const illustrationsByNoteRef = useRef(illustrationsByNote);
  illustrationsByNoteRef.current = illustrationsByNote;
  const [illustrating, setIllustrating] = useState(false);
  const [illustrateError, setIllustrateError] = useState<string | null>(null);
  const [imagePromptOpen, setImagePromptOpen] = useState(false);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [advisorToast, setAdvisorToast] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const activeModelTitle = getAIModelDefinition(aiModel).label;

  const activeNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) || notes[0] || null,
    [notes, selectedNoteId]
  );

  useEffect(() => {
    if (!advisorToast) return;
    const timer = window.setTimeout(() => setAdvisorToast(null), 3400);
    return () => window.clearTimeout(timer);
  }, [advisorToast]);

  useEffect(() => {
    if (!selectedNoteId && notes[0]) {
      onSelectNote(notes[0].id);
    }
  }, [selectedNoteId, notes, onSelectNote]);

  useEffect(() => {
    onTutorOpenChange?.(tutorOpen);
  }, [tutorOpen, onTutorOpenChange]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    notes.forEach((n) => n.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes
      .filter((n) => {
        if (domainFilter !== 'all' && n.domain !== domainFilter) return false;
        if (tagFilter !== 'all' && !n.tags.includes(tagFilter)) return false;
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [notes, searchQuery, domainFilter, tagFilter]);

  const pinnedNotes = filteredNotes.filter((n) => n.pinned);
  const regularNotes = filteredNotes.filter((n) => !n.pinned);

  // Compute Backlinks for currently active note
  const backlinks = useMemo(() => {
    if (!activeNote) return [];
    const targetLower = activeNote.title.trim().toLowerCase();
    return notes.filter((other) => {
      if (other.id === activeNote.id) return false;
      const links = extractWikiLinks(other.content);
      return links.some((l) => l.trim().toLowerCase() === targetLower);
    });
  }, [notes, activeNote]);

  const handleOpenWikiLink = (targetTitle: string) => {
    const clean = targetTitle.trim();
    if (!clean) return;
    const found = notes.find((n) => n.title.trim().toLowerCase() === clean.toLowerCase());
    if (found) {
      onSelectNote(found.id);
      if (editorMode === 'graph') setEditorMode('preview');
      return;
    }
    // Create a linked note smoothly if not yet created
    const newNote: Note = {
      id: createId('note'),
      title: clean,
      domain: activeNote?.domain || 'it',
      tags: ['liên-kết'],
      content: `# ${clean}\n\nĐược tạo từ liên kết trong [[${activeNote?.title || 'Sổ tay'}]].\n\n`,
      pinned: false,
      createdAt: todayStr,
      updatedAt: todayStr,
    };
    onCreateNote(newNote);
    onSelectNote(newNote.id);
    if (editorMode === 'graph') setEditorMode('split');
  };

  const handleCreateFromTemplate = (tpl: NoteTemplate) => {
    const newNote: Note = {
      id: createId('note'),
      title: tpl.title,
      domain: domainFilter !== 'all' ? domainFilter : tpl.defaultDomain,
      tags: [...tpl.defaultTags],
      content: tpl.content,
      pinned: false,
      createdAt: todayStr,
      updatedAt: todayStr,
    };
    onCreateNote(newNote);
    onSelectNote(newNote.id);
    if (editorMode === 'graph') setEditorMode('split');
    setTemplateMenuOpen(false);
    setMobileListOpen(false);
  };

  const patchActiveNote = (patch: Partial<Note>) => {
    if (!activeNote) return;
    onUpdateNote({
      ...activeNote,
      ...patch,
      updatedAt: todayStr,
    });
  };

  const handleToggleCheckbox = (lineIndex: number) => {
    if (!activeNote) return;
    const lines = activeNote.content.split('\n');
    const target = lines[lineIndex];
    if (typeof target !== 'string') return;
    if (/^(\s*[-*]\s+)\[ \]/.test(target)) {
      lines[lineIndex] = target.replace(/^(\s*[-*]\s+)\[ \]/, '$1[x]');
    } else if (/^(\s*[-*]\s+)\[[xX]\]/.test(target)) {
      lines[lineIndex] = target.replace(/^(\s*[-*]\s+)\[[xX]\]/, '$1[ ]');
    }
    patchActiveNote({ content: lines.join('\n') });
  };

  const insertMarkdownSnippet = (snippet: string) => {
    if (!activeNote) return;
    const el = textareaRef.current;
    if (!el) {
      patchActiveNote({ content: `${activeNote.content}\n${snippet}` });
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const updated =
      activeNote.content.slice(0, start) + snippet + activeNote.content.slice(end);
    patchActiveNote({ content: updated });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    });
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeNote) return;
    const clean = tagInput.trim().toLowerCase().replace(/^#/, '').replace(/\s+/g, '-');
    if (!clean || activeNote.tags.includes(clean)) {
      setTagInput('');
      return;
    }
    patchActiveNote({ tags: [...activeNote.tags, clean] });
    setTagInput('');
  };

  const handleRemoveTag = (tag: string) => {
    if (!activeNote) return;
    patchActiveNote({ tags: activeNote.tags.filter((t) => t !== tag) });
  };

  // Gemini Tutor handlers
  const activeMessages = activeNote ? tutorByNote[activeNote.id] || [] : [];

  const handleAskTutor = async (
    action: 'feynman' | 'socratic' | 'key_points' | 'chat',
    customMessage?: string
  ) => {
    if (!activeNote || tutorLoading) return;
    setTutorError(null);

    const displayUserPrompt =
      action === 'feynman'
        ? `${em} giải thích ghi chú này theo kỹ thuật Feynman giúp ${anhLower} nhé.`
        : action === 'socratic'
          ? `${em} hỏi đáp Socratic kiểm tra hiểu bài giúp ${anhLower} nhé.`
          : action === 'key_points'
            ? `${em} tóm tắt 3 ý cốt lõi nhất giúp ${anhLower} nhé.`
            : (customMessage || tutorInput).trim();

    if (!displayUserPrompt) return;

    const userMsg: TutorMessage = {
      id: createId('msg'),
      role: 'user',
      content: displayUserPrompt,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...activeMessages, userMsg];
    setTutorByNote((prev) => ({ ...prev, [activeNote.id]: nextHistory }));
    if (action === 'chat') setTutorInput('');
    setTutorLoading(true);

    try {
      const res = await askAITutor({
        noteTitle: activeNote.title,
        noteContent: activeNote.content,
        action,
        message: action === 'chat' ? displayUserPrompt : undefined,
        history: activeMessages.map((m) => ({ role: m.role, content: m.content })),
        userName: anh,
        companionName: em,
        model: aiModel,
      });
      const assistantMsg: TutorMessage = {
        id: createId('msg'),
        role: 'assistant',
        content: res.reply,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        usedModel: res.usedModel,
        fallbackUsed: res.fallbackUsed,
        fallbackReason: res.fallbackReason,
        fallbackNotice: res.fallbackNotice,
      };
      setTutorByNote((prev) => ({ ...prev, [activeNote.id]: [...nextHistory, assistantMsg] }));
    } catch (err) {
      setTutorError(err instanceof Error ? err.message : `${em} tạm thời chưa trả lời được, ${anhLower} thử lại nhé 💛`);
    } finally {
      setTutorLoading(false);
    }
  };

  const handleExtractCardsFromNote = async () => {
    if (!activeNote || cardDraftLoading) return;
    setCardDraftError(null);
    setCardDraftLoading(true);
    try {
      const res = await runAIInbox({
        mode: 'flashcards',
        text: `# ${activeNote.title}\n\n${activeNote.content}`,
        domain: DOMAIN_MAP[activeNote.domain].label,
        userName: anh,
        companionName: em,
      });
      if (res.mode === 'flashcards') {
        setCardDraft({
          ...res.data,
          selected: res.data.cards.map(() => true),
          targetDeckId: '__new__',
        });
      }
    } catch (err) {
      setCardDraftError(err instanceof Error ? err.message : 'Chưa trích xuất được thẻ lúc này.');
    } finally {
      setCardDraftLoading(false);
    }
  };

  const handleSaveExtractedCards = () => {
    if (!cardDraft || !activeNote) return;
    const chosen = cardDraft.cards.filter((_, i) => cardDraft.selected[i]);
    if (chosen.length === 0) return;
    onSaveFlashcardsDraft(
      cardDraft.targetDeckId,
      cardDraft.suggestedDeckTitle || `Thẻ từ: ${activeNote.title}`,
      activeNote.domain,
      chosen
    );
    setCardDraft(null);
  };

  const activeIllustration = activeNote ? illustrationsByNote[activeNote.id] || null : null;

  const buildDefaultNoteIllustrationPrompt = (): string => {
    if (!activeNote) return '';
    const title = activeNote.title.trim();
    const plainSnippet = activeNote.content
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
      .replace(/[#>*`]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 180);
    if (title && plainSnippet) {
      return `Vẽ sơ đồ minh họa cho ghi chú "${title}": ${plainSnippet}`;
    }
    return title ? `Vẽ sơ đồ minh họa trực quan cho chủ đề: ${title}` : plainSnippet;
  };

  const handleGenerateNoteIllustration = async (
    customPrompt?: string,
    displayTopicOverride?: string,
    options?: IllustrateOptions
  ) => {
    if (!activeNote || illustrating) return;
    setIllustrateError(null);

    const rawTitle = activeNote.title.trim();
    const rawContent = activeNote.content.trim().slice(0, 1000);
    const cleanCustom = (customPrompt || '').trim();
    const promptText = cleanCustom || [rawTitle, rawContent].filter(Boolean).join('\n\n');
    if (!promptText) {
      setIllustrateError(`Anh nhập mô tả hoặc nội dung ghi chú để ${emLower} vẽ ảnh minh họa nhé 🎨`);
      return;
    }

    const displayTopic =
      (displayTopicOverride || '').trim().slice(0, 88) || rawTitle || 'Minh họa ghi chú';
    const targetNoteId = activeNote.id;
    setIllustrating(true);
    try {
      const res = await illustrateConcept(
        promptText,
        rawTitle || 'Ghi chú học tập',
        {
          userName: anh,
          companionName: em,
          model: aiModel,
        },
        options
      );
      const now = new Date().toISOString();
      const newVersion: GeneratedImageVersion = {
        id: createId('imgv'),
        imageUrl: res.imageUrl,
        caption: res.caption,
        model: res.model || 'gemini-nano-banana-3',
        modelUsed: res.modelUsed || res.model || 'gemini-nano-banana-3',
        prompt: promptText,
        userPrompt: displayTopic,
        aspectRatio: res.aspectRatio || options?.aspectRatio || '16:9',
        tone: res.tone || options?.tone || 'light',
        resolution: res.resolution || options?.resolution || '1K',
        outputFormat: res.outputFormat || options?.outputFormat || 'png',
        transparentBg: res.transparentBg ?? options?.transparentBg,
        editMode: res.editMode || options?.editMode,
        hexPalette: res.hexPalette || options?.hexPalette,
        svgContent: res.svgContent,
        layers: res.layers,
        createdAt: now,
      };
      const existing = illustrationsByNoteRef.current[targetNoteId];
      const nextVersions = existing ? [...existing.versions, newVersion] : [newVersion];
      const nextActiveIndex = nextVersions.length - 1;
      const recordCreatedAt = existing?.createdAt || now;
      setIllustrationsByNote((prev) => ({
        ...prev,
        [targetNoteId]: {
          topic: displayTopic,
          versions: nextVersions,
          activeIndex: nextActiveIndex,
          createdAt: recordCreatedAt,
          savedVersionIds: existing?.savedVersionIds || [],
          revising: false,
          revisionError: null,
        },
      }));
      void saveIllustrationRecord({
        id: `notes-${targetNoteId}`,
        title: displayTopic,
        source: 'notes',
        sourceLabel: rawTitle ? `Sổ tay · ${rawTitle}` : 'Sổ tay tri thức',
        activeVersionIndex: nextActiveIndex,
        versions: nextVersions,
        createdAt: recordCreatedAt,
        updatedAt: now,
      });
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

  const handleReviseNoteIllustration = async (
    noteId: string,
    noteTitle: string,
    feedback: string,
    baseVersion: GeneratedImageVersion,
    reviseOptions?: { editMode?: ImageEditMode }
  ) => {
    setIllustrationsByNote((prev) => {
      const cur = prev[noteId];
      if (!cur) return prev;
      return {
        ...prev,
        [noteId]: { ...cur, revising: true, revisionError: null },
      };
    });
    try {
      const editMode = reviseOptions?.editMode;
      const canSendBaseRaster =
        Boolean(baseVersion.imageUrl?.startsWith('data:image/')) && !isSvgAsset(baseVersion);
      const effectiveOutputFormat =
        editMode === 'cutout' ? 'png' : baseVersion.outputFormat || 'png';
      const res = await illustrateConcept(
        baseVersion.prompt,
        noteTitle || 'Ghi chú học tập',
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
      const now = new Date().toISOString();
      const nextVersion: GeneratedImageVersion = {
        id: createId('imgv'),
        imageUrl: res.imageUrl,
        caption: res.caption,
        model: res.model || 'gemini-nano-banana-3',
        modelUsed: res.modelUsed || res.model || 'gemini-nano-banana-3',
        prompt: baseVersion.prompt,
        userPrompt: baseVersion.userPrompt,
        aspectRatio: res.aspectRatio || baseVersion.aspectRatio || '16:9',
        tone: res.tone || baseVersion.tone || 'light',
        resolution: res.resolution || baseVersion.resolution || '1K',
        outputFormat: res.outputFormat || effectiveOutputFormat,
        transparentBg:
          res.transparentBg ?? (editMode === 'cutout' ? true : baseVersion.transparentBg),
        editMode: res.editMode || editMode,
        hexPalette: res.hexPalette || baseVersion.hexPalette,
        svgContent: res.svgContent,
        layers: res.layers,
        feedback,
        createdAt: now,
      };
      const curEntry = illustrationsByNoteRef.current[noteId];
      const nextVersions = curEntry ? [...curEntry.versions, nextVersion] : [baseVersion, nextVersion];
      const nextActiveIndex = nextVersions.length - 1;
      const recordCreatedAt = curEntry?.createdAt || now;
      setIllustrationsByNote((prev) => {
        const cur = prev[noteId];
        if (!cur) return prev;
        const updatedVersions = [...cur.versions, nextVersion];
        return {
          ...prev,
          [noteId]: {
            ...cur,
            versions: updatedVersions,
            activeIndex: updatedVersions.length - 1,
            revising: false,
            revisionError: null,
          },
        };
      });
      void saveIllustrationRecord({
        id: `notes-${noteId}`,
        title: curEntry?.topic || noteTitle || 'Minh họa ghi chú',
        source: 'notes',
        sourceLabel: noteTitle ? `Sổ tay · ${noteTitle}` : 'Sổ tay tri thức',
        activeVersionIndex: nextActiveIndex,
        versions: nextVersions,
        createdAt: recordCreatedAt,
        updatedAt: now,
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : `${em} chưa vẽ lại được theo góp ý lúc này, ${anhLower} thử lại nhé 💛`;
      setIllustrationsByNote((prev) => {
        const cur = prev[noteId];
        if (!cur) return prev;
        return {
          ...prev,
          [noteId]: { ...cur, revising: false, revisionError: msg },
        };
      });
    }
  };

  const handleSaveNoteIllustration = (version: GeneratedImageVersion) => {
    if (!activeNote || !activeIllustration) return;
    const safeAlt = (version.caption || activeIllustration.topic || 'Ảnh minh họa học tập')
      .replace(/[\r\n]+/g, ' ')
      .replace(/\[/g, '(')
      .replace(/\]/g, ')')
      .trim()
      .slice(0, 140);
    const block = `\n\n### Ảnh minh họa: ${activeIllustration.topic}\n\n![${safeAlt}](${version.imageUrl})\n\n> ${version.caption}\n`;
    patchActiveNote({
      content: `${activeNote.content.trimEnd()}${block}`,
    });
    setIllustrationsByNote((prev) => {
      const cur = prev[activeNote.id];
      if (!cur) return prev;
      return {
        ...prev,
        [activeNote.id]: {
          ...cur,
          savedVersionIds: Array.from(new Set([...(cur.savedVersionIds || []), version.id])),
        },
      };
    });
  };

  // =========================================================================
  // Gemini 4 Audio Lecture Transcription (Upload .mp3/.wav/.m4a/.ogg/.webm + MediaRecorder)
  // =========================================================================
  const MAX_LECTURE_AUDIO_BYTES = 20 * 1024 * 1024;
  const ALLOWED_LECTURE_EXTENSIONS = ['mp3', 'wav', 'm4a', 'ogg', 'webm'];

  const cleanupLectureRecorder = () => {
    if (lectureRafRef.current !== null) {
      window.cancelAnimationFrame(lectureRafRef.current);
      lectureRafRef.current = null;
    }
    if (lectureAudioCtxRef.current) {
      void lectureAudioCtxRef.current.close().catch(() => {});
      lectureAudioCtxRef.current = null;
    }
    if (lectureStreamRef.current) {
      lectureStreamRef.current.getTracks().forEach((t) => t.stop());
      lectureStreamRef.current = null;
    }
    lectureRecorderRef.current = null;
    setAudioWaveBars(Array.from({ length: 20 }, () => 12));
  };

  const stopLectureAudioRecording = () => {
    if (lectureRecorderRef.current && lectureRecorderRef.current.state !== 'inactive') {
      try {
        lectureRecorderRef.current.stop();
      } catch {
        setIsAudioRecording(false);
        cleanupLectureRecorder();
      }
    }
  };

  useEffect(() => {
    if (!isAudioRecording) return;
    setAudioRecordSeconds(0);
    const id = window.setInterval(() => {
      setAudioRecordSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isAudioRecording]);

  useEffect(() => {
    if (!audioLectureModalOpen && isAudioRecording) {
      stopLectureAudioRecording();
    }
  }, [audioLectureModalOpen, isAudioRecording]);

  useEffect(() => {
    return () => {
      stopLectureAudioRecording();
      cleanupLectureRecorder();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (selectedAudioFile?.previewUrl) {
        URL.revokeObjectURL(selectedAudioFile.previewUrl);
      }
    };
  }, [selectedAudioFile]);

  const formatAudioFileSize = (bytes: number): string => {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  };

  const formatAudioClock = (seconds: number): string => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleSelectLectureAudioFile = (file: File | null) => {
    setAudioError(null);
    if (!file) return;
    const ext = file.name.toLowerCase().split('.').pop() || '';
    const isAllowedExt = ALLOWED_LECTURE_EXTENSIONS.includes(ext);
    const isAllowedMime =
      file.type.startsWith('audio/') || file.type === 'video/webm' || file.type === 'video/mp4';

    if (!isAllowedExt && !isAllowedMime) {
      setAudioError('Chỉ hỗ trợ tệp ghi âm định dạng .mp3, .wav, .m4a, .ogg hoặc .webm.');
      return;
    }
    if (file.size > MAX_LECTURE_AUDIO_BYTES) {
      setAudioError('Tệp âm thanh vượt quá 20MB. Anh hãy nén nhẹ hoặc cắt đoạn dưới 20MB nhé.');
      return;
    }
    if (file.size < 256) {
      setAudioError('Tệp âm thanh quá nhỏ hoặc bị rỗng.');
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setSelectedAudioFile({
      blob: file,
      name: file.name,
      mimeType: file.type || (ext === 'mp3' ? 'audio/mpeg' : ext === 'm4a' ? 'audio/mp4' : `audio/${ext}`),
      sizeBytes: file.size,
      previewUrl,
    });
    if (!audioLectureTitle.trim()) {
      const stripped = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      if (stripped) setAudioLectureTitle(stripped);
    }
  };

  const startLectureMediaRecorder = async () => {
    if (isAudioRecording || audioTranscribing) return;
    setAudioError(null);

    if (
      typeof window === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setAudioError('Trình duyệt hiện tại chưa hỗ trợ MediaRecorder. Anh hãy tải tệp ghi âm lên nhé.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      lectureStreamRef.current = stream;
      lectureChunksRef.current = [];

      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtxCtor) {
        const ctx = new AudioCtxCtor();
        lectureAudioCtxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        src.connect(analyser);
        const dataArr = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteFrequencyData(dataArr);
          const bars: number[] = [];
          const step = Math.max(1, Math.floor(dataArr.length / 20));
          for (let i = 0; i < 20; i++) {
            const val = dataArr[Math.min(dataArr.length - 1, i * step)] || 0;
            bars.push(Math.max(12, Math.min(100, Math.round((val / 255) * 100))));
          }
          setAudioWaveBars(bars);
          lectureRafRef.current = window.requestAnimationFrame(tick);
        };
        lectureRafRef.current = window.requestAnimationFrame(tick);
      }

      const candidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4;codecs=mp4a.40.2',
        'audio/mp4',
      ];
      let chosenMime = '';
      for (const c of candidates) {
        try {
          if (MediaRecorder.isTypeSupported(c)) {
            chosenMime = c;
            break;
          }
        } catch {
          // Next
        }
      }

      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          lectureChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const finalMime = recorder.mimeType || chosenMime || 'audio/webm';
        const blob = new Blob(lectureChunksRef.current, { type: finalMime });
        lectureChunksRef.current = [];
        setIsAudioRecording(false);
        cleanupLectureRecorder();

        if (blob.size > MAX_LECTURE_AUDIO_BYTES) {
          setAudioError('Đoạn ghi âm vượt quá giới hạn 20MB. Anh hãy ghi ngắn hơn nhé.');
          return;
        }
        if (blob.size >= 500) {
          const ext = finalMime.includes('mp4') ? 'm4a' : 'webm';
          const previewUrl = URL.createObjectURL(blob);
          setSelectedAudioFile({
            blob,
            name: `bai-giang-${todayStr}.${ext}`,
            mimeType: finalMime,
            sizeBytes: blob.size,
            previewUrl,
          });
        }
      };

      lectureRecorderRef.current = recorder;
      recorder.start(250);
      setIsAudioRecording(true);
    } catch (err) {
      cleanupLectureRecorder();
      setAudioError(
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Anh hãy cấp quyền Micro cho trình duyệt để ghi âm trực tiếp nhé.'
          : 'Không thể khởi động Micro lúc này. Anh kiểm tra thiết bị thu âm nhé.'
      );
    }
  };

  const handleTranscribeLectureWithGemini4 = async () => {
    if (!selectedAudioFile || audioTranscribing) return;
    if (isAudioRecording) stopLectureAudioRecording();

    setAudioTranscribing(true);
    setAudioError(null);
    setAudioSummarySaved(false);
    setAudioCardsSaved(false);
    setAudioTranscriptInserted(false);

    try {
      const audioBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const res = typeof reader.result === 'string' ? reader.result : '';
          const idx = res.indexOf(',');
          resolve(idx >= 0 ? res.slice(idx + 1) : res);
        };
        reader.onerror = () => reject(new Error('Không thể đọc tệp âm thanh.'));
        reader.readAsDataURL(selectedAudioFile.blob);
      });

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...getScholarAuthHeaders(),
      };
      if (customApiKey?.trim()) {
        headers['x-gemini-api-key'] = customApiKey.trim().split(/[\r\n,;]+/)[0]?.trim() || '';
        headers['x-gemini-api-keys'] = customApiKey.trim();
      }

      const response = await fetch(resolveAiUrl('/api/ai/transcribe-lecture'), {
        method: 'POST',
        headers,
        body: JSON.stringify({
          audioBase64,
          mimeType: selectedAudioFile.mimeType,
          fileName: selectedAudioFile.name,
          title: audioLectureTitle.trim() || undefined,
          language: audioLanguage,
          subjectArea: DOMAIN_MAP[audioDomain].label,
          model: audioModel,
          customApiKey: customApiKey?.trim() || undefined,
        }),
      });

      const data = (await response.json()) as LectureTranscribeResponse & { error?: string };
      if (!response.ok) {
        throw new Error(data.error || `Lỗi máy chủ (${response.status})`);
      }

      setAudioResult(data);
      setAudioEditedTranscript(data.transcript || '');
      setAudioSelectedCards((data.flashcards || []).map(() => true));
      setAudioTargetDeckId('__new__');
      setAudioNewDeckTitle(
        audioLectureTitle.trim()
          ? `Flashcards: ${audioLectureTitle.trim()}`
          : 'Flashcards Bài giảng Gemini 4'
      );

      // Automatically fill clean transcript into the open note editor if activeNote exists and is empty/placeholder,
      // or make 1-click insertion ready right inside the modal & workspace editor
      if (activeNote && data.transcript?.trim()) {
        const cleanTranscriptBlock = `\n\n## Bản chép lời bài giảng${audioLectureTitle.trim() ? `: ${audioLectureTitle.trim()}` : ''}\n\n${data.transcript.trim()}\n`;
        const nextContent = activeNote.content.trim()
          ? `${activeNote.content.trimEnd()}${cleanTranscriptBlock}`
          : `# ${audioLectureTitle.trim() || activeNote.title || 'Bản chép lời bài giảng'}\n\n${data.transcript.trim()}\n`;
        patchActiveNote({ content: nextContent });
        setAudioTranscriptInserted(true);
      }
    } catch (err) {
      setAudioError(
        err instanceof Error
          ? err.message
          : 'Chưa chép lời được bằng Gemini 4 Audio lúc này. Anh thử lại nhé.'
      );
    } finally {
      setAudioTranscribing(false);
    }
  };

  const handleInsertTranscriptToEditor = () => {
    const cleanText = audioEditedTranscript.trim();
    if (!cleanText) return;
    const headingTitle = audioLectureTitle.trim() || 'Bản chép lời bài giảng';

    if (activeNote) {
      const block = activeNote.content.trim()
        ? `${activeNote.content.trimEnd()}\n\n## Bản chép lời: ${headingTitle}\n\n${cleanText}\n`
        : `# ${headingTitle}\n\n${cleanText}\n`;
      patchActiveNote({ content: block });
      setAudioTranscriptInserted(true);
      setWorkspaceTool('notes');
      if (editorMode === 'graph') setEditorMode('split');
      setAdvisorToast('Đã điền bản chép lời sạch vào khung biên tập Sổ tay ✨');
      return;
    }

    const newNote: Note = {
      id: createId('note'),
      title: headingTitle,
      domain: audioDomain,
      tags: ['chep-loi', 'bai-giang'],
      content: `# ${headingTitle}\n\n${cleanText}\n`,
      pinned: false,
      createdAt: todayStr,
      updatedAt: todayStr,
      nextReviewDate: addDaysToDateStr(todayStr, 3),
      reviewIntervalDays: 3,
    };
    onCreateNote(newNote);
    onSelectNote(newNote.id);
    setAudioTranscriptInserted(true);
    setWorkspaceTool('notes');
    setAdvisorToast(`Đã tạo ghi chú chép lời "${headingTitle}" trong Sổ tay ✨`);
  };

  const handleSaveAudioSummaryToNotes = () => {
    if (!audioResult) return;
    const noteTitle = audioLectureTitle.trim() || 'Tóm tắt bài giảng (Gemini 4 Audio)';
    const takeawaysSection =
      audioResult.keyTakeaways.length > 0
        ? `\n\n## Ý chính trọng tâm\n${audioResult.keyTakeaways.map((k) => `- ${k}`).join('\n')}`
        : '';
    const transcriptSection = audioEditedTranscript.trim()
      ? `\n\n---\n\n## Bản chép lời chi tiết\n\n${audioEditedTranscript.trim()}`
      : '';

    const fullMarkdown = `${audioResult.summaryMarkdown.trim()}${takeawaysSection}${transcriptSection}\n`;
    const newNote: Note = {
      id: createId('note'),
      title: noteTitle,
      domain: audioDomain,
      tags: ['bai-giang', 'gemini-4-audio'],
      content: fullMarkdown,
      pinned: false,
      nextReviewDate: addDaysToDateStr(todayStr, 2),
      reviewIntervalDays: 2,
      createdAt: todayStr,
      updatedAt: todayStr,
    };
    onCreateNote(newNote);
    onSelectNote(newNote.id);
    setWorkspaceTool('notes');
    if (editorMode === 'graph') setEditorMode('split');
    setAudioSummarySaved(true);
    setAdvisorToast(`Đã lưu bản tóm tắt chuẩn KaTeX "${noteTitle}" vào Sổ tay ✨`);
  };

  const handlePushAudioFlashcardsToSM2 = () => {
    if (!audioResult) return;
    const chosen = audioResult.flashcards
      .filter((_, idx) => audioSelectedCards[idx])
      .map((c) => ({
        front: c.front,
        back: c.back,
        example: c.hint || '',
      }));
    if (chosen.length === 0) return;

    onSaveFlashcardsDraft(
      audioTargetDeckId,
      audioNewDeckTitle.trim() || `Flashcards: ${audioLectureTitle.trim() || 'Bài giảng'}`,
      audioDomain,
      chosen
    );
    setAudioCardsSaved(true);
    setAdvisorToast(`Đã đẩy ${chosen.length} Flashcards sang Thẻ nhớ SM-2 ✨`);
  };

  const resetAudioLectureModal = () => {
    stopLectureAudioRecording();
    setSelectedAudioFile(null);
    setAudioResult(null);
    setAudioEditedTranscript('');
    setAudioError(null);
    setAudioRecordSeconds(0);
    setAudioSummarySaved(false);
    setAudioCardsSaved(false);
    setAudioTranscriptInserted(false);
  };

  return (
    <div className="h-[calc(100vh-3.5rem)] flex flex-col overflow-hidden bg-[#FAF9F6] dark:bg-[#141312]">
      {/* Study Tools Sub-tab Bar inside Sổ tay */}
      <div className="px-3.5 py-2 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#181715] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="inline-flex flex-wrap p-0.5 rounded-lg bg-[#EAE6DE] dark:bg-[#262422]">
          {(
            [
              { id: 'notes', label: 'Sổ tay', icon: BookOpen },
              { id: 'mindmap', label: 'Sơ đồ tư duy', icon: GitBranch },
              { id: 'whiteboard', label: 'Bảng nháp Toán', icon: PenTool },
              { id: 'tags', label: 'Mạng lưới #Tag', icon: Hash },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setWorkspaceTool(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition-colors whitespace-nowrap cursor-pointer ${
                workspaceTool === id
                  ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                  : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2.5">
          {onOpenMath3DStudio && (
            <button
              type="button"
              onClick={() =>
                onOpenMath3DStudio(
                  activeNote?.title ? `Vẽ mô hình Toán 3D cho: ${activeNote.title}` : undefined
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-300/80 dark:border-indigo-700/70 bg-indigo-50/90 dark:bg-indigo-950/35 text-indigo-900 dark:text-indigo-200 text-xs font-semibold hover:bg-indigo-100 transition-colors whitespace-nowrap cursor-pointer"
              title="Mở Xưởng Hình 3D Toán học (Gemini 4 3D & Genie 4)"
            >
              <Box className="w-3.5 h-3.5" />
              <span>Xưởng Hình 3D 🧊</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setAudioDomain(activeNote?.domain || 'it');
              setAudioLectureModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Chép lời bài giảng 🎙️</span>
          </button>
          <span className="hidden md:inline text-xs text-stone-600 dark:text-stone-300">
            Công cụ học tập &amp; kết nối tri thức cùng {emLower}
          </span>
        </div>
      </div>

      {workspaceTool === 'mindmap' ? (
        <MindmapTool userName={anh} />
      ) : workspaceTool === 'whiteboard' ? (
        <MathWhiteboardTool
          companionName={em}
          onSendSnapshotToTutor={onSendWhiteboardToTutor}
        />
      ) : workspaceTool === 'tags' ? (
        <TagNetworkTool
          notes={notes}
          decks={decks}
          library={library}
          quizzes={quizzes}
          onSelectNote={(noteId) => {
            onSelectNote(noteId);
            setWorkspaceTool('notes');
          }}
          onNavigate={onNavigate}
        />
      ) : (
        <div className="flex-1 min-h-0 flex overflow-hidden">
      {/* Column 1: Left Note Explorer Sidebar */}
      <aside
        className={`${
          mobileListOpen ? 'fixed inset-y-14 left-0 z-40 w-68 shadow-xl flex' : 'hidden'
        } ${
          desktopListOpen ? 'lg:flex lg:static lg:w-64 xl:w-72' : 'lg:hidden'
        } shrink-0 flex-col border-r border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#181715]`}
      >
        <div className="p-3.5 space-y-2.5 border-b border-[#E6E2DA] dark:border-[#2D2B28]">
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-[#6B655E] dark:text-[#9B958C] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm ghi chú..."
                className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9B958C] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
              />
            </div>

            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setTemplateMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 whitespace-nowrap cursor-pointer"
                title="Tạo ghi chú mới hoặc chọn mẫu"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>Mới</span>
              </button>

              {templateMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-64 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] shadow-lg p-1.5 z-50">
                  <p className="px-2.5 py-1.5 text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C]">
                    Chọn mẫu ghi chú cho {anhLower}
                  </p>
                  {NOTE_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleCreateFromTemplate(tpl)}
                      className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#F3F1EC] dark:hover:bg-[#262422] transition-colors cursor-pointer"
                    >
                      <span className="block text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                        {tpl.label}
                      </span>
                      <span className="block text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-0.5">
                        {tpl.description}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setDomainFilter('all')}
              className={`px-2 py-1 text-xs rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                domainFilter === 'all'
                  ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium'
                  : 'text-stone-600 dark:text-stone-300 hover:bg-[#EAE6DE] dark:hover:bg-[#262422]'
              }`}
            >
              Tất cả
            </button>
            {DOMAINS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDomainFilter(d.id)}
                className={`px-2 py-1 text-xs rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  domainFilter === d.id
                    ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium'
                    : 'text-stone-600 dark:text-stone-300 hover:bg-[#EAE6DE] dark:hover:bg-[#262422]'
                }`}
              >
                {d.shortLabel}
              </button>
            ))}
          </div>

          {allTags.length > 0 && (
            <select
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#141312] text-stone-700 dark:text-stone-200 focus:outline-none"
              aria-label="Lọc theo thẻ từ khóa"
            >
              <option value="all">Lọc theo thẻ: Tất cả ({allTags.length})</option>
              {allTags.map((t) => (
                <option key={t} value={t}>
                  #{t}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-4">
          {pinnedNotes.length > 0 && (
            <div>
              <p className="px-2.5 pb-1.5 text-xs font-medium text-stone-600 dark:text-stone-300">
                Đã ghim
              </p>
              <div className="space-y-0.5">
                {pinnedNotes.map((note) => (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => {
                      onSelectNote(note.id);
                      if (editorMode === 'graph') setEditorMode('preview');
                      setMobileListOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-2.5 rounded-lg transition-colors cursor-pointer ${
                      activeNote?.id === note.id
                        ? 'bg-[#FFFFFF] dark:bg-[#24221F] border border-[#E6E2DA] dark:border-[#34322E]'
                        : 'hover:bg-[#EAE6DE]/60 dark:hover:bg-[#22201E]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[13px] font-medium text-[#1C1917] dark:text-[#F2EFE9] line-clamp-2 leading-snug">
                        {note.title || 'Chưa đặt tên'}
                      </span>
                      <Pin className="w-3 h-3 shrink-0 mt-0.5 text-stone-600 dark:text-stone-300" />
                    </div>
                    <p className="mt-1 text-xs text-stone-600 dark:text-stone-300 tabular-nums truncate">
                      {DOMAIN_MAP[note.domain].icon} {DOMAIN_MAP[note.domain].shortLabel} · {formatShortDateVi(note.updatedAt)}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            {pinnedNotes.length > 0 && (
              <p className="px-2.5 pb-1.5 text-xs font-medium text-stone-600 dark:text-stone-300">
                Tất cả ghi chú
              </p>
            )}
            {regularNotes.length === 0 && pinnedNotes.length === 0 ? (
              <p className="px-3 py-6 text-xs text-center text-stone-600 dark:text-stone-300">
                Chưa có ghi chú nào khớp bộ lọc.
              </p>
            ) : (
              <div className="space-y-0.5">
                {regularNotes.map((note) => (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => {
                      onSelectNote(note.id);
                      if (editorMode === 'graph') setEditorMode('preview');
                      setMobileListOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-2.5 rounded-lg transition-colors cursor-pointer ${
                      activeNote?.id === note.id
                        ? 'bg-[#FFFFFF] dark:bg-[#24221F] border border-[#E6E2DA] dark:border-[#34322E]'
                        : 'hover:bg-[#EAE6DE]/60 dark:hover:bg-[#22201E]'
                    }`}
                  >
                    <span className="block text-[13px] font-medium text-[#1C1917] dark:text-[#F2EFE9] line-clamp-2 leading-snug">
                      {note.title || 'Chưa đặt tên'}
                    </span>
                    <p className="mt-1 text-xs text-stone-600 dark:text-stone-300 tabular-nums truncate">
                      {DOMAIN_MAP[note.domain].icon} {DOMAIN_MAP[note.domain].shortLabel} · {formatShortDateVi(note.updatedAt)}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Column 2: Center Markdown / Knowledge Graph Workspace */}
      <div className="flex-1 min-w-0 flex flex-col bg-[#FFFFFF] dark:bg-[#141312]">
        {!activeNote ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <p className="text-sm text-[#6B655E] dark:text-[#9B958C]">
              Chưa có ghi chú nào mở — {anhLower} tạo trang mới cùng {emLower} nhé ✨
            </p>
            <button
              type="button"
              onClick={() => handleCreateFromTemplate(NOTE_TEMPLATES[0])}
              className="mt-3 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
            >
              Tạo ghi chú đầu tiên
            </button>
          </div>
        ) : (
          <>
            {/* Compact Single-Row Center Toolbar */}
            <div className="px-4 py-2 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#181715]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileListOpen((v) => !v)}
                    className="lg:hidden px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Danh sách ({filteredNotes.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setDesktopListOpen((v) => !v)}
                    className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EAE6DE] dark:hover:bg-[#262422] whitespace-nowrap shrink-0 cursor-pointer"
                    title={desktopListOpen ? 'Thu gọn danh sách ghi chú' : 'Mở danh sách ghi chú'}
                    aria-label={desktopListOpen ? 'Thu gọn danh sách ghi chú' : 'Mở danh sách ghi chú'}
                  >
                    {desktopListOpen ? <PanelLeftClose className="w-3.5 h-3.5" /> : <PanelLeftOpen className="w-3.5 h-3.5" />}
                    <span>Danh sách ({filteredNotes.length})</span>
                  </button>

                  {/* View Mode Segmented Switch */}
                  <div className="inline-flex items-center p-0.5 rounded-lg bg-[#EAE6DE] dark:bg-[#262422] shrink-0">
                    {(
                      [
                        { id: 'edit', label: 'Viết', icon: PenLine },
                        { id: 'split', label: 'Chia đôi', icon: Columns2 },
                        { id: 'preview', label: 'Đọc', icon: Eye },
                        { id: 'graph', label: 'Sơ đồ', icon: Network },
                      ] as const
                    ).map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setEditorMode(id);
                          if (id === 'split' && typeof window !== 'undefined' && window.innerWidth <= 1536) {
                            setDesktopListOpen(false);
                            setTutorOpen(false);
                          }
                        }}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          editorMode === id
                            ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                            : 'text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                        }`}
                        title={label}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <div ref={editorToolsMenuRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setEditorToolsMenuOpen((v) => !v)}
                      aria-expanded={editorToolsMenuOpen}
                      aria-haspopup="menu"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Công cụ</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-stone-600 dark:text-stone-300 transition-transform duration-150 ${
                          editorToolsMenuOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {editorToolsMenuOpen && (
                      <div
                        role="menu"
                        className="absolute right-0 mt-1.5 w-60 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] shadow-lg p-1.5 z-50 space-y-0.5"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setEditorToolsMenuOpen(false);
                            setImagePromptOpen(true);
                          }}
                          disabled={illustrating}
                          className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] disabled:opacity-50 cursor-pointer"
                        >
                          {illustrating ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                          ) : (
                            <ImageIcon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                          )}
                          <span>Vẽ ảnh minh họa (Nano Banana 3)</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setEditorToolsMenuOpen(false);
                            void handleExtractCardsFromNote();
                          }}
                          disabled={cardDraftLoading}
                          className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] disabled:opacity-50 cursor-pointer"
                        >
                          {cardDraftLoading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                          ) : (
                            <Layers className="w-3.5 h-3.5 text-stone-600 dark:text-stone-300 shrink-0" />
                          )}
                          <span>Tạo thẻ Flashcard từ ghi chú</span>
                        </button>

                        {(editorMode === 'edit' || editorMode === 'split') && (
                          <div className="my-1 pt-1 border-t border-[#EFECE6] dark:border-[#262422]">
                            <p className="px-2.5 py-1 text-xs font-medium text-stone-600 dark:text-stone-300">
                              Chèn nhanh Markdown
                            </p>
                            <div className="grid grid-cols-2 gap-1 px-1 pb-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditorToolsMenuOpen(false);
                                  insertMarkdownSnippet('\n```javascript\nconsole.log("Xin chào anh");\n```\n');
                                }}
                                className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] cursor-pointer"
                              >
                                <Code className="w-3.5 h-3.5 text-stone-600 dark:text-stone-300" />
                                <span>Khối code</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditorToolsMenuOpen(false);
                                  insertMarkdownSnippet('\n| Cột 1 | Cột 2 |\n| --- | --- |\n| Nội dung | Ghi chú |\n');
                                }}
                                className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] cursor-pointer"
                              >
                                <Table2 className="w-3.5 h-3.5 text-stone-600 dark:text-stone-300" />
                                <span>Bảng</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditorToolsMenuOpen(false);
                                  insertMarkdownSnippet('[[Tên ghi chú]]');
                                }}
                                className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] cursor-pointer"
                              >
                                <Link2 className="w-3.5 h-3.5 text-stone-600 dark:text-stone-300" />
                                <span>Wiki link</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditorToolsMenuOpen(false);
                                  insertMarkdownSnippet('\n- [ ] Mục cần kiểm tra\n');
                                }}
                                className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] cursor-pointer"
                              >
                                <span className="font-mono text-stone-600 dark:text-stone-300">[ ]</span>
                                <span>Checkbox</span>
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="pt-1 border-t border-[#EFECE6] dark:border-[#262422] space-y-0.5">
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              patchActiveNote({ pinned: !activeNote.pinned });
                              setEditorToolsMenuOpen(false);
                            }}
                            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] cursor-pointer"
                          >
                            <Pin className="w-3.5 h-3.5 text-stone-600 dark:text-stone-300 shrink-0" />
                            <span>{activeNote.pinned ? 'Bỏ ghim ghi chú' : 'Ghim ghi chú'}</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              if (notes.length <= 1) return;
                              setEditorToolsMenuOpen(false);
                              onDeleteNote(activeNote.id);
                            }}
                            disabled={notes.length <= 1}
                            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#2A1515] disabled:opacity-40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Xóa ghi chú</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setTutorOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EAE6DE] dark:hover:bg-[#262422] whitespace-nowrap shrink-0 cursor-pointer"
                    title={`Ẩn/hiện Gia sư ${em}`}
                  >
                    {tutorOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
                    <span>Hỏi {emLower}</span>
                  </button>
                </div>
              </div>
            </div>

            {(cardDraftError || illustrateError) && (
              <div className="mx-4 mt-3 p-2.5 rounded-lg border border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2A1515] text-xs text-[#B91C1C] dark:text-[#FCA5A5] flex items-center justify-between gap-2">
                <span>{cardDraftError || illustrateError}</span>
                <button
                  type="button"
                  onClick={() => {
                    setCardDraftError(null);
                    setIllustrateError(null);
                  }}
                  className="cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {illustrating && (
              <div className="mx-4 mt-3 px-3.5 py-2.5 rounded-lg border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-950/20 inline-flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{em} đang vẽ ảnh minh họa cho ghi chú bằng Nano Banana 3... 🎨</span>
              </div>
            )}

            {activeIllustration && activeIllustration.versions.length > 0 && editorMode !== 'graph' && (() => {
              const currentVer =
                activeIllustration.versions[activeIllustration.activeIndex] ||
                activeIllustration.versions[0];
              const isSavedCurrent = currentVer
                ? Boolean(activeIllustration.savedVersionIds?.includes(currentVer.id))
                : false;
              return (
                <div className="mx-4 mt-3">
                  <InteractiveGeneratedImage
                    title={`Ảnh minh họa: ${activeIllustration.topic}`}
                    titleHint={activeIllustration.topic}
                    versions={activeIllustration.versions}
                    activeVersionIndex={activeIllustration.activeIndex}
                    onSelectVersion={(idx) =>
                      setIllustrationsByNote((prev) => {
                        const cur = prev[activeNote.id];
                        if (!cur) return prev;
                        return {
                          ...prev,
                          [activeNote.id]: { ...cur, activeIndex: idx },
                        };
                      })
                    }
                    onRevise={(feedback, baseVersion, reviseOptions) =>
                      handleReviseNoteIllustration(
                        activeNote.id,
                        activeNote.title,
                        feedback,
                        baseVersion,
                        reviseOptions
                      )
                    }
                    onUpdateSvgContent={(versionId, nextSvg, nextDataUrl) => {
                      const nextVersions = activeIllustration.versions.map((v) =>
                        v.id === versionId
                          ? { ...v, svgContent: nextSvg, imageUrl: nextDataUrl, outputFormat: 'svg' as const }
                          : v
                      );
                      setIllustrationsByNote((prev) => {
                        const cur = prev[activeNote.id];
                        if (!cur) return prev;
                        return {
                          ...prev,
                          [activeNote.id]: { ...cur, versions: nextVersions },
                        };
                      });
                      void saveIllustrationRecord({
                        id: `notes-${activeNote.id}`,
                        title: activeIllustration.topic,
                        source: 'notes',
                        sourceLabel: activeNote.title ? `Sổ tay · ${activeNote.title}` : 'Sổ tay tri thức',
                        activeVersionIndex: activeIllustration.activeIndex,
                        versions: nextVersions,
                        createdAt: activeIllustration.createdAt || new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                      });
                    }}
                    revising={Boolean(activeIllustration.revising)}
                    revisionError={activeIllustration.revisionError || null}
                    onClearRevisionError={() =>
                      setIllustrationsByNote((prev) => {
                        const cur = prev[activeNote.id];
                        if (!cur) return prev;
                        return {
                          ...prev,
                          [activeNote.id]: { ...cur, revisionError: null },
                        };
                      })
                    }
                    onEditPrompt={() => setImagePromptOpen(true)}
                    onSaveToNote={handleSaveNoteIllustration}
                    saved={isSavedCurrent}
                    onClose={() =>
                      setIllustrationsByNote((prev) => {
                        const next = { ...prev };
                        if (activeNote) delete next[activeNote.id];
                        return next;
                      })
                    }
                    accent="amber"
                    layout="compact-horizontal"
                    userName={anh}
                    companionName={em}
                  />
                </div>
              );
            })()}

            {editorMode === 'graph' ? (
              <div className="flex-1 min-h-0">
                <KnowledgeGraph
                  notes={notes}
                  selectedNoteId={activeNote.id}
                  onSelectNote={(id) => {
                    onSelectNote(id);
                    setEditorMode('preview');
                  }}
                />
              </div>
            ) : (
              <>
                {/* Note Title, Metadata, Tags & Incremental Reading Header */}
                <div className="w-full min-w-0 px-5 sm:px-6 pt-4 pb-3 border-b border-[#EFECE6] dark:border-[#24221F] space-y-2.5">
                  <div className="w-full min-w-0">
                    <input
                      type="text"
                      value={activeNote.title}
                      onChange={(e) => patchActiveNote({ title: e.target.value })}
                      placeholder="Tiêu đề ghi chú..."
                      className="w-full min-w-0 text-lg sm:text-xl font-editorial font-semibold leading-snug bg-transparent text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-stone-500 dark:placeholder:text-stone-400 focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs sm:text-[13px] text-stone-600 dark:text-stone-300">
                    <select
                      value={activeNote.domain}
                      onChange={(e) => patchActiveNote({ domain: e.target.value as DomainId })}
                      className="bg-transparent font-medium text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none cursor-pointer"
                    >
                      {DOMAINS.map((d) => (
                        <option key={d.id} value={d.id} className="bg-[#FAF9F6] dark:bg-[#1C1B19]">
                          {d.icon} {d.label}
                        </option>
                      ))}
                    </select>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums font-medium text-stone-600 dark:text-stone-300">
                      Cập nhật {formatShortDateVi(activeNote.updatedAt)}
                    </span>
                    <span aria-hidden="true">·</span>

                    {/* Incremental Reading Quick Scheduler */}
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock className="w-3.5 h-3.5 text-stone-600 dark:text-stone-300" />
                      <span>Đọc lại:</span>
                      {([3, 7, 21] as const).map((days) => {
                        const isSelected = activeNote.reviewIntervalDays === days && Boolean(activeNote.nextReviewDate);
                        return (
                          <button
                            key={days}
                            type="button"
                            onClick={() =>
                              patchActiveNote({
                                reviewIntervalDays: days,
                                nextReviewDate: addDaysToDateStr(todayStr, days),
                              })
                            }
                            className={`px-2 py-0.5 rounded text-xs tabular-nums transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium'
                                : 'hover:bg-[#EAE6DE] dark:hover:bg-[#262422] text-stone-600 dark:text-stone-300'
                            }`}
                            title={`Hẹn nhắc đọc lại sau ${days} ngày`}
                          >
                            +{days}ng
                          </button>
                        );
                      })}
                      {activeNote.nextReviewDate && (
                        <span className="tabular-nums font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                          ({formatShortDateVi(activeNote.nextReviewDate)})
                        </span>
                      )}
                    </span>

                    <span aria-hidden="true">·</span>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {activeNote.tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 text-xs font-medium text-stone-700 dark:text-stone-200"
                        >
                          <span>#{tag}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveTag(tag)}
                            className="text-stone-500 dark:text-stone-400 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                            aria-label={`Xóa thẻ ${tag}`}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                      <form onSubmit={handleAddTag} className="inline-flex">
                        <input
                          type="text"
                          value={tagInput}
                          onChange={(e) => setTagInput(e.target.value)}
                          placeholder="+ thêm thẻ"
                          className="w-24 text-xs bg-transparent text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-stone-500 dark:placeholder:text-stone-400 focus:outline-none"
                        />
                      </form>
                    </div>
                  </div>
                </div>

                {/* Editor / Split / Preview Body */}
                <div className="flex-1 min-h-0 flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-[#E6E2DA] dark:divide-[#2D2B28]">
                  {editorMode !== 'preview' && (
                    <div className={`${editorMode === 'split' ? 'w-full md:w-1/2 h-1/2 md:h-full' : 'w-full h-full'} min-w-0 flex flex-col`}>
                      <textarea
                        ref={textareaRef}
                        value={activeNote.content}
                        onChange={(e) => patchActiveNote({ content: e.target.value })}
                        placeholder="Viết ghi chú bằng Markdown... Dùng [[Tên ghi chú]] để liên kết tri thức."
                        spellCheck={false}
                        className="flex-1 w-full p-5 sm:p-6 bg-transparent font-mono text-[13.5px] leading-relaxed text-[#1C1917] dark:text-[#E5E0D8] placeholder:text-[#9B958C] focus:outline-none resize-none"
                      />
                    </div>
                  )}

                  {editorMode !== 'edit' && (
                    <div className={`${editorMode === 'split' ? 'w-full md:w-1/2 h-1/2 md:h-full' : 'w-full h-full'} min-w-0 overflow-y-auto p-5 sm:p-6 sm:px-7`}>
                      <div className="max-w-3xl space-y-8">
                        <MarkdownRenderer
                          content={activeNote.content}
                          onToggleCheckbox={handleToggleCheckbox}
                          onOpenWikiLink={handleOpenWikiLink}
                        />

                        {/* Backlinks Section */}
                        <div className="pt-5 border-t border-[#E6E2DA] dark:border-[#2D2B28] space-y-2.5">
                          <div className="flex items-center justify-between text-xs text-[#6B655E] dark:text-[#9B958C]">
                            <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5">
                              <Link2 className="w-3.5 h-3.5" />
                              <span>Liên kết ngược (Backlinks · {backlinks.length})</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => setEditorMode('graph')}
                              className="underline underline-offset-4 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                            >
                              Xem Sơ đồ tri thức
                            </button>
                          </div>

                          {backlinks.length === 0 ? (
                            <p className="text-xs text-[#8A837A]">
                              Chưa có ghi chú nào trỏ tới “{activeNote.title}”. Anh có thể viết{' '}
                              <code className="font-mono">[[{activeNote.title}]]</code> ở ghi chú khác để kết nối.
                            </p>
                          ) : (
                            <div className="space-y-1.5">
                              {backlinks.map((bl) => (
                                <button
                                  key={bl.id}
                                  type="button"
                                  onClick={() => onSelectNote(bl.id)}
                                  className="w-full text-left px-3 py-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] hover:border-[#1C1917] dark:hover:border-[#F2EFE9] bg-[#FAF9F6] dark:bg-[#181715] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                                >
                                  <span className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                                    {bl.title}
                                  </span>
                                  <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C] whitespace-nowrap shrink-0">
                                    {DOMAIN_MAP[bl.domain].shortLabel}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </div>

      {/* Column 3: Right Collapsible Gemini AI Tutor ("Em" accompanying "Anh") */}
      {tutorOpen && (
        <aside className="hidden md:flex w-80 xl:w-96 shrink-0 flex-col border-l border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#181715]">
          <div className="px-3 py-2.5 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <h2
                className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate"
                title={`Đang đọc cùng ${anhLower}: ${activeNote?.title || 'Chưa chọn'}`}
              >
                {em}
              </h2>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <AIModelPicker
                value={aiModel}
                onChange={onChangeAiModel}
                onOpenAdvisor={() => setAdvisorOpen(true)}
                size="sm"
                align="right"
                ariaLabel={`Chọn model AI (${activeModelTitle})`}
              />

              <button
                type="button"
                onClick={() => setTutorOpen(false)}
                className="p-1 text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] shrink-0 cursor-pointer"
                aria-label="Đóng khung Gia sư AI"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-3 border-b border-[#E6E2DA] dark:border-[#2D2B28] space-y-1.5">
            <button
              type="button"
              disabled={tutorLoading || !activeNote}
              onClick={() => handleAskTutor('feynman')}
              className="w-full text-left px-3 py-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] hover:border-[#1C1917] dark:hover:border-[#F2EFE9] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] transition-colors disabled:opacity-50 cursor-pointer"
            >
              Giải thích kiểu Feynman giúp {anhLower} ✨
            </button>
            <button
              type="button"
              disabled={tutorLoading || !activeNote}
              onClick={() => handleAskTutor('socratic')}
              className="w-full text-left px-3 py-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] hover:border-[#1C1917] dark:hover:border-[#F2EFE9] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] transition-colors disabled:opacity-50 cursor-pointer"
            >
              Hỏi đáp Socratic kiểm tra hiểu bài 📖
            </button>
            <button
              type="button"
              disabled={tutorLoading || !activeNote}
              onClick={() => handleAskTutor('key_points')}
              className="w-full text-left px-3 py-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] hover:border-[#1C1917] dark:hover:border-[#F2EFE9] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] transition-colors disabled:opacity-50 cursor-pointer"
            >
              Tóm tắt 3 ý cốt lõi nhất ☕
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {activeMessages.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <MessageSquare className="w-5 h-5 mx-auto text-[#8A837A]" />
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
                  {em} đã đọc kỹ ghi chú đang mở rồi nè ✨ {anh} cứ bấm một gợi ý phía trên hoặc hỏi bất kỳ đoạn code / khái niệm nào đang vướng nhé 💛
                </p>
              </div>
            ) : (
              activeMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={
                    msg.role === 'user'
                      ? 'ml-6 p-3 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs leading-relaxed'
                      : 'p-3.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-2'
                  }
                >
                  {msg.role === 'user' ? (
                    <p>{msg.content}</p>
                  ) : (
                    <>
                      <MarkdownRenderer content={msg.content} onOpenWikiLink={handleOpenWikiLink} compact />
                      {msg.fallbackUsed && (
                        <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] italic">
                          {msg.fallbackNotice
                            ? `☕ ${msg.fallbackNotice}`
                            : msg.fallbackReason === 'gemini_quota_fallback'
                              ? `☕ Model đang chọn vừa chạm giới hạn lượt nên ${emLower} chuyển mượt sang ${getGeminiModelShortLabel(msg.usedModel)} cho ${anhLower} nhé ✨`
                              : `☕ Model đang chọn tạm bận nên ${emLower} tự chuyển sang ${getGeminiModelShortLabel(msg.usedModel)} để trả lời ${anhLower} ngay nhé 💛`}
                        </p>
                      )}
                      <div className="pt-2 border-t border-[#EFECE6] dark:border-[#262422] flex items-center justify-between gap-2 text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                        <span className="tabular-nums inline-flex items-center gap-1.5 truncate">
                          <span>{msg.timestamp}</span>
                          {msg.usedModel && (
                            <span className="px-1.5 py-0.5 rounded bg-[#F3F1EC] dark:bg-[#262422] text-[#1C1917] dark:text-[#F2EFE9] text-[10px] font-medium">
                              {getGeminiModelShortLabel(msg.usedModel)}
                            </span>
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (!activeNote) return;
                            patchActiveNote({
                              content: `${activeNote.content}\n\n---\n### Ghi chú từ ${em}\n${msg.content}\n`,
                            });
                          }}
                          className="underline underline-offset-2 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Chèn vào cuối ghi chú
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))
            )}

            {tutorLoading && (
              <div className="flex items-center gap-2 text-xs text-[#6B655E] dark:text-[#9B958C]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{em} đang suy nghĩ trả lời {anhLower}...</span>
              </div>
            )}

            {tutorError && (
              <div className="p-2.5 rounded-lg border border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2A1515] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                {tutorError}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAskTutor('chat');
            }}
            className="p-3 border-t border-[#E6E2DA] dark:border-[#2D2B28] flex items-center gap-2"
          >
            <input
              type="text"
              value={tutorInput}
              onChange={(e) => setTutorInput(e.target.value)}
              onKeyDown={(e) => {
                if (!e.ctrlKey && !e.metaKey && !e.altKey) {
                  playTypingKeySound(e.key);
                }
              }}
              placeholder={`Hỏi ${emLower} bất kỳ điều gì về ghi chú...`}
              className="flex-1 px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9B958C] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
            />
            <button
              type="submit"
              disabled={tutorLoading || !tutorInput.trim()}
              className="p-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] disabled:opacity-40 cursor-pointer"
              aria-label="Gửi câu hỏi"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </aside>
      )}

      {/* Modal: Review Flashcards Extracted from Note */}
      {cardDraft && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#E6E2DA] dark:border-[#2D2B28]">
              <div>
                <h3 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  Thẻ Flashcard {emLower} trích xuất từ ghi chú ✨
                </h3>
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                  {anh} kiểm tra lại câu hỏi và chọn bộ thẻ lưu trữ nhé
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCardDraft(null)}
                className="p-1 text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <select
                value={cardDraft.targetDeckId}
                onChange={(e) => setCardDraft({ ...cardDraft, targetDeckId: e.target.value })}
                className="text-xs px-3 py-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
              >
                <option value="__new__">Tạo bộ thẻ mới: {cardDraft.suggestedDeckTitle}</option>
                {decks.map((dk) => (
                  <option key={dk.id} value={dk.id}>
                    Thêm vào: {dk.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto divide-y divide-[#E6E2DA] dark:divide-[#2D2B28] border border-[#E6E2DA] dark:border-[#2D2B28] rounded-lg bg-[#FFFFFF] dark:bg-[#1C1B19]">
              {cardDraft.cards.map((c, idx) => (
                <div key={idx} className="p-3.5 flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...cardDraft.selected];
                      next[idx] = !next[idx];
                      setCardDraft({ ...cardDraft, selected: next });
                    }}
                    className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                      cardDraft.selected[idx]
                        ? 'bg-[#1C1917] border-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:border-[#F2EFE9] dark:text-[#141312]'
                        : 'border-[#A8A29E]'
                    }`}
                  >
                    {cardDraft.selected[idx] && <Check className="w-3 h-3 stroke-[2.5]" />}
                  </button>
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">{c.front}</p>
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">{c.back}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCardDraft(null)}
                className="px-4 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleSaveExtractedCards}
                className="px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
              >
                Lưu {cardDraft.selected.filter(Boolean).length} thẻ vào SM-2
              </button>
            </div>
          </div>
        </div>
      )}
        </div>
      )}

      <AIModelAdvisorModal
        open={advisorOpen}
        onClose={() => setAdvisorOpen(false)}
        activeModel={aiModel}
        userName={anh}
        companionName={em}
        onSelectModel={(modelId) => {
          onChangeAiModel(modelId);
          const chosen = getAIModelDefinition(modelId);
          setAdvisorToast(`${em} đã chuyển sang ${chosen.label} — ${chosen.shortTagline} ✨`);
        }}
        onSelectNanoBanana={() => {
          setAdvisorOpen(false);
          if (activeNote) {
            setImagePromptOpen(true);
          } else {
            setAdvisorToast(
              `Anh chọn hoặc tạo một ghi chú trước rồi bấm "Vẽ ảnh minh họa (Nano Banana 3)" nhé!`
            );
          }
        }}
      />
      <CustomImagePromptModal
        open={imagePromptOpen}
        onClose={() => setImagePromptOpen(false)}
        initialPrompt={buildDefaultNoteIllustrationPrompt()}
        contextBadge={activeNote?.title || 'Ghi chú học tập'}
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
          void handleGenerateNoteIllustration(finalPrompt, userPrompt, {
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
      {/* Upgraded Gemini 4 Audio Lecture Transcriber Modal (Upload .mp3/.wav/.m4a/.ogg/.webm + MediaRecorder + Switch to Web Speech) */}
      {audioLectureModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Chép lời bài giảng bằng Gemini 4 Audio"
        >
          <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#181715] flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-[#1C1917] dark:bg-[#F2EFE9] text-[#FAF9F6] dark:text-[#141312] flex items-center justify-center shrink-0">
                  <Mic className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-editorial text-base sm:text-lg font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                    Chép lời bài giảng 🎙️ · Gemini 4 Audio
                  </h2>
                  <p className="text-xs text-[#6B655E] dark:text-[#9B958C] truncate">
                    Tải file ghi âm (.mp3, .wav, .m4a, .ogg, .webm) hoặc ghi âm MediaRecorder trực tiếp
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={audioTranscribing || isAudioRecording}
                  onClick={() => {
                    setAudioLectureModalOpen(false);
                    setTranscriberOpen(true);
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EAE6DE] dark:hover:bg-[#262422] whitespace-nowrap cursor-pointer disabled:opacity-40"
                >
                  Ghi âm trực tiếp (Web Speech)
                </button>
                <button
                  type="button"
                  disabled={audioTranscribing}
                  onClick={() => {
                    stopLectureAudioRecording();
                    setAudioLectureModalOpen(false);
                  }}
                  className="p-1.5 rounded-lg text-[#6B655E] dark:text-[#9B958C] hover:bg-[#EAE6DE] dark:hover:bg-[#262422] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer disabled:opacity-40"
                  aria-label="Đóng cửa sổ chép lời bài giảng"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
              {/* Top Controls: Source Mode + Gemini 4 Model Switch */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex p-1 rounded-lg bg-[#EAE6DE] dark:bg-[#24221F]">
                  <button
                    type="button"
                    disabled={audioTranscribing || isAudioRecording}
                    onClick={() => setAudioSourceTab('upload')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition-colors whitespace-nowrap cursor-pointer ${
                      audioSourceTab === 'upload'
                        ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-semibold'
                        : 'text-[#6B655E] dark:text-[#9B958C]'
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Tải file ghi âm</span>
                  </button>
                  <button
                    type="button"
                    disabled={audioTranscribing}
                    onClick={() => setAudioSourceTab('record')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition-colors whitespace-nowrap cursor-pointer ${
                      audioSourceTab === 'record'
                        ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-semibold'
                        : 'text-[#6B655E] dark:text-[#9B958C]'
                    }`}
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>Ghi âm MediaRecorder</span>
                  </button>
                </div>

                {/* Model Selector: Gemini 4 Neon vs Gemini 4 Hydrogen */}
                <div className="inline-flex p-1 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#181715]">
                  <button
                    type="button"
                    disabled={audioTranscribing}
                    onClick={() => setAudioModel('gemini-4-neon')}
                    className={`px-3 py-1 rounded-md text-xs transition-colors whitespace-nowrap cursor-pointer ${
                      audioModel === 'gemini-4-neon'
                        ? 'bg-[#FFFFFF] dark:bg-[#262422] text-[#1C1917] dark:text-[#F2EFE9] font-semibold'
                        : 'text-[#6B655E] dark:text-[#9B958C]'
                    }`}
                  >
                    Gemini 4 Neon · Chuẩn sâu
                  </button>
                  <button
                    type="button"
                    disabled={audioTranscribing}
                    onClick={() => setAudioModel('gemini-4-hydrogen')}
                    className={`px-3 py-1 rounded-md text-xs transition-colors whitespace-nowrap cursor-pointer ${
                      audioModel === 'gemini-4-hydrogen'
                        ? 'bg-[#FFFFFF] dark:bg-[#262422] text-[#1C1917] dark:text-[#F2EFE9] font-semibold'
                        : 'text-[#6B655E] dark:text-[#9B958C]'
                    }`}
                  >
                    Gemini 4 Hydrogen · Nhanh
                  </button>
                </div>
              </div>

              {/* Metadata Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-medium text-[#6B655E] dark:text-[#9B958C] mb-1">
                    Tên bài giảng
                  </label>
                  <input
                    type="text"
                    value={audioLectureTitle}
                    onChange={(e) => setAudioLectureTitle(e.target.value)}
                    disabled={audioTranscribing}
                    placeholder="VD: Giải tích · Tích phân bội"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B655E] dark:text-[#9B958C] mb-1">
                    Ngôn ngữ bài giảng
                  </label>
                  <select
                    value={audioLanguage}
                    onChange={(e) => setAudioLanguage(e.target.value)}
                    disabled={audioTranscribing}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none"
                  >
                    <option value="Tiếng Việt">Tiếng Việt</option>
                    <option value="English">English</option>
                    <option value="Song ngữ Việt - Anh">Song ngữ Việt - Anh</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B655E] dark:text-[#9B958C] mb-1">
                    Lĩnh vực Sổ tay
                  </label>
                  <select
                    value={audioDomain}
                    onChange={(e) => setAudioDomain(e.target.value as DomainId)}
                    disabled={audioTranscribing}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none"
                  >
                    {DOMAINS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Audio Input Zone: Upload or MediaRecorder */}
              {audioSourceTab === 'upload' ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const dropped = e.dataTransfer.files?.[0] || null;
                    handleSelectLectureAudioFile(dropped);
                  }}
                  className="p-5 rounded-xl border border-dashed border-[#D8D3C8] dark:border-[#3A3834] bg-[#FFFFFF] dark:bg-[#1C1B19] text-center space-y-2.5"
                >
                  <input
                    ref={audioFileInputRef}
                    type="file"
                    accept=".mp3,.wav,.m4a,.ogg,.webm,audio/*"
                    onChange={(e) => {
                      const chosen = e.target.files?.[0] || null;
                      handleSelectLectureAudioFile(chosen);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                  <FileAudio className="w-6 h-6 mx-auto text-[#6B655E] dark:text-[#9B958C]" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                      Tải file ghi âm bài giảng (.mp3, .wav, .m4a, .ogg, .webm)
                    </p>
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                      Kéo thả tệp vào đây hoặc chọn từ máy · Tối đa 20MB · Gửi trực tiếp tới Gemini 4 Audio
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={audioTranscribing}
                    onClick={() => audioFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#1C1917] dark:border-[#F2EFE9] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#1C1917] hover:text-[#FAF9F6] dark:hover:bg-[#F2EFE9] dark:hover:text-[#141312] transition-colors cursor-pointer disabled:opacity-40"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Chọn file ghi âm</span>
                  </button>
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex items-center gap-2 shrink-0">
                    {!isAudioRecording ? (
                      <button
                        type="button"
                        disabled={audioTranscribing}
                        onClick={() => void startLectureMediaRecorder()}
                        className="min-h-[42px] px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold inline-flex items-center gap-2 hover:opacity-90 whitespace-nowrap cursor-pointer disabled:opacity-40"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>Bắt đầu ghi âm</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={stopLectureAudioRecording}
                        className="min-h-[42px] px-4 py-2 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold inline-flex items-center gap-2 hover:bg-[#991B1B] whitespace-nowrap cursor-pointer"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>Dừng ghi âm</span>
                      </button>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 flex items-center gap-3 px-3 py-2 rounded-lg border border-[#EFECE6] dark:border-[#262422] bg-[#FAF9F6] dark:bg-[#141312]">
                    <div className="flex-1 h-7 flex items-center justify-between gap-[3px]" aria-hidden="true">
                      {audioWaveBars.map((bar, i) => (
                        <span
                          key={i}
                          style={{ height: `${isAudioRecording ? bar : 18}%` }}
                          className={`flex-1 rounded-full transition-all duration-75 ${
                            isAudioRecording
                              ? 'bg-[#B91C1C] dark:bg-[#F87171]'
                              : 'bg-[#D6D1C7] dark:bg-[#34322E]'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9] shrink-0">
                      {formatAudioClock(audioRecordSeconds)}
                    </span>
                  </div>
                </div>
              )}

              {/* Selected Audio Preview Bar */}
              {selectedAudioFile && (
                <div className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#1C1917] dark:text-[#F2EFE9]">
                      <FileAudio className="w-4 h-4 shrink-0 text-[#6B655E] dark:text-[#9B958C]" />
                      <span className="font-medium truncate">{selectedAudioFile.name}</span>
                      <span aria-hidden="true" className="text-[#8A837A]">·</span>
                      <span className="font-mono tabular-nums text-[#6B655E] dark:text-[#9B958C]">
                        {formatAudioFileSize(selectedAudioFile.sizeBytes)}
                      </span>
                    </div>
                    <audio
                      controls
                      src={selectedAudioFile.previewUrl}
                      className="w-full h-8 max-w-md"
                    />
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={audioTranscribing}
                      onClick={resetAudioLectureModal}
                      className="px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Đổi file</span>
                    </button>
                    <button
                      type="button"
                      disabled={audioTranscribing || isAudioRecording}
                      onClick={() => void handleTranscribeLectureWithGemini4()}
                      className="px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 whitespace-nowrap cursor-pointer disabled:opacity-40"
                    >
                      {audioTranscribing ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Gemini 4 đang chép lời...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Chép lời &amp; Tóm tắt KaTeX</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {audioError && (
                <div className="p-3 rounded-xl border border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2A1414] flex items-start gap-2 text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{audioError}</span>
                </div>
              )}

              {/* Gemini 4 Audio Output Results */}
              {audioResult && (
                <div className="space-y-4 pt-2 border-t border-[#E6E2DA] dark:border-[#2D2B28]">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B655E] dark:text-[#9B958C]">
                    <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Kết quả chép lời ·{' '}
                      {audioResult.usedModel === 'gemini-4-hydrogen'
                        ? 'Gemini 4 Hydrogen'
                        : 'Gemini 4 Neon'}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleInsertTranscriptToEditor}
                        className="px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EAE6DE] dark:hover:bg-[#262422] whitespace-nowrap cursor-pointer"
                      >
                        {audioTranscriptInserted
                          ? 'Đã điền vào khung biên tập ✓'
                          : 'Điền chép lời vào khung biên tập'}
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveAudioSummaryToNotes}
                        className="px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 whitespace-nowrap cursor-pointer"
                      >
                        {audioSummarySaved
                          ? 'Đã lưu tóm tắt KaTeX ✓'
                          : 'Lưu bản tóm tắt KaTeX vào Sổ tay'}
                      </button>
                      {audioResult.flashcards.length > 0 && (
                        <button
                          type="button"
                          onClick={handlePushAudioFlashcardsToSM2}
                          disabled={audioSelectedCards.filter(Boolean).length === 0}
                          className="px-3 py-1.5 rounded-lg border border-[#1C1917] dark:border-[#F2EFE9] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#1C1917] hover:text-[#FAF9F6] dark:hover:bg-[#F2EFE9] dark:hover:text-[#141312] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40"
                        >
                          {audioCardsSaved
                            ? 'Đã đẩy sang SM-2 ✓'
                            : `Đẩy ${audioSelectedCards.filter(Boolean).length} Flashcards sang SM-2`}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Clean Editable Transcript Box */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Bản chép lời sạch (có thể biên tập trực tiếp)
                    </label>
                    <textarea
                      value={audioEditedTranscript}
                      onChange={(e) => setAudioEditedTranscript(e.target.value)}
                      rows={5}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                    />
                  </div>

                  {/* Two-Column Summary KaTeX & SM-2 Flashcards */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <div className="lg:col-span-7 space-y-2.5">
                      <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        Bản tóm tắt chuẩn KaTeX &amp; Ý chính
                      </p>
                      <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] max-h-[300px] overflow-y-auto space-y-3">
                        <MarkdownRenderer content={audioResult.summaryMarkdown} compact />
                        {audioResult.keyTakeaways.length > 0 && (
                          <div className="pt-3 border-t border-[#EFECE6] dark:border-[#262422] space-y-1.5">
                            <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                              Ý chính trọng tâm
                            </p>
                            <ul className="list-disc pl-4 space-y-1 text-xs text-[#44403C] dark:text-[#D6D3CD]">
                              {audioResult.keyTakeaways.map((item, idx) => (
                                <li key={idx}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="lg:col-span-5 space-y-2.5 flex flex-col">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          Flashcards SM-2 ({audioSelectedCards.filter(Boolean).length}/
                          {audioResult.flashcards.length})
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            const all = audioSelectedCards.every(Boolean);
                            setAudioSelectedCards(audioResult.flashcards.map(() => !all));
                          }}
                          className="text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] underline cursor-pointer"
                        >
                          {audioSelectedCards.every(Boolean) ? 'Bỏ chọn hết' : 'Chọn tất cả'}
                        </button>
                      </div>

                      <div className="space-y-1.5">
                        <select
                          value={audioTargetDeckId}
                          onChange={(e) => setAudioTargetDeckId(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                        >
                          <option value="__new__">+ Tạo bộ thẻ mới</option>
                          {decks.map((dk) => (
                            <option key={dk.id} value={dk.id}>
                              Thêm vào: {dk.title}
                            </option>
                          ))}
                        </select>
                        {audioTargetDeckId === '__new__' && (
                          <input
                            type="text"
                            value={audioNewDeckTitle}
                            onChange={(e) => setAudioNewDeckTitle(e.target.value)}
                            placeholder="Tên bộ thẻ mới..."
                            className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                          />
                        )}
                      </div>

                      <div className="flex-1 max-h-[240px] overflow-y-auto divide-y divide-[#E6E2DA] dark:divide-[#2D2B28] rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                        {audioResult.flashcards.map((card, idx) => (
                          <div key={idx} className="p-3 flex items-start gap-2.5">
                            <button
                              type="button"
                              onClick={() =>
                                setAudioSelectedCards((prev) =>
                                  prev.map((v, i) => (i === idx ? !v : v))
                                )
                              }
                              className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                                audioSelectedCards[idx]
                                  ? 'bg-[#1C1917] border-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:border-[#F2EFE9] dark:text-[#141312]'
                                  : 'border-[#A8A29E]'
                              }`}
                            >
                              {audioSelectedCards[idx] && <Check className="w-3 h-3 stroke-[2.5]" />}
                            </button>
                            <div className="min-w-0 flex-1 space-y-1">
                              <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                                {card.front}
                              </p>
                              <p className="text-xs text-[#57534E] dark:text-[#A8A29E] leading-snug">
                                {card.back}
                              </p>
                              {card.hint && (
                                <p className="text-[11px] italic text-[#78716C] dark:text-[#8A847C]">
                                  Gợi ý: {card.hint}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-4 sm:px-5 py-3 border-t border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#181715] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <span className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                Động cơ âm thanh: 100%{' '}
                <strong className="text-[#1C1917] dark:text-[#F2EFE9]">
                  {audioModel === 'gemini-4-neon' ? 'Gemini 4 Neon' : 'Gemini 4 Hydrogen'}
                </strong>
              </span>
              <button
                type="button"
                disabled={audioTranscribing}
                onClick={() => {
                  stopLectureAudioRecording();
                  setAudioLectureModalOpen(false);
                }}
                className="px-4 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EAE6DE] dark:hover:bg-[#262422] cursor-pointer disabled:opacity-40"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      <LectureTranscriberModal
        open={transcriberOpen}
        onClose={() => setTranscriberOpen(false)}
        decks={decks}
        aiModel={aiModel}
        userName={anh}
        companionName={em}
        defaultDomain={activeNote?.domain || 'it'}
        onSaveNoteAndCards={({ note, saveCards, deckIdOrNew, deckTitle, cards }) => {
          onCreateNote(note);
          onSelectNote(note.id);
          setWorkspaceTool('notes');
          if (saveCards && cards.length > 0) {
            onSaveFlashcardsDraft(deckIdOrNew, deckTitle, note.domain, cards);
            setAdvisorToast(
              `${em} đã lưu Ghi chú "${note.title}" và ${cards.length} Flashcards vào SM-2 ✨`
            );
          } else {
            setAdvisorToast(`${em} đã lưu Ghi chú bài giảng "${note.title}" vào Sổ tay ✨`);
          }
        }}
      />

      <ModelAdvisorToast message={advisorToast} onDismiss={() => setAdvisorToast(null)} />
    </div>
  );
};

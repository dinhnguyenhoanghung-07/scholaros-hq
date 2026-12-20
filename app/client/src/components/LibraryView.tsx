import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Code2,
  ExternalLink,
  FileText,
  FileUp,
  Image as ImageIcon,
  Loader2,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  DOMAIN_MAP,
  DOMAINS,
  DomainId,
  LibraryResource,
  LibraryResourceType,
  LibraryStatus,
  Note,
  TutorContextInfo,
  TutorMessage,
} from '../types';
import { createId, extractYouTubeVideoId, formatShortDateVi } from '../utils/helpers';
import { addDaysToDateStr, getTodayDateStr } from '../utils/sm2';
import { MarkdownRenderer } from './MarkdownRenderer';
import { CurriculumCodeLab } from './CurriculumCodeLab';
import {
  IllustrationHistoryGallery,
  IllustrationInsertToNotesPayload,
} from './ImageStudioModals';
import { askAITutor } from '../services/aiClient';
import {
  listIllustrations,
  subscribeIllustrationHistory,
} from '../utils/illustrationHistoryStorage';

interface LibraryViewProps {
  resources: LibraryResource[];
  notes: Note[];
  userName: string;
  companionName: string;
  initialSection?: 'shelf' | 'curriculum' | 'illustrations' | null;
  onClearInitialSection?: () => void;
  initialResourceId?: string | null;
  onClearInitialResource?: () => void;
  onAddResource: (res: LibraryResource) => void;
  onUpdateResource: (res: LibraryResource) => void;
  onDeleteResource: (id: string) => void;
  onCreateNote: (note: Note) => void;
  onUpdateNote: (note: Note) => void;
  onOpenNoteInWorkspace: (noteId: string) => void;
  onInsertIllustrationToNotes?: (payload: IllustrationInsertToNotesPayload) => string | void;
  onActiveContextChange?: (ctx: TutorContextInfo | null) => void;
  onOpenStudyPackImporter?: (subjectId?: string) => void;
}

const TYPE_LABELS: Record<LibraryResourceType, string> = {
  book: 'Sách',
  pdf: 'Tệp PDF',
  video: 'Khóa học Video',
  doc: 'Tài liệu kỹ thuật',
};

const STATUS_LABELS: Record<LibraryStatus, string> = {
  studying: 'Đang học',
  paused: 'Tạm dừng',
  completed: 'Hoàn thành',
};

function isSafeExternalLink(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  resources,
  notes,
  userName,
  companionName,
  initialSection,
  onClearInitialSection,
  initialResourceId,
  onClearInitialResource,
  onAddResource,
  onUpdateResource,
  onDeleteResource,
  onCreateNote,
  onUpdateNote,
  onOpenNoteInWorkspace,
  onInsertIllustrationToNotes,
  onActiveContextChange,
  onOpenStudyPackImporter,
}) => {
  const todayStr = getTodayDateStr();
  const anh = userName || 'Anh';
  const em = companionName || 'Em';
  const anhLower = anh.toLowerCase();
  const emLower = em.toLowerCase();

  const [section, setSection] = useState<'shelf' | 'curriculum' | 'illustrations'>('shelf');
  const [illustrationCount, setIllustrationCount] = useState<number>(0);
  const [savedIllustrationNotice, setSavedIllustrationNotice] = useState<{
    noteId: string;
    title: string;
  } | null>(null);
  const savedNoticeTimerRef = useRef<number | null>(null);
  const [typeFilter, setTypeFilter] = useState<LibraryResourceType | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<LibraryStatus | 'all'>('all');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [rightPaneTab, setRightPaneTab] = useState<'notes' | 'ai'>('notes');
  const [noteViewMode, setNoteViewMode] = useState<'edit' | 'preview'>('edit');

  useEffect(() => {
    return () => {
      if (savedNoticeTimerRef.current) {
        window.clearTimeout(savedNoticeTimerRef.current);
      }
    };
  }, []);

  const handleInsertIllustrationToNotes = (payload: IllustrationInsertToNotesPayload) => {
    const { record, version, versionIndex } = payload;
    const baseTitle = (record.title || 'Ảnh minh họa AI').trim();
    const versionSuffix = record.versions.length > 1 ? ` (Bản ${versionIndex + 1})` : '';
    const noteTitle = `${baseTitle}${versionSuffix}`;

    let createdNoteId = '';
    if (onInsertIllustrationToNotes) {
      const returnedId = onInsertIllustrationToNotes(payload);
      if (typeof returnedId === 'string' && returnedId) {
        createdNoteId = returnedId;
      }
    } else {
      const safeAlt = noteTitle.replace(/[\[\]]/g, '').trim() || 'Ảnh minh họa AI';
      const captionText = (version.caption || '').trim();
      const promptText = (version.userPrompt || version.feedback || version.prompt || '').trim();
      const contentLines: string[] = [
        `# ${noteTitle}`,
        '',
        `![${safeAlt}](${version.imageUrl})`,
      ];
      if (captionText) {
        contentLines.push('', `> **Chú thích:** ${captionText}`);
      }
      if (promptText && promptText !== captionText) {
        contentLines.push('', `**Mô tả tạo ảnh:** ${promptText}`);
      }
      if (record.sourceLabel) {
        contentLines.push('', `_Nguồn: ${record.sourceLabel} · Lưu từ Thư viện Ảnh minh họa AI_`);
      }

      createdNoteId = createId('note');
      const newNote: Note = {
        id: createdNoteId,
        title: noteTitle,
        domain: 'it',
        tags: ['anh-minh-hoa'],
        content: contentLines.join('\n'),
        pinned: false,
        createdAt: todayStr,
        updatedAt: todayStr,
        nextReviewDate: addDaysToDateStr(todayStr, 3),
        reviewIntervalDays: 3,
      };
      onCreateNote(newNote);
    }

    if (createdNoteId) {
      setSavedIllustrationNotice({ noteId: createdNoteId, title: noteTitle });
      if (savedNoticeTimerRef.current) {
        window.clearTimeout(savedNoticeTimerRef.current);
      }
      savedNoticeTimerRef.current = window.setTimeout(() => {
        setSavedIllustrationNotice((prev) => (prev?.noteId === createdNoteId ? null : prev));
      }, 8000);
    }
  };

  useEffect(() => {
    let active = true;
    const syncCount = async () => {
      const items = await listIllustrations();
      if (active) setIllustrationCount(items.length);
    };
    void syncCount();
    const unsubscribe = subscribeIllustrationHistory(() => {
      void syncCount();
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (
      initialSection === 'curriculum' ||
      initialSection === 'shelf' ||
      initialSection === 'illustrations'
    ) {
      setSection(initialSection);
      setActiveId(null);
      onClearInitialSection?.();
    }
  }, [initialSection, onClearInitialSection]);

  useEffect(() => {
    if (!initialResourceId) return;
    const target = resources.find((r) => r.id === initialResourceId);
    if (target) {
      setSection('shelf');
      setActiveId(target.id);
      setRightPaneTab('notes');
    }
    onClearInitialResource?.();
  }, [initialResourceId, resources, onClearInitialResource]);

  // Local PDF Blob URL inside Split-Pane Reader (cleaned up automatically)
  const [localPdfUrl, setLocalPdfUrl] = useState<string | null>(null);
  const [localPdfName, setLocalPdfName] = useState<string | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  // Split Reader AI Chat
  const [chatByResource, setChatByResource] = useState<Record<string, TutorMessage[]>>({});
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Add Resource Modal
  const [addOpen, setAddOpen] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formAuthor, setFormAuthor] = useState('');
  const [formType, setFormType] = useState<LibraryResourceType>('book');
  const [formDomain, setFormDomain] = useState<DomainId>('it');
  const [formTotal, setFormTotal] = useState(250);
  const [formUnit, setFormUnit] = useState('trang');
  const [formUrl, setFormUrl] = useState('');
  const [formText, setFormText] = useState('');
  const [pendingPdfFile, setPendingPdfFile] = useState<File | null>(null);
  const [loadedLocalFileName, setLoadedLocalFileName] = useState<string | null>(null);
  const [isDragOverDropzone, setIsDragOverDropzone] = useState(false);
  const modalFileInputRef = useRef<HTMLInputElement | null>(null);

  const detectedFormYtId = useMemo(
    () => (formUrl.trim() ? extractYouTubeVideoId(formUrl.trim()) : null),
    [formUrl]
  );

  useEffect(() => {
    return () => {
      if (localPdfUrl) URL.revokeObjectURL(localPdfUrl);
    };
  }, [localPdfUrl]);

  useEffect(() => {
    if (!addOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFormTitle('');
        setFormAuthor('');
        setFormUrl('');
        setFormText('');
        setPendingPdfFile(null);
        setLoadedLocalFileName(null);
        setIsDragOverDropzone(false);
        setAddOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [addOpen]);

  const activeResource = useMemo(
    () => resources.find((r) => r.id === activeId) || null,
    [resources, activeId]
  );

  const linkedNote = useMemo(() => {
    if (!activeResource?.linkedNoteId) return null;
    return notes.find((n) => n.id === activeResource.linkedNoteId) || null;
  }, [notes, activeResource]);

  useEffect(() => {
    if (!onActiveContextChange) return;
    if (section === 'curriculum') return;
    if (!activeResource) {
      onActiveContextChange(null);
      return;
    }
    const contentParts = [
      `Tài liệu: ${activeResource.title} (${activeResource.authorOrSource})`,
      `Tiến độ: ${activeResource.progressCurrent}/${activeResource.progressTotal} ${activeResource.unitLabel}`,
    ];
    if (activeResource.textContent) {
      contentParts.push(`Nội dung đang đọc:\n${activeResource.textContent.slice(0, 2600)}`);
    }
    if (linkedNote?.content) {
      contentParts.push(`Ghi chú đi kèm:\n${linkedNote.content.slice(0, 1400)}`);
    }
    onActiveContextChange({
      id: `lib-${activeResource.id}`,
      kind: 'library',
      label: `Thư viện · ${activeResource.title}`,
      title: activeResource.title,
      content: contentParts.join('\n\n'),
      domain: activeResource.domain,
    });
  }, [activeResource, linkedNote, onActiveContextChange]);

  const handleOpenReader = (res: LibraryResource) => {
    setActiveId(res.id);
    setRightPaneTab('notes');
    setChatError(null);
    if (!res.linkedNoteId || !notes.some((n) => n.id === res.linkedNoteId)) {
      const noteId = createId('note');
      const newNote: Note = {
        id: noteId,
        title: `Ghi chú: ${res.title}`,
        domain: res.domain,
        tags: ['thư-viện', res.type],
        content: `# ${res.title}\n\nNguồn: *${res.authorOrSource}*\n\n## Ý tâm đắc khi đọc\n- \n\n## Câu hỏi cần đào sâu thêm\n- [ ] Kiểm chứng lại khái niệm cốt lõi\n`,
        pinned: false,
        nextReviewDate: addDaysToDateStr(todayStr, 3),
        reviewIntervalDays: 3,
        createdAt: todayStr,
        updatedAt: todayStr,
      };
      onCreateNote(newNote);
      onUpdateResource({ ...res, linkedNoteId: noteId, updatedAt: todayStr });
    }
  };

  const handleUploadLocalPdf = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.type !== 'application/pdf') return;
    if (localPdfUrl) URL.revokeObjectURL(localPdfUrl);
    const url = URL.createObjectURL(file);
    setLocalPdfUrl(url);
    setLocalPdfName(file.name);
    e.target.value = '';
  };

  const handleStepProgress = (res: LibraryResource, delta: number) => {
    const nextCurrent = Math.max(0, Math.min(res.progressTotal, res.progressCurrent + delta));
    const nextStatus: LibraryStatus =
      nextCurrent >= res.progressTotal ? 'completed' : res.status === 'completed' ? 'studying' : res.status;
    onUpdateResource({
      ...res,
      progressCurrent: nextCurrent,
      status: nextStatus,
      updatedAt: todayStr,
    });
  };

  const handleIngestLocalFile = async (file: File) => {
    const lowerName = file.name.toLowerCase();
    const isPdf = file.type === 'application/pdf' || lowerName.endsWith('.pdf');
    const isText =
      lowerName.endsWith('.txt') ||
      lowerName.endsWith('.md') ||
      lowerName.endsWith('.markdown') ||
      file.type.startsWith('text/');

    if (!isPdf && !isText) return;

    const baseTitle = file.name.replace(/\.(pdf|txt|md|markdown)$/i, '').replace(/[_-]+/g, ' ').trim();
    setLoadedLocalFileName(file.name);

    if (isPdf) {
      setPendingPdfFile(file);
      if (!formTitle.trim()) setFormTitle(baseTitle || file.name);
      setFormType('pdf');
      setFormUnit('trang');
      if (!formAuthor.trim()) setFormAuthor('Tệp PDF cục bộ');
      if (!formText.trim()) {
        const sizeKb = Math.max(1, Math.round(file.size / 1024));
        setFormText(`Tệp PDF cục bộ: **${file.name}** (~${sizeKb} KB). Anh có thể mở ngay trong Trình đọc chia đôi để vừa đọc vừa ghi chú cùng ${emLower}.`);
      }
      return;
    }

    try {
      const rawText = await file.text();
      setPendingPdfFile(null);
      if (!formTitle.trim()) setFormTitle(baseTitle || file.name);
      setFormType('doc');
      setFormUnit('mục');
      if (!formAuthor.trim()) setFormAuthor('Tài liệu Markdown / Text');
      setFormText(rawText.slice(0, 40000));
    } catch {
      // Ignore unreadable file
    }
  };

  const resetAddForm = () => {
    setFormTitle('');
    setFormAuthor('');
    setFormUrl('');
    setFormText('');
    setPendingPdfFile(null);
    setLoadedLocalFileName(null);
    setIsDragOverDropzone(false);
    setAddOpen(false);
  };

  const createResourceFromForm = (openImmediately: boolean) => {
    if (!formTitle.trim()) return;
    const noteId = openImmediately ? createId('note') : undefined;
    const newRes: LibraryResource = {
      id: createId('lib'),
      title: formTitle.trim(),
      authorOrSource: formAuthor.trim() || 'Tài liệu cá nhân',
      type: formType,
      domain: formDomain,
      status: 'studying',
      progressCurrent: 0,
      progressTotal: Math.max(1, formTotal),
      unitLabel: formUnit.trim() || 'trang',
      url: formUrl.trim() || undefined,
      textContent: formText.trim() || undefined,
      linkedNoteId: noteId,
      createdAt: todayStr,
      updatedAt: todayStr,
    };

    if (openImmediately && noteId) {
      const newNote: Note = {
        id: noteId,
        title: `Ghi chú: ${newRes.title}`,
        domain: newRes.domain,
        tags: ['thư-viện', newRes.type],
        content: `# ${newRes.title}\n\nNguồn: *${newRes.authorOrSource}*\n\n## Ý tâm đắc khi đọc\n- \n\n## Câu hỏi cần đào sâu thêm\n- [ ] Kiểm chứng lại khái niệm cốt lõi\n`,
        pinned: false,
        nextReviewDate: addDaysToDateStr(todayStr, 3),
        reviewIntervalDays: 3,
        createdAt: todayStr,
        updatedAt: todayStr,
      };
      onCreateNote(newNote);
    }

    onAddResource(newRes);

    if (openImmediately) {
      if (pendingPdfFile) {
        if (localPdfUrl) URL.revokeObjectURL(localPdfUrl);
        const blobUrl = URL.createObjectURL(pendingPdfFile);
        setLocalPdfUrl(blobUrl);
        setLocalPdfName(pendingPdfFile.name);
      }
      setActiveId(newRes.id);
      setRightPaneTab('notes');
      setChatError(null);
    }

    resetAddForm();
  };

  const handleCreateResource = (e: React.FormEvent) => {
    e.preventDefault();
    createResourceFromForm(false);
  };

  const handleAskInReader = async (action: 'feynman' | 'key_points' | 'chat') => {
    if (!activeResource || chatLoading) return;
    setChatError(null);
    const promptDisplay =
      action === 'feynman'
        ? `${em} giải thích phần tài liệu này thật dễ hiểu giúp ${anhLower} nhé.`
        : action === 'key_points'
          ? `${em} chắt lọc 3 ý cốt lõi từ tài liệu và ghi chú của ${anhLower} nhé.`
          : chatInput.trim();

    if (!promptDisplay) return;
    const history = chatByResource[activeResource.id] || [];
    const userMsg: TutorMessage = {
      id: createId('msg'),
      role: 'user',
      content: promptDisplay,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };
    const nextHistory = [...history, userMsg];
    setChatByResource((prev) => ({ ...prev, [activeResource.id]: nextHistory }));
    if (action === 'chat') setChatInput('');
    setChatLoading(true);

    try {
      const combinedContext = [
        activeResource.textContent ? `Nội dung tài liệu:\n${activeResource.textContent}` : '',
        activeResource.url ? `Liên kết tài liệu: ${activeResource.url}` : '',
        linkedNote ? `Ghi chú của anh:\n${linkedNote.content}` : '',
      ]
        .filter(Boolean)
        .join('\n\n---\n\n');

      const res = await askAITutor({
        noteTitle: activeResource.title,
        noteContent: combinedContext || activeResource.title,
        action,
        message: action === 'chat' ? promptDisplay : undefined,
        history: history.map((h) => ({ role: h.role, content: h.content })),
        userName: anh,
        companionName: em,
      });

      const replyMsg: TutorMessage = {
        id: createId('msg'),
        role: 'assistant',
        content: res.reply,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      };
      setChatByResource((prev) => ({ ...prev, [activeResource.id]: [...nextHistory, replyMsg] }));
    } catch (err) {
      setChatError(err instanceof Error ? err.message : `${em} chưa trả lời được lúc này, ${anhLower} thử lại nhé 💛`);
    } finally {
      setChatLoading(false);
    }
  };

  // ---------------- SPLIT-PANE READER VIEW ----------------
  if (activeResource) {
    const ytId = activeResource.url ? extractYouTubeVideoId(activeResource.url) : null;
    const pct = Math.min(100, Math.round((activeResource.progressCurrent / Math.max(1, activeResource.progressTotal)) * 100));
    const readerMessages = chatByResource[activeResource.id] || [];

    return (
      <div className="h-[calc(100vh-3.5rem)] flex flex-col bg-[#FAF9F6] dark:bg-[#141312]">
        {/* Reader Header Bar */}
        <div className="px-4 py-2.5 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#181715] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setActiveId(null)}
              className="inline-flex items-center gap-1.5 text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Thư viện</span>
            </button>
            <span className="text-[#D6D1C8] dark:text-[#3A3733]">/</span>
            <h1 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
              {activeResource.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
            {/* Progress Quick Stepper */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] tabular-nums">
              <span className="text-[#6B655E] dark:text-[#9B958C]">
                {activeResource.progressCurrent}/{activeResource.progressTotal} {activeResource.unitLabel} ({pct}%)
              </span>
              <button
                type="button"
                onClick={() => handleStepProgress(activeResource, 1)}
                className="px-1.5 py-0.5 rounded bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium cursor-pointer"
                title={`Tăng tiến độ thêm 1 ${activeResource.unitLabel}`}
              >
                +1
              </button>
              <button
                type="button"
                onClick={() => handleStepProgress(activeResource, 5)}
                className="px-1.5 py-0.5 rounded border border-[#D8D3C8] dark:border-[#34322E] text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
                title={`Tăng tiến độ thêm 5 ${activeResource.unitLabel}`}
              >
                +5
              </button>
            </div>

            {linkedNote && (
              <button
                type="button"
                onClick={() =>
                  onUpdateNote({
                    ...linkedNote,
                    reviewIntervalDays: 7,
                    nextReviewDate: addDaysToDateStr(todayStr, 7),
                    updatedAt: todayStr,
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EAE6DE] dark:hover:bg-[#262422] whitespace-nowrap cursor-pointer"
                title="Đánh dấu đọc lại ngắt quãng sau 7 ngày"
              >
                <CalendarClock className="w-3.5 h-3.5" />
                <span>
                  {linkedNote.nextReviewDate
                    ? `Đọc lại ${formatShortDateVi(linkedNote.nextReviewDate)}`
                    : 'Hẹn đọc lại (+7ng)'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Split-Pane Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E6E2DA] dark:divide-[#2D2B28]">
          {/* Left Pane: Source Reader (Video / PDF / Text Doc) */}
          <div className="lg:col-span-7 min-h-0 flex flex-col bg-[#FAF9F6] dark:bg-[#141312] overflow-y-auto p-5 sm:p-6 space-y-5">
            {/* Local PDF Loader Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E6E2DA] dark:border-[#2D2B28] text-xs">
              <span className="text-[#6B655E] dark:text-[#9B958C]">
                {TYPE_LABELS[activeResource.type]} · {activeResource.authorOrSource}
              </span>
              <div className="flex items-center gap-2">
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept="application/pdf"
                  onChange={handleUploadLocalPdf}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => pdfInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EAE6DE] dark:hover:bg-[#262422] whitespace-nowrap cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{localPdfName ? `Đổi PDF (${localPdfName})` : 'Mở tệp PDF cục bộ'}</span>
                </button>
                {isSafeExternalLink(activeResource.url) && (
                  <a
                    href={activeResource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] underline underline-offset-4 whitespace-nowrap"
                  >
                    <span>Mở nguồn gốc</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>

            {/* Safe YouTube Embed */}
            {ytId && (
              <div className="aspect-video w-full rounded-xl overflow-hidden border border-[#E6E2DA] dark:border-[#2D2B28] bg-black">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${ytId}`}
                  title={activeResource.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            )}

            {/* Local PDF Preview */}
            {localPdfUrl && (
              <div className="h-[62vh] rounded-xl overflow-hidden border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF]">
                <iframe src={localPdfUrl} title={localPdfName || 'PDF Reader'} className="w-full h-full" />
              </div>
            )}

            {/* Structured Document / Book Excerpt Text */}
            {activeResource.textContent ? (
              <div className="p-6 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                <MarkdownRenderer content={activeResource.textContent} />
              </div>
            ) : !ytId && !localPdfUrl ? (
              <div className="p-8 rounded-xl border border-dashed border-[#D8D3C8] dark:border-[#34322E] text-center space-y-3">
                <FileText className="w-6 h-6 mx-auto text-[#8A837A]" />
                <p className="text-sm text-[#6B655E] dark:text-[#9B958C]">
                  {anh} có thể tải tệp PDF từ máy tính lên nút phía trên, hoặc dán trích đoạn văn bản vào tài liệu để đọc song song cùng {emLower} 📖
                </p>
                <textarea
                  rows={5}
                  placeholder="Dán nội dung chương sách / tài liệu kỹ thuật tại đây để lưu đọc ngoại tuyến..."
                  onBlur={(e) => {
                    if (e.target.value.trim()) {
                      onUpdateResource({
                        ...activeResource,
                        textContent: e.target.value.trim(),
                        updatedAt: todayStr,
                      });
                    }
                  }}
                  className="w-full p-3 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                />
              </div>
            ) : null}
          </div>

          {/* Right Pane: Linked Markdown Note OR Ask Em (Gemini AI) */}
          <div className="lg:col-span-5 min-h-0 flex flex-col bg-[#FFFFFF] dark:bg-[#181715]">
            <div className="px-4 py-2.5 border-b border-[#E6E2DA] dark:border-[#2D2B28] flex items-center justify-between gap-2">
              <div className="inline-flex p-0.5 rounded-lg bg-[#EAE6DE] dark:bg-[#262422]">
                <button
                  type="button"
                  onClick={() => setRightPaneTab('notes')}
                  className={`px-3 py-1 rounded-md text-xs transition-colors whitespace-nowrap cursor-pointer ${
                    rightPaneTab === 'notes'
                      ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                      : 'text-[#6B655E] dark:text-[#9B958C]'
                  }`}
                >
                  Ghi chú liên kết
                </button>
                <button
                  type="button"
                  onClick={() => setRightPaneTab('ai')}
                  className={`px-3 py-1 rounded-md text-xs transition-colors whitespace-nowrap cursor-pointer ${
                    rightPaneTab === 'ai'
                      ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                      : 'text-[#6B655E] dark:text-[#9B958C]'
                  }`}
                >
                  Hỏi {emLower} ✨
                </button>
              </div>

              {rightPaneTab === 'notes' && linkedNote && (
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setNoteViewMode((m) => (m === 'edit' ? 'preview' : 'edit'))}
                    className="text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                  >
                    {noteViewMode === 'edit' ? 'Xem trước' : 'Soạn thảo'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenNoteInWorkspace(linkedNote.id)}
                    className="underline underline-offset-4 text-[#1C1917] dark:text-[#F2EFE9] whitespace-nowrap cursor-pointer"
                  >
                    Mở trong Sổ tay
                  </button>
                </div>
              )}
            </div>

            {rightPaneTab === 'notes' && linkedNote ? (
              <div className="flex-1 min-h-0 flex flex-col">
                {noteViewMode === 'edit' ? (
                  <textarea
                    value={linkedNote.content}
                    onChange={(e) =>
                      onUpdateNote({
                        ...linkedNote,
                        content: e.target.value,
                        updatedAt: todayStr,
                      })
                    }
                    placeholder="Ghi chú song song ngay khi đọc..."
                    className="flex-1 w-full p-5 bg-transparent font-mono text-[13px] leading-relaxed text-[#1C1917] dark:text-[#E5E0D8] focus:outline-none resize-none"
                  />
                ) : (
                  <div className="flex-1 overflow-y-auto p-5">
                    <MarkdownRenderer content={linkedNote.content} compact />
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 min-h-0 flex flex-col">
                <div className="p-3 border-b border-[#E6E2DA] dark:border-[#2D2B28] flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={chatLoading}
                    onClick={() => handleAskInReader('feynman')}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs hover:border-[#1C1917] dark:hover:border-[#F2EFE9] cursor-pointer"
                  >
                    Giải thích dễ hiểu ✨
                  </button>
                  <button
                    type="button"
                    disabled={chatLoading}
                    onClick={() => handleAskInReader('key_points')}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs hover:border-[#1C1917] dark:hover:border-[#F2EFE9] cursor-pointer"
                  >
                    Tóm tắt 3 ý chính ☕
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {readerMessages.length === 0 ? (
                    <p className="py-8 text-center text-xs text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
                      {em} đang đọc cùng {anhLower} nè 📖 Gặp đoạn nào khó hiểu trong “{activeResource.title}”, {anhLower} hỏi {emLower} ngay bên dưới nhé 💛
                    </p>
                  ) : (
                    readerMessages.map((m) => (
                      <div
                        key={m.id}
                        className={
                          m.role === 'user'
                            ? 'ml-6 p-3 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs'
                            : 'p-3.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]'
                        }
                      >
                        {m.role === 'user' ? (
                          <p>{m.content}</p>
                        ) : (
                          <MarkdownRenderer content={m.content} compact />
                        )}
                      </div>
                    ))
                  )}
                  {chatLoading && (
                    <div className="flex items-center gap-2 text-xs text-[#6B655E]">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{em} đang đọc và phân tích giúp {anhLower}...</span>
                    </div>
                  )}
                  {chatError && (
                    <p className="p-2.5 rounded-lg bg-[#FEF2F2] dark:bg-[#2A1515] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                      {chatError}
                    </p>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleAskInReader('chat');
                  }}
                  className="p-3 border-t border-[#E6E2DA] dark:border-[#2D2B28] flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={`Hỏi ${emLower} về đoạn đang đọc...`}
                    className="flex-1 px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={chatLoading || !chatInput.trim()}
                    className="p-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] disabled:opacity-40 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ---------------- LIBRARY SHELF OVERVIEW ----------------
  const filtered = resources.filter((r) => {
    if (typeFilter !== 'all' && r.type !== typeFilter) return false;
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    return true;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
      <div className="space-y-4 pb-5 border-b border-[#E6E2DA] dark:border-[#2D2B28]">
        {/* Row 1: Spacious full-width title + compact right-aligned actions */}
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="min-w-0 flex-1 max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-tight">
              {section === 'curriculum'
                ? 'Giáo trình & Luyện Code'
                : section === 'illustrations'
                  ? 'Kho ảnh minh họa AI'
                  : 'Thư viện học tập & Đọc song song'}
            </h1>
            <p className="mt-1.5 text-sm text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
              {section === 'curriculum'
                ? `Học C++ bài bản, Toán Cao Cấp & Toán Rời Rạc kèm trình biên dịch GCC/Python chấm test case thật cùng ${emLower}.`
                : section === 'illustrations'
                  ? `Xem lại toàn bộ sơ đồ & tranh minh họa Nano Banana 3 đã vẽ ở mọi nơi trong ScholarOS — phóng to, đổi phiên bản, sửa chữ SVG, tải PNG/SVG hoặc quản lý cùng ${emLower}.`
                  : `Lưu trữ sách, PDF, khóa học Video và tài liệu kỹ thuật — mở trình đọc chia đôi để vừa đọc vừa ghi chú cùng ${emLower}.`}
            </p>
          </div>

          {section === 'shelf' && (
            <div className="flex flex-wrap items-center gap-2 shrink-0 lg:pt-1">
              {onOpenStudyPackImporter && (
                <button
                  type="button"
                  onClick={() => onOpenStudyPackImporter()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-indigo-400/80 dark:border-indigo-700/70 bg-indigo-50/90 dark:bg-indigo-950/35 text-xs font-semibold text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100/90 dark:hover:bg-indigo-950/55 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  <FileUp className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden">Nhập PDF → Bài học AI</span>
                  <span className="hidden sm:inline">Nhập PDF / Đề cương → Bài học AI</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Thêm tài liệu mới</span>
              </button>
            </div>
          )}
        </div>

        {/* Row 2: Dedicated full-width tab switcher (never squeezes the title) */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap p-1 rounded-xl bg-[#F3F1EC] dark:bg-[#22201E]">
            <button
              type="button"
              onClick={() => setSection('shelf')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs transition-colors whitespace-nowrap cursor-pointer ${
                section === 'shelf'
                  ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium shadow-xs'
                  : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Tài liệu &amp; Đọc đôi</span>
            </button>
            <button
              type="button"
              onClick={() => setSection('curriculum')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs transition-colors whitespace-nowrap cursor-pointer ${
                section === 'curriculum'
                  ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium shadow-xs'
                  : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
              }`}
            >
              <Code2 className="w-3.5 h-3.5 shrink-0" />
              <span>Giáo trình &amp; Luyện Code</span>
            </button>
            <button
              type="button"
              onClick={() => setSection('illustrations')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs transition-colors whitespace-nowrap cursor-pointer ${
                section === 'illustrations'
                  ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium shadow-xs'
                  : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Ảnh minh họa AI ({illustrationCount})</span>
            </button>
          </div>
        </div>
      </div>

      {section === 'curriculum' ? (
        <CurriculumCodeLab
          userName={anh}
          companionName={em}
          onActiveContextChange={onActiveContextChange}
        />
      ) : section === 'illustrations' ? (
        <div className="space-y-3.5">
          {savedIllustrationNotice && (
            <div className="p-3 sm:px-4 rounded-xl border border-emerald-500/40 bg-emerald-50/90 dark:bg-emerald-950/35 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 min-w-0 text-xs text-emerald-950 dark:text-emerald-100">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="truncate">
                  Đã lưu <strong>{savedIllustrationNotice.title}</strong> vào Sổ tay với tag{' '}
                  <code className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-[11px]">#anh-minh-hoa</code>
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenNoteInWorkspace(savedIllustrationNotice.noteId)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-[11px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
                >
                  <span>Mở Sổ tay</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setSavedIllustrationNotice(null)}
                  className="p-1 rounded-md text-emerald-800/70 dark:text-emerald-200/70 hover:text-emerald-950 dark:hover:text-emerald-50 cursor-pointer"
                  aria-label="Đóng thông báo"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          <IllustrationHistoryGallery
            columns={3}
            userName={anh}
            companionName={em}
            onInsertToNotes={handleInsertIllustrationToNotes}
          />
        </div>
      ) : (
        <>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'book', 'video', 'doc', 'pdf'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs transition-colors whitespace-nowrap cursor-pointer ${
                typeFilter === t
                  ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium'
                  : 'text-[#6B655E] dark:text-[#9B958C] hover:bg-[#EAE6DE] dark:hover:bg-[#22201E]'
              }`}
            >
              {t === 'all' ? 'Tất cả nguồn' : TYPE_LABELS[t]}
            </button>
          ))}
        </div>

        <div className="inline-flex p-0.5 rounded-lg bg-[#F3F1EC] dark:bg-[#22201E]">
          {(['all', 'studying', 'paused', 'completed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 rounded-md text-xs transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                  : 'text-[#6B655E] dark:text-[#9B958C]'
              }`}
            >
              {st === 'all' ? 'Mọi trạng thái' : STATUS_LABELS[st]}
            </button>
          ))}
        </div>
      </div>

      {/* Resource Cards */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-2">
          <BookOpen className="w-6 h-6 mx-auto text-[#8A837A]" />
          <p className="text-sm text-[#6B655E] dark:text-[#9B958C]">
            Chưa có tài liệu nào trong mục này — {anhLower} thêm sách hay khóa học mới nhé ✨
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((res) => {
            const pct = Math.min(100, Math.round((res.progressCurrent / Math.max(1, res.progressTotal)) * 100));
            return (
              <div
                key={res.id}
                className="p-6 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6B655E] dark:text-[#9B958C]">
                    <span>
                      {DOMAIN_MAP[res.domain].icon} {DOMAIN_MAP[res.domain].shortLabel} · {TYPE_LABELS[res.type]} · {STATUS_LABELS[res.status]}
                    </span>
                    {res.type === 'video' ? <Video className="w-3.5 h-3.5 shrink-0" /> : <BookOpen className="w-3.5 h-3.5 shrink-0" />}
                  </div>
                  <h2 className="mt-2 text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    {res.title}
                  </h2>
                  <p className="mt-1 text-xs text-[#6B655E] dark:text-[#9B958C]">{res.authorOrSource}</p>
                </div>

                <div className="space-y-3.5">
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums mb-1.5">
                      <span>
                        Tiến độ: {res.progressCurrent} / {res.progressTotal} {res.unitLabel}
                      </span>
                      <span className="font-mono font-medium text-[#1C1917] dark:text-[#F2EFE9]">{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#EAE6DE] dark:bg-[#2A2825] overflow-hidden">
                      <div
                        className="h-full bg-[#1C1917] dark:bg-[#F2EFE9] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EFECE6] dark:border-[#262422]">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenReader(res)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium whitespace-nowrap cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Mở Trình đọc chia đôi</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStepProgress(res, 1)}
                        className="px-2.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-mono tabular-nums text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] cursor-pointer"
                      >
                        +1 {res.unitLabel}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <select
                        value={res.status}
                        onChange={(e) =>
                          onUpdateResource({
                            ...res,
                            status: e.target.value as LibraryStatus,
                            updatedAt: todayStr,
                          })
                        }
                        className="text-xs px-2 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#6B655E] dark:text-[#9B958C]"
                      >
                        <option value="studying">Đang học</option>
                        <option value="paused">Tạm dừng</option>
                        <option value="completed">Hoàn thành</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => onDeleteResource(res.id)}
                        className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 sm:p-1.5 inline-flex items-center justify-center text-[#8A837A] hover:text-[#B91C1C] cursor-pointer"
                        aria-label="Xóa tài liệu"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
        </>
      )}

      {/* Add Resource Modal (1-step Quick Add + Drag & Drop Dropzone) */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={resetAddForm}
        >
          <form
            onSubmit={handleCreateResource}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-6 space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  Thêm tài liệu vào Thư viện 📖
                </h3>
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                  Kéo thả PDF / TXT / MD hoặc dán link YouTube để {emLower} mở trình đọc song song giúp {anhLower}
                </p>
              </div>
              <button
                type="button"
                onClick={resetAddForm}
                aria-label="Đóng"
                className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 sm:p-1 inline-flex items-center justify-center rounded-lg text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Drag-and-Drop File Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOverDropzone(true);
              }}
              onDragLeave={() => setIsDragOverDropzone(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOverDropzone(false);
                const droppedFile = e.dataTransfer.files?.[0];
                if (droppedFile) void handleIngestLocalFile(droppedFile);
              }}
              onClick={() => modalFileInputRef.current?.click()}
              className={`p-4 rounded-xl border border-dashed transition-colors text-center cursor-pointer space-y-1.5 ${
                isDragOverDropzone
                  ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#EAE6DE]/70 dark:bg-[#262422]'
                  : 'border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] hover:border-[#A8A29E]'
              }`}
            >
              <input
                ref={modalFileInputRef}
                type="file"
                accept=".pdf,.txt,.md"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleIngestLocalFile(file);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <Upload className="w-5 h-5 mx-auto text-[#6B655E] dark:text-[#9B958C]" />
              {loadedLocalFileName ? (
                <p className="text-xs font-medium text-[#15803D] dark:text-[#4ADE80]">
                  Đã nạp tệp: {loadedLocalFileName} {pendingPdfFile ? '(PDF sẵn sàng mở đọc ngay)' : '(đã đọc nội dung Markdown/Text)'}
                </p>
              ) : (
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                  Kéo thả tệp <strong className="text-[#1C1917] dark:text-[#F2EFE9]">.PDF, .TXT, .MD</strong> vào đây hoặc nhấn để chọn từ máy
                </p>
              )}
            </div>

            <div className="space-y-3">
              <input
                type="text"
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Tên sách, video, PDF hoặc tài liệu..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
              />
              <input
                type="text"
                value={formAuthor}
                onChange={(e) => setFormAuthor(e.target.value)}
                placeholder="Tác giả / Nguồn (VD: MDN, YouTube...)"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <select
                  value={formType}
                  onChange={(e) => {
                    const nextType = e.target.value as LibraryResourceType;
                    setFormType(nextType);
                    setFormUnit(nextType === 'video' ? 'bài' : nextType === 'doc' ? 'mục' : 'trang');
                  }}
                  className="px-2.5 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                >
                  <option value="book">Sách</option>
                  <option value="pdf">PDF</option>
                  <option value="video">Video</option>
                  <option value="doc">Tài liệu</option>
                </select>

                <select
                  value={formDomain}
                  onChange={(e) => setFormDomain(e.target.value as DomainId)}
                  className="px-2.5 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                >
                  {DOMAINS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.shortLabel}
                    </option>
                  ))}
                </select>

                <input
                  type="number"
                  min={1}
                  value={formTotal}
                  onChange={(e) => setFormTotal(Number(e.target.value) || 10)}
                  className="px-2.5 py-2 text-xs font-mono tabular-nums rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                  title="Tổng số trang / bài"
                />

                <input
                  type="text"
                  value={formUnit}
                  onChange={(e) => setFormUnit(e.target.value)}
                  placeholder="Đơn vị"
                  className="px-2.5 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                />
              </div>

              <div className="space-y-1">
                <input
                  type="url"
                  value={formUrl}
                  onChange={(e) => {
                    const nextUrl = e.target.value;
                    setFormUrl(nextUrl);
                    const yt = extractYouTubeVideoId(nextUrl.trim());
                    if (yt) {
                      setFormType('video');
                      setFormUnit('bài');
                    }
                  }}
                  placeholder="Dán link YouTube hoặc đường dẫn tài liệu..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                />
                {detectedFormYtId && (
                  <p className="text-[11px] text-[#15803D] dark:text-[#4ADE80]">
                    ✓ Đã nhận diện YouTube ID ({detectedFormYtId}) — sẽ nhúng video vào Trình đọc chia đôi ▶
                  </p>
                )}
              </div>

              <textarea
                rows={3}
                value={formText}
                onChange={(e) => setFormText(e.target.value)}
                placeholder="Trích đoạn nội dung hoặc mục lục Markdown (tùy chọn)..."
                className="w-full p-3 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={resetAddForm}
                className="px-4 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={!formTitle.trim()}
                className="px-4 py-2 rounded-lg border border-[#1C1917] dark:border-[#F2EFE9] text-[#1C1917] dark:text-[#F2EFE9] text-xs font-medium disabled:opacity-40 cursor-pointer"
              >
                Thêm vào Thư viện
              </button>
              <button
                type="button"
                disabled={!formTitle.trim()}
                onClick={() => createResourceFromForm(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-40 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Thêm & Mở đọc ngay</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

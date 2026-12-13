import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  Edit3,
  FileUp,
  MessageCircleHeart,
  Plus,
  Sparkles,
  Target,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import {
  SkillCategory,
  SkillMilestone,
  SkillTrack,
  SubjectColorToken,
} from '../types';
import type { DirectFlashcardInput } from '../App';
import {
  SKILLS_STORAGE_KEY,
  SKILL_CATEGORY_META,
  SKILL_STARTER_IDEAS,
  SkillStarterIdea,
  loadSkillTracksSafe,
  saveSkillTracks,
} from '../utils/skillsStorage';
import { createId } from '../utils/helpers';
import { playSoftTap, playSuccessChime } from '../utils/audio';

const HolisticCurriculumView = lazy(() =>
  import('./skills/HolisticCurriculumView').then((m) => ({
    default: m.HolisticCurriculumView,
  }))
);

export interface SkillsHubViewProps {
  userName: string;
  companionName: string;
  onAskTutorForSkill: (prompt: string) => void;
  onStartFocusForSkill: (skillName: string) => void;
  onOpenStudyPackImporter?: () => void;
  onAddFlashcardsDirect?: (input: DirectFlashcardInput) => {
    added: number;
    skippedDuplicates: number;
  };
}

const COLOR_BADGE: Record<SubjectColorToken, string> = {
  indigo: 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-200 dark:border-indigo-800/70',
  amber: 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/45 dark:text-amber-200 dark:border-amber-800/70',
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/45 dark:text-emerald-200 dark:border-emerald-800/70',
  rose: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/45 dark:text-rose-200 dark:border-rose-800/70',
  slate: 'bg-stone-100 text-stone-800 border-stone-200 dark:bg-stone-800/70 dark:text-stone-200 dark:border-stone-700',
  violet: 'bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/45 dark:text-violet-200 dark:border-violet-800/70',
};

const ICON_OPTIONS = ['🎯', '🎤', '🧠', '⏳', '🛠️', '✍️', '🤝', '📈', '💡', '⚡'];
const COLOR_OPTIONS: Array<{ id: SubjectColorToken; label: string }> = [
  { id: 'indigo', label: 'Chàm' },
  { id: 'emerald', label: 'Ngọc' },
  { id: 'amber', label: 'Hổ phách' },
  { id: 'violet', label: 'Tím' },
  { id: 'rose', label: 'San hô' },
  { id: 'slate', label: 'Than' },
];

export const SkillsHubView: React.FC<SkillsHubViewProps> = ({
  userName,
  companionName,
  onAskTutorForSkill,
  onStartFocusForSkill,
  onOpenStudyPackImporter,
  onAddFlashcardsDirect,
}) => {
  const [initialSafe] = useState(loadSkillTracksSafe);
  const [tracks, setTracks] = useState<SkillTrack[]>(initialSafe.tracks);
  const [corruptedRaw, setCorruptedRaw] = useState<string | null>(initialSafe.corruptedRaw);
  const [saveError, setSaveError] = useState(Boolean(initialSafe.unavailable));
  const [hubMode, setHubMode] = useState<'curriculum' | 'personal'>('curriculum');
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | SkillCategory>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Create / Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<SkillCategory>('communication');
  const [formOutcome, setFormOutcome] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formIcon, setFormIcon] = useState('🎯');
  const [formColor, setFormColor] = useState<SubjectColorToken>('indigo');

  // Detail state: new milestone input
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== null && event.key !== SKILLS_STORAGE_KEY) return;
      const next = loadSkillTracksSafe();
      setTracks(next.tracks);
      setCorruptedRaw(next.corruptedRaw);
      setSaveError(Boolean(next.unavailable));
      setConfirmDeleteId(null);
      setModalOpen(false);
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  useEffect(() => {
    setNewMilestoneTitle('');
    setConfirmDeleteId(null);
  }, [selectedSkillId]);

  const updateTracks = (update: (prev: SkillTrack[]) => SkillTrack[]) => {
    const next = update(tracks);
    if (corruptedRaw !== null || !saveSkillTracks(next)) {
      setSaveError(true);
      return false;
    }
    setSaveError(false);
    setTracks(next);
    return true;
  };

  const handleResetCorruptedTracks = () => {
    const current = loadSkillTracksSafe();
    if (current.corruptedRaw !== corruptedRaw || !saveSkillTracks([], { allowOverwriteCorruption: true })) {
      setSaveError(true);
      return;
    }
    setTracks([]);
    setCorruptedRaw(null);
    setSaveError(false);
  };

  const warning = saveError && (
    <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
      Không thể lưu mục tiêu. Hãy kiểm tra dung lượng và quyền lưu trữ của trình duyệt.
    </p>
  );

  const activeTrack = useMemo(
    () => tracks.find((t) => t.id === selectedSkillId) || null,
    [tracks, selectedSkillId]
  );

  useEffect(() => {
    if (categoryFilter !== 'all' && !tracks.some(t => t.category === categoryFilter)) {
      setCategoryFilter('all');
    }
  }, [tracks, categoryFilter]);

  const filteredTracks = useMemo(() => {
    if (categoryFilter === 'all') return tracks;
    return tracks.filter((t) => t.category === categoryFilter);
  }, [tracks, categoryFilter]);

  const totalStats = useMemo(() => {
    const totalMilestones = tracks.reduce((sum, t) => sum + t.milestones.length, 0);
    const doneMilestones = tracks.reduce(
      (sum, t) => sum + t.milestones.filter((m) => m.completed).length,
      0
    );
    const pct = totalMilestones > 0 ? Math.round((doneMilestones / totalMilestones) * 100) : 0;
    return { totalMilestones, doneMilestones, pct };
  }, [tracks]);

  const openCreateModal = (idea?: SkillStarterIdea) => {
    if (corruptedRaw !== null) return;
    playSoftTap();
    setEditingId(null);
    setFormName(idea?.name || '');
    setFormCategory(idea?.category || 'communication');
    setFormOutcome(idea?.targetOutcome || '');
    setFormDescription(idea?.description || '');
    setFormIcon(idea?.icon || '🎯');
    setFormColor(idea?.colorToken || 'indigo');
    setModalOpen(true);
  };

  const openEditModal = (track: SkillTrack) => {
    playSoftTap();
    setEditingId(track.id);
    setFormName(track.name);
    setFormCategory(track.category);
    setFormOutcome(track.targetOutcome);
    setFormDescription(track.description);
    setFormIcon(track.icon || '🎯');
    setFormColor(track.colorToken || 'indigo');
    setModalOpen(true);
  };

  const handleSaveSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim();
    if (!cleanName) return;
    const now = new Date().toISOString();

    if (editingId) {
      if (!updateTracks((prev) =>
        prev.map((t) =>
          t.id === editingId
            ? {
                ...t,
                name: cleanName,
                category: formCategory,
                targetOutcome: formOutcome.trim(),
                description: formDescription.trim(),
                icon: formIcon,
                colorToken: formColor,
                updatedAt: now,
              }
            : t
        )
      )) return;
    } else {
      const created: SkillTrack = {
        id: createId('skill'),
        name: cleanName,
        category: formCategory,
        targetOutcome: formOutcome.trim() || 'Thành thạo qua thực hành đều đặn mỗi tuần',
        description: formDescription.trim(),
        icon: formIcon,
        colorToken: formColor,
        milestones: [],
        practiceLog: '',
        createdAt: now,
        updatedAt: now,
      };
      if (!updateTracks((prev) => [created, ...prev])) return;
      setHubMode('personal');
      setCategoryFilter('all');
      setSelectedSkillId(created.id);
    }

    playSuccessChime();
    setModalOpen(false);
  };

  const handleDeleteSkill = (id: string) => {
    if (!updateTracks((prev) => prev.filter((t) => t.id !== id))) return;
    if (selectedSkillId === id) {
      setSelectedSkillId(null);
    }
    setConfirmDeleteId(null);
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrack) return;
    const clean = newMilestoneTitle.trim();
    if (!clean) return;
    const nextItem: SkillMilestone = {
      id: createId('sm'),
      title: clean,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    if (!updateTracks((prev) =>
      prev.map((t) =>
        t.id === activeTrack.id
          ? {
              ...t,
              milestones: [...t.milestones, nextItem],
              updatedAt: new Date().toISOString(),
            }
          : t
      )
    )) return;
    setNewMilestoneTitle('');
    playSoftTap();
  };

  const handleToggleMilestone = (milestoneId: string) => {
    if (!activeTrack) return;
    playSoftTap();
    updateTracks((prev) =>
      prev.map((t) =>
        t.id === activeTrack.id
          ? {
              ...t,
              milestones: t.milestones.map((m) =>
                m.id === milestoneId ? { ...m, completed: !m.completed } : m
              ),
              updatedAt: new Date().toISOString(),
            }
          : t
      )
    );
  };

  const handleDeleteMilestone = (milestoneId: string) => {
    if (!activeTrack) return;
    updateTracks((prev) =>
      prev.map((t) =>
        t.id === activeTrack.id
          ? {
              ...t,
              milestones: t.milestones.filter((m) => m.id !== milestoneId),
              updatedAt: new Date().toISOString(),
            }
          : t
      )
    );
  };

  const handlePracticeLogChange = (value: string) => {
    if (!activeTrack) return;
    updateTracks((prev) =>
      prev.map((t) =>
        t.id === activeTrack.id
          ? { ...t, practiceLog: value, updatedAt: new Date().toISOString() }
          : t
      )
    );
  };

  const modalEl = modalOpen ? (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={() => setModalOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label={editingId ? 'Chỉnh sửa kỹ năng' : 'Thêm kỹ năng mới'}
    >
      <form
        onSubmit={handleSaveSkill}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] overflow-hidden shadow-xl"
      >
        <div className="px-5 py-4 border-b border-[#E6E2DA] dark:border-[#2D2B28] flex items-center justify-between">
          <h2 className="text-base font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            {editingId ? 'Cập nhật kỹ năng' : 'Thêm kỹ năng mới ✨'}
          </h2>
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            className="p-1 text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5 max-h-[75vh] overflow-y-auto">
          <div>
            <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">
              Tên kỹ năng
            </label>
            <input
              type="text"
              required
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="VD: Thuyết trình kỹ thuật, Tư duy phản biện, Git & Linux..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">
                Nhóm kỹ năng
              </label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value as SkillCategory)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
              >
                {(Object.keys(SKILL_CATEGORY_META) as SkillCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {SKILL_CATEGORY_META[cat].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">
                Mục tiêu đầu ra
              </label>
              <input
                type="text"
                value={formOutcome}
                onChange={(e) => setFormOutcome(e.target.value)}
                placeholder="VD: Trình bày trôi chảy 10 phút"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">
              Mô tả / Cách rèn luyện
            </label>
            <textarea
              rows={2}
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              placeholder="Ghi ngắn nội dung trọng tâm hoặc thói quen rèn luyện kỹ năng này..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">
                Biểu tượng
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ICON_OPTIONS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setFormIcon(ic)}
                    className={`w-8 h-8 rounded-lg border text-sm flex items-center justify-center cursor-pointer ${
                      formIcon === ic
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]'
                    }`}
                  >
                    {ic}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">
                Màu nhãn
              </label>
              <div className="flex flex-wrap gap-1.5">
                {COLOR_OPTIONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setFormColor(c.id)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                      formColor === c.id
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#C7C2BA]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[#E6E2DA] dark:border-[#2D2B28] flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            className="px-3.5 py-2 text-xs text-[#6B655E] dark:text-[#9B958C] cursor-pointer"
          >
            Hủy
          </button>
          {warning}
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
          >
            {editingId ? 'Lưu thay đổi' : 'Tạo kỹ năng'}
          </button>
        </div>
      </form>
    </div>
  ) : null;

  // DETAIL VIEW
  if (activeTrack) {
    const meta = SKILL_CATEGORY_META[activeTrack.category];
    const doneCount = activeTrack.milestones.filter((m) => m.completed).length;
    const totalCount = activeTrack.milestones.length;
    const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-6 sm:py-8 pb-24 space-y-6">
        {modalEl}
        {!modalOpen && warning}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setSelectedSkillId(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Tất cả kỹ năng</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                onAskTutorForSkill(
                  `Hãy giúp anh thiết kế lộ trình thực hành 4 bước và 3 bài tập thực tế cho kỹ năng "${activeTrack.name}" với mục tiêu: "${activeTrack.targetOutcome}".`
                );
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-600 text-white hover:bg-amber-700 text-xs font-semibold cursor-pointer"
            >
              <MessageCircleHeart className="w-3.5 h-3.5" />
              <span>Hỏi {companionName} lập lộ trình</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                onStartFocusForSkill(activeTrack.name);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:border-indigo-400 cursor-pointer"
            >
              <Timer className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Focus 25p luyện kỹ năng</span>
            </button>
            <button
              type="button"
              onClick={() => openEditModal(activeTrack)}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs text-[#57534E] dark:text-[#C7C2BA] cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Sửa</span>
            </button>
          </div>
        </div>

        {/* Detail Hero */}
        <section className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <span className="w-11 h-11 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] flex items-center justify-center text-xl shrink-0">
                {activeTrack.icon}
              </span>
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full border text-[11px] font-medium ${meta.badgeClass}`}
                  >
                    {meta.label}
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  {activeTrack.name}
                </h1>
                {activeTrack.description && (
                  <p className="text-xs text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
                    {activeTrack.description}
                  </p>
                )}
              </div>
            </div>

            <div className="text-right shrink-0">
              <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">Tiến độ thật</p>
              <p className="text-xl font-editorial font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                {pct}%
              </p>
              <p className="text-[11px] text-[#8A837A] dark:text-[#9B958C] tabular-nums">
                {doneCount}/{totalCount} cột mốc
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl border border-[#EFECE6] dark:border-[#2A2825] bg-[#FAF9F6] dark:bg-[#141312] flex items-center gap-2 text-xs">
            <Target className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">Mục tiêu:</span>
            <span className="text-[#57534E] dark:text-[#C7C2BA]">{activeTrack.targetOutcome}</span>
          </div>

          <div className="h-2 rounded-full bg-[#EFECE6] dark:bg-[#262420] overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 7: Milestones / Practice Checklist */}
          <section className="lg:col-span-7 rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                Cột mốc &amp; Bài tập thực hành ({doneCount}/{totalCount})
              </h2>
            </div>

            <form onSubmit={handleAddMilestone} className="flex gap-2">
              <input
                type="text"
                value={newMilestoneTitle}
                onChange={(e) => setNewMilestoneTitle(e.target.value)}
                placeholder="Thêm bước rèn luyện mới (VD: Quay video thuyết trình 3 phút)..."
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
              />
              <button
                type="submit"
                disabled={!newMilestoneTitle.trim()}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-45 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm</span>
              </button>
            </form>

            {activeTrack.milestones.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-[#D8D3C8] dark:border-[#34322E] text-center space-y-2">
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                  Chưa có cột mốc nào. Anh có thể tự thêm từng bước hoặc nhờ {companionName} gợi ý lộ trình thực hành cho kỹ năng này.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {activeTrack.milestones.map((m) => (
                  <div
                    key={m.id}
                    className="px-3.5 py-2.5 rounded-xl border border-[#EFECE6] dark:border-[#2A2825] bg-[#FAF9F6] dark:bg-[#141312] flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleMilestone(m.id)}
                      className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      {m.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-[#8A837A] dark:text-[#78716C] shrink-0" />
                      )}
                      <span
                        className={`text-xs leading-snug ${
                          m.completed
                            ? 'line-through text-[#8A837A] dark:text-[#78716C]'
                            : 'text-[#1C1917] dark:text-[#F2EFE9]'
                        }`}
                      >
                        {m.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMilestone(m.id)}
                      className="p-1 text-[#8A837A] hover:text-rose-600 cursor-pointer"
                      aria-label="Xóa cột mốc"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Right 5: Practice Log / Notes */}
          <section className="lg:col-span-5 rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                Nhật ký rèn luyện &amp; Ghi chú
              </h2>
              <span className="text-[11px] text-emerald-700 dark:text-emerald-400">
                {saveError ? 'Chưa lưu được' : 'Tự lưu tức thì'}
              </span>
            </div>
            <textarea
              rows={10}
              value={activeTrack.practiceLog}
              onChange={(e) => handlePracticeLogChange(e.target.value)}
              placeholder={`Ghi lại điều rút ra, tài liệu hay hoặc bài tập anh vừa luyện cho "${activeTrack.name}"...`}
              className="w-full px-3.5 py-3 text-xs rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed resize-y"
            />
          </section>
        </div>
      </div>
    );
  }

  // OVERVIEW VIEW
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-7 sm:py-9 pb-24 space-y-6">
      {modalEl}
      {!modalOpen && warning}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <p className="text-xs font-medium text-[#6B655E] dark:text-[#9B958C] flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              Phát triển toàn diện · 24 bài thực chiến &amp; {tracks.length} mục tiêu riêng
            </span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-editorial font-medium tracking-tight text-[#1C1917] dark:text-[#F2EFE9]">
            Phát triển toàn diện cùng {(userName || 'anh').toLowerCase()}
          </h1>
          <p className="text-xs text-[#6B655E] dark:text-[#9B958C] max-w-2xl">
            Gồm Phần 1 (Phát triển Kỹ năng sống &amp; hiệu suất) + Phần 2 (Kiến thức nền tảng sinh viên), đi kèm không gian mục tiêu cá nhân của riêng anh.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenStudyPackImporter && (
            <button
              type="button"
              onClick={onOpenStudyPackImporter}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-indigo-400/80 dark:border-indigo-700/70 bg-indigo-50/90 dark:bg-indigo-950/40 text-xs font-semibold text-indigo-900 dark:text-indigo-200 cursor-pointer"
            >
              <FileUp className="w-3.5 h-3.5" />
              <span>Nhập tài liệu AI</span>
            </button>
          )}
          <button
            type="button"
            disabled={corruptedRaw !== null}
            onClick={() => openCreateModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm mục tiêu riêng</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher: Curriculum vs Personal Tracks */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            playSoftTap();
            setHubMode('curriculum');
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
            hubMode === 'curriculum'
              ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
              : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#C7C2BA] hover:border-amber-400'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>🌱 Lộ trình Phát triển toàn diện (24 bài)</span>
        </button>
        <button
          type="button"
          onClick={() => {
            playSoftTap();
            setHubMode('personal');
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
            hubMode === 'personal'
              ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
              : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#C7C2BA] hover:border-indigo-400'
          }`}
        >
          <Target className="w-3.5 h-3.5" />
          <span>🎯 Mục tiêu cá nhân của anh ({tracks.length})</span>
        </button>
      </div>

      {corruptedRaw !== null && (
        <div className="rounded-2xl border border-amber-300 dark:border-amber-700/70 bg-amber-50/90 dark:bg-amber-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <p className="font-semibold text-amber-950 dark:text-amber-100">
                Phát hiện dữ liệu mục tiêu cá nhân cũ chưa đúng định dạng
              </p>
              <p className="text-amber-900/80 dark:text-amber-200/80">
                Hệ thống đã khóa tự động ghi đè để không làm mất dữ liệu cũ của anh. Anh có thể sao chép đoạn dữ liệu gốc rồi xác nhận tạo bản sao lưu &amp; khởi tạo lại danh sách.
              </p>
              <textarea readOnly aria-label="Dữ liệu mục tiêu gốc" value={corruptedRaw} />
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetCorruptedTracks}
            className="px-3.5 py-2 rounded-xl bg-amber-700 text-white text-xs font-semibold hover:bg-amber-800 shrink-0 cursor-pointer"
          >
            Lưu backup &amp; làm mới danh sách
          </button>
        </div>
      )}

      {hubMode === 'curriculum' ? (
        <Suspense
          fallback={
            <div className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-6 text-xs text-[#6B655E] dark:text-[#9B958C]">
              Đang tải lộ trình Phát triển toàn diện...
            </div>
          }
        >
          <HolisticCurriculumView
            userName={userName}
            companionName={companionName}
            onAskTutorForSkill={onAskTutorForSkill}
            onStartFocusForSkill={onStartFocusForSkill}
            onAddFlashcardsDirect={onAddFlashcardsDirect}
          />
        </Suspense>
      ) : (
        <>

      {/* Real Summary Strip */}
      <section className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Tổng quan rèn luyện kỹ năng (100% dữ liệu thật)</span>
          </p>
          <p className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
            {tracks.length} kỹ năng đã tạo · {totalStats.doneMilestones}/{totalStats.totalMilestones} cột mốc thực hành hoàn thành ({totalStats.pct}%)
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            onAskTutorForSkill(
              'Anh muốn bắt đầu phát triển thêm kỹ năng bổ trợ song song với việc học C++ và TOEIC. Hãy gợi ý cho anh 3 kỹ năng thực tế nhất và cách luyện 15 phút mỗi ngày.'
            )
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 dark:border-amber-700/80 bg-[#FFFBEB] dark:bg-[#261E10] text-xs font-semibold text-amber-950 dark:text-amber-200 cursor-pointer self-start sm:self-center"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Hỏi {companionName} tư vấn lộ trình kỹ năng</span>
        </button>
      </section>

      {tracks.length === 0 ? (
        /* Clean Ready-to-Grow Empty Starter State */
        <section className="rounded-2xl border border-dashed border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] p-6 sm:p-8 space-y-6">
          <div className="max-w-xl space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-[11px] font-semibold text-amber-900 dark:text-amber-200">
              <Award className="w-3 h-3" />
              <span>Không gian mở sẵn · Chờ anh cập nhật dần</span>
            </span>
            <h2 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              Chưa có kỹ năng nào được thêm (0% dữ liệu giả)
            </h2>
            <p className="text-xs text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
              Khi nào anh muốn thêm kỹ năng mới (ví dụ: Thuyết trình, Quản lý thời gian, Tư duy phản biện, Git/Linux...), anh có thể tự bấm <strong>Thêm kỹ năng mới</strong> hoặc chọn 1 gợi ý bên dưới để tạo khung nhanh và rèn luyện từng bước.
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B655E] dark:text-[#9B958C]">
              Gợi ý mẫu điền nhanh (chỉ tạo khi anh bấm)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {SKILL_STARTER_IDEAS.map((idea) => (
                <button
                  key={idea.name}
                  type="button"
                  disabled={corruptedRaw !== null}
                  onClick={() => openCreateModal(idea)}
                  className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] hover:border-indigo-400 text-left space-y-1.5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base">{idea.icon}</span>
                    <span className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
                      + Dùng mẫu này
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    {idea.name}
                  </p>
                  <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] line-clamp-2">
                    {idea.targetOutcome}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                categoryFilter === 'all'
                  ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                  : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#C7C2BA]'
              }`}
            >
              Tất cả ({tracks.length})
            </button>
            {(Object.keys(SKILL_CATEGORY_META) as SkillCategory[]).map((cat) => {
              const count = tracks.filter((t) => t.category === cat).length;
              if (count === 0) return null;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                    categoryFilter === cat
                      ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                      : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#C7C2BA]'
                  }`}
                >
                  {SKILL_CATEGORY_META[cat].shortLabel} ({count})
                </button>
              );
            })}
          </div>

          {/* Skills Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredTracks.map((track) => {
              const done = track.milestones.filter((m) => m.completed).length;
              const total = track.milestones.length;
              const pct = total > 0 ? Math.round((done / total) * 100) : 0;
              const meta = SKILL_CATEGORY_META[track.category];
              return (
                <div
                  key={track.id}
                  className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 flex flex-col justify-between gap-4 hover:border-indigo-400/70 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-9 h-9 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] flex items-center justify-center text-base shrink-0">
                          {track.icon}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[10.5px] font-medium truncate ${
                            COLOR_BADGE[track.colorToken] || meta.badgeClass
                          }`}
                        >
                          {meta.shortLabel}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(track)}
                          className="p-1.5 rounded-lg text-[#8A837A] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                          title="Sửa kỹ năng"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteId === track.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteSkill(track.id)}
                              className="px-2 py-1 rounded bg-rose-600 text-white text-[10px] font-semibold cursor-pointer"
                            >
                              Xóa
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="p-1 text-[#8A837A] cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(track.id)}
                            className="p-1.5 rounded-lg text-[#8A837A] hover:text-rose-600 cursor-pointer"
                            title="Xóa kỹ năng"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        setSelectedSkillId(track.id);
                      }}
                      className="block w-full text-left space-y-1.5 cursor-pointer"
                    >
                      <h3 className="text-base font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                        {track.name}
                      </h3>
                      <p className="text-xs text-[#6B655E] dark:text-[#9B958C] line-clamp-2">
                        {track.targetOutcome}
                      </p>
                    </button>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-[#EFECE6] dark:border-[#2A2825]">
                    <div className="flex items-center justify-between text-[11px] text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                      <span>
                        {done}/{total} cột mốc thực hành
                      </span>
                      <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#EFECE6] dark:bg-[#262420] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        setSelectedSkillId(track.id);
                      }}
                      className="w-full py-2 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] hover:border-indigo-400 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
                    >
                      Mở lộ trình &amp; Nhật ký luyện tập →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
        </>
      )}
    </div>
  );
};

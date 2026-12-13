import { SkillCategory, SkillTrack, SubjectColorToken } from '../types';

export const SKILLS_STORAGE_KEY = 'scholaros_skills_hub_v1';

export const SKILL_CATEGORY_META: Record<
  SkillCategory,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  communication: {
    label: 'Giao tiếp & Thuyết trình',
    shortLabel: 'Giao tiếp',
    badgeClass:
      'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-200 dark:border-indigo-800/70',
  },
  thinking: {
    label: 'Tư duy & Giải quyết vấn đề',
    shortLabel: 'Tư duy',
    badgeClass:
      'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/45 dark:text-amber-200 dark:border-amber-800/70',
  },
  productivity: {
    label: 'Quản lý thời gian & Học sâu',
    shortLabel: 'Hiệu suất',
    badgeClass:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/45 dark:text-emerald-200 dark:border-emerald-800/70',
  },
  'tech-tools': {
    label: 'Công cụ Dev & Thực chiến',
    shortLabel: 'Công cụ',
    badgeClass:
      'bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/45 dark:text-violet-200 dark:border-violet-800/70',
  },
  career: {
    label: 'Hồ sơ, Phỏng vấn & Làm việc nhóm',
    shortLabel: 'Nghề nghiệp',
    badgeClass:
      'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/45 dark:text-rose-200 dark:border-rose-800/70',
  },
  other: {
    label: 'Kỹ năng bổ trợ khác',
    shortLabel: 'Khác',
    badgeClass:
      'bg-stone-100 text-stone-800 border-stone-200 dark:bg-stone-800/70 dark:text-stone-200 dark:border-stone-700',
  },
};

export interface SkillStarterIdea {
  name: string;
  category: SkillCategory;
  targetOutcome: string;
  description: string;
  icon: string;
  colorToken: SubjectColorToken;
}

/**
 * Optional quick-fill ideas shown when the user clicks "+ Thêm kỹ năng"
 * — never auto-seeded so "Phát triển kỹ năng" obeys 100% real user data rules.
 */
export const SKILL_STARTER_IDEAS: SkillStarterIdea[] = [
  {
    name: 'Giao tiếp & Thuyết trình kỹ thuật',
    category: 'communication',
    targetOutcome: 'Trình bày mạch lạc 5–10 phút, trả lời phản biện tự tin',
    description: 'Cấu trúc bài nói Pyramid, xử lý câu hỏi khó khi bảo vệ đồ án hoặc họp nhóm.',
    icon: '🎤',
    colorToken: 'indigo',
  },
  {
    name: 'Quản lý thời gian & Tập trung sâu',
    category: 'productivity',
    targetOutcome: 'Giữ nhịp 2–3 khối Deep Work đều đặn mỗi ngày không burnout',
    description: 'Time-blocking, chia nhỏ việc lớn, rà soát tuần và giữ kỷ luật năng lượng.',
    icon: '⏳',
    colorToken: 'emerald',
  },
  {
    name: 'Tư duy phản biện & Phân tích vấn đề',
    category: 'thinking',
    targetOutcome: 'Tách bài toán phức tạp thành bước rõ ràng bằng First Principles',
    description: 'Đặt câu hỏi gốc rễ, kiểm chứng giả định, tránh ngụy biện logic khi học và làm dự án.',
    icon: '🧠',
    colorToken: 'amber',
  },
  {
    name: 'Git, Linux & Quy trình dòng lệnh',
    category: 'tech-tools',
    targetOutcome: 'Thành thạo Git branch/rebase, shell cơ bản và đọc log gọn gàng',
    description: 'Bộ kỹ năng công cụ hằng ngày cho lập trình viên đại học và dự án nhóm.',
    icon: '🛠️',
    colorToken: 'violet',
  },
  {
    name: 'Viết tài liệu & Báo cáo kỹ thuật',
    category: 'career',
    targetOutcome: 'Viết README, báo cáo đồ án và email học thuật rõ ý, súc tích',
    description: 'Trình bày cấu trúc vấn đề -> giải pháp -> kết quả đo đạc có dẫn chứng.',
    icon: '✍️',
    colorToken: 'rose',
  },
];

export interface SkillTracksLoadResult {
  tracks: SkillTrack[];
  corruptedRaw: string | null;
  unavailable?: boolean;
}

function isSkillTrack(item: SkillTrack): boolean {
  if (!item || typeof item !== 'object' ||
      !['id', 'name', 'targetOutcome', 'description', 'icon', 'practiceLog', 'createdAt', 'updatedAt']
        .every(key => typeof item[key as keyof SkillTrack] === 'string') ||
      !item.id || typeof item.category !== 'string' || !Object.hasOwn(SKILL_CATEGORY_META, item.category) ||
      !['indigo', 'amber', 'emerald', 'rose', 'slate', 'violet'].includes(item.colorToken) ||
      !Array.isArray(item.milestones)) return false;
  return item.milestones.every(m => m && typeof m.id === 'string' && m.id &&
    typeof m.title === 'string' && typeof m.completed === 'boolean') &&
    new Set(item.milestones.map(m => m.id)).size === item.milestones.length;
}

export function loadSkillTracksSafe(): SkillTracksLoadResult {
  if (typeof window === 'undefined') return { tracks: [], corruptedRaw: null };
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(SKILLS_STORAGE_KEY);
    if (raw === null) return { tracks: [], corruptedRaw: null };
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every(isSkillTrack) &&
        new Set(parsed.map(t => t.id)).size === parsed.length) {
      return { tracks: parsed, corruptedRaw: null };
    }
  } catch {
    if (raw === null) return { tracks: [], corruptedRaw: null, unavailable: true };
  }
  return { tracks: [], corruptedRaw: raw };
}

export function loadSkillTracks(): SkillTrack[] {
  return loadSkillTracksSafe().tracks;
}

export function saveSkillTracks(
  tracks: SkillTrack[],
  options?: { allowOverwriteCorruption?: boolean }
): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const cur = loadSkillTracksSafe();
    if (cur.unavailable || (cur.corruptedRaw !== null && !options?.allowOverwriteCorruption)) {
      return false;
    }
    if (cur.corruptedRaw !== null) {
      window.localStorage.setItem(`${SKILLS_STORAGE_KEY}_corrupt_backup`, cur.corruptedRaw);
    }
    window.localStorage.setItem(SKILLS_STORAGE_KEY, JSON.stringify(tracks));
    return true;
  } catch {
    return false;
  }
}

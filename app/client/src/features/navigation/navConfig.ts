import type { ActiveTab } from '../../types';

export interface NavItemMeta {
  id: ActiveTab;
  label: string;
  shortLabel: string;
  group: 'primary' | 'secondary';
}

export const PRIMARY_DESKTOP_NAV: readonly NavItemMeta[] = [
  { id: 'today', label: 'Trang chủ hôm nay', shortLabel: 'Hôm nay', group: 'primary' },
  { id: 'subjects', label: 'Giáo trình & Lộ trình', shortLabel: 'Học', group: 'primary' },
  { id: 'quiz', label: 'Quiz & Sổ lỗi sai', shortLabel: 'Luyện tập', group: 'primary' },
  { id: 'flashcards', label: 'Flashcard SM-2', shortLabel: 'Ôn tập', group: 'primary' },
  { id: 'planner', label: 'Lộ trình & Kế hoạch', shortLabel: 'Kế hoạch', group: 'primary' },
  { id: 'library', label: 'Thư viện & Đọc tách đôi', shortLabel: 'Thư viện', group: 'primary' },
];

export const SECONDARY_TOOLS_NAV: readonly NavItemMeta[] = [
  { id: 'skills', label: 'Phát triển toàn diện', shortLabel: 'Toàn diện', group: 'secondary' },
  { id: 'tutor', label: 'Hỏi Em · Gia sư đồng hành', shortLabel: 'Hỏi Em', group: 'secondary' },
  { id: 'focus', label: 'Tập trung Pomodoro', shortLabel: 'Focus', group: 'secondary' },
  { id: 'notes', label: 'Sổ tay Tri thức', shortLabel: 'Sổ tay', group: 'secondary' },
  { id: 'studio3d', label: 'Không gian AI 3D · Genie 4', shortLabel: 'Không gian 3D', group: 'secondary' },
  { id: 'capture', label: 'Không gian Khoanh vùng', shortLabel: 'Khoanh vùng', group: 'secondary' },
  { id: 'research', label: 'Nghiên cứu sâu · Deep Research', shortLabel: 'Nghiên cứu sâu', group: 'secondary' },
  { id: 'voice', label: 'Luyện nói & Vấn đáp', shortLabel: 'Luyện nói', group: 'secondary' },
  { id: 'google', label: 'Google & Notebook', shortLabel: 'Google & Notebook', group: 'secondary' },
  { id: 'guide', label: 'Hướng dẫn sử dụng', shortLabel: 'Hướng dẫn', group: 'secondary' },
];

export const ALL_NAV_META: readonly NavItemMeta[] = [
  ...PRIMARY_DESKTOP_NAV,
  ...SECONDARY_TOOLS_NAV,
];

export const MOBILE_BOTTOM_PRIMARY_IDS: readonly ActiveTab[] = [
  'today',
  'subjects',
  'quiz',
  'flashcards',
];

const NAV_META_BY_ID = new Map<ActiveTab, NavItemMeta>(
  ALL_NAV_META.map((item) => [item.id, item])
);

export const MOBILE_BOTTOM_NAV: readonly NavItemMeta[] = MOBILE_BOTTOM_PRIMARY_IDS.map((id) => {
  const item = NAV_META_BY_ID.get(id);
  if (!item) {
    throw new Error(`Missing nav meta for mobile bottom tab: ${id}`);
  }
  return item;
});

const MOBILE_MORE_ORDER: readonly ActiveTab[] = [
  'skills',
  'tutor',
  'focus',
  'planner',
  'library',
  'notes',
  'capture',
  'studio3d',
  'research',
  'voice',
  'google',
  'guide',
];

export const MOBILE_MORE_NAV: readonly NavItemMeta[] = MOBILE_MORE_ORDER.map((id) => {
  const item = NAV_META_BY_ID.get(id);
  if (!item) {
    throw new Error(`Missing nav meta for mobile more sheet: ${id}`);
  }
  return item;
});

const SECONDARY_ID_SET = new Set<ActiveTab>(SECONDARY_TOOLS_NAV.map((item) => item.id));
const MOBILE_MORE_ID_SET = new Set<ActiveTab>(MOBILE_MORE_NAV.map((item) => item.id));

export function isSecondaryDesktopTab(tab: ActiveTab): boolean {
  return SECONDARY_ID_SET.has(tab);
}

export function isMobileMoreTab(tab: ActiveTab): boolean {
  return MOBILE_MORE_ID_SET.has(tab);
}

export function getNavMeta(tab: ActiveTab): NavItemMeta {
  return NAV_META_BY_ID.get(tab) ?? PRIMARY_DESKTOP_NAV[0];
}

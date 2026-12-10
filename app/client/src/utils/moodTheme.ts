export type MoodThemeId = 'paper' | 'moss' | 'amber' | 'starlight';

export interface MoodThemeDef {
  id: MoodThemeId;
  name: string;
  emoji: string;
  shortLabel: string;
  description: string;
  isDark: boolean;
  swatchBg: string;
  swatchAccent: string;
  swatchBorder: string;
}

export const MOOD_THEME_STORAGE_KEY = 'scholaros_mood_theme_v1';
export const LAST_LIGHT_MOOD_STORAGE_KEY = 'scholaros_last_light_mood_v1';

export const MOOD_THEMES: readonly MoodThemeDef[] = [
  {
    id: 'paper',
    name: 'Giấy Ấm',
    emoji: '☕',
    shortLabel: '☕ Giấy Ấm',
    description: 'Kem giấy thư viện dịu mắt, cân bằng cho mọi buổi học',
    isDark: false,
    swatchBg: '#F7F6F2',
    swatchAccent: '#1C1917',
    swatchBorder: '#D8D3C8',
  },
  {
    id: 'moss',
    name: 'Rừng Rêu',
    emoji: '🌲',
    shortLabel: '🌲 Rừng Rêu',
    description: 'Xanh rêu sáng nhẹ dịu mắt, tập trung sâu khi code & làm Toán',
    isDark: false,
    swatchBg: '#EDF3EE',
    swatchAccent: '#214E37',
    swatchBorder: '#C7D8CC',
  },
  {
    id: 'amber',
    name: 'Hổ Phách',
    emoji: '🌅',
    shortLabel: '🌅 Hổ Phách',
    description: 'Kem mật ong nắng chiều ấm áp, khơi năng lượng nhẹ nhàng',
    isDark: false,
    swatchBg: '#FBF3E6',
    swatchAccent: '#9A4D12',
    swatchBorder: '#E5CFAF',
  },
  {
    id: 'starlight',
    name: 'Đêm Sao',
    emoji: '🌌',
    shortLabel: '🌌 Đêm Sao',
    description: 'Nền xanh đêm sâu sang trọng, tương phản cao học đêm không mỏi mắt',
    isDark: true,
    swatchBg: '#0E131D',
    swatchAccent: '#E2C07D',
    swatchBorder: '#2A354A',
  },
] as const;

export const MOOD_THEME_MAP: Record<MoodThemeId, MoodThemeDef> = {
  paper: MOOD_THEMES[0],
  moss: MOOD_THEMES[1],
  amber: MOOD_THEMES[2],
  starlight: MOOD_THEMES[3],
};

export function isValidMoodTheme(value: unknown): value is MoodThemeId {
  return value === 'paper' || value === 'moss' || value === 'amber' || value === 'starlight';
}

export function loadMoodTheme(fallbackTheme: 'light' | 'dark' = 'light'): MoodThemeId {
  if (typeof window === 'undefined') {
    return fallbackTheme === 'dark' ? 'starlight' : 'paper';
  }
  try {
    const raw = window.localStorage.getItem(MOOD_THEME_STORAGE_KEY);
    if (isValidMoodTheme(raw)) return raw;
  } catch {
    // Ignore storage read errors
  }
  return fallbackTheme === 'dark' ? 'starlight' : 'paper';
}

export function loadLastLightMood(): Exclude<MoodThemeId, 'starlight'> {
  if (typeof window === 'undefined') return 'paper';
  try {
    const raw = window.localStorage.getItem(LAST_LIGHT_MOOD_STORAGE_KEY);
    if (raw === 'paper' || raw === 'moss' || raw === 'amber') {
      return raw;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'paper';
}

export function saveMoodTheme(mood: MoodThemeId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MOOD_THEME_STORAGE_KEY, mood);
    if (mood !== 'starlight') {
      window.localStorage.setItem(LAST_LIGHT_MOOD_STORAGE_KEY, mood);
    }
  } catch {
    // Ignore storage write errors
  }
}

export function applyMoodThemeToDocument(mood: MoodThemeId): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.add('theme-switching');
  root.setAttribute('data-mood', mood);
  const isDark = mood === 'starlight';
  root.classList.toggle('dark', isDark);
  root.style.colorScheme = isDark ? 'dark' : 'light';
  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        root.classList.remove('theme-switching');
      });
    });
  } else {
    root.classList.remove('theme-switching');
  }
}

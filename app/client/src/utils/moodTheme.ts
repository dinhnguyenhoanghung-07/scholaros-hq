export type MoodThemeId =
  | 'paper'
  | 'moss'
  | 'amber'
  | 'sea'
  | 'sakura'
  | 'starlight'
  | 'pine'
  | 'espresso'
  | 'nebula'
  | 'graphite';

export type BgPatternId = 'clean' | 'dots' | 'grid' | 'lined' | 'aurora' | 'grain';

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

export interface BgPatternDef {
  id: BgPatternId;
  name: string;
  emoji: string;
  description: string;
}

export const MOOD_THEME_STORAGE_KEY = 'scholaros_mood_theme_v1';
export const LAST_LIGHT_MOOD_STORAGE_KEY = 'scholaros_last_light_mood_v1';
export const LAST_DARK_MOOD_STORAGE_KEY = 'scholaros_last_dark_mood_v1';
export const BG_PATTERN_STORAGE_KEY = 'scholaros_bg_pattern_v1';
export const DAILY_AUTO_MOOD_STORAGE_KEY = 'scholaros_daily_auto_mood_v1';

export const MOOD_THEMES: readonly MoodThemeDef[] = [
  // === 5 NỀN SÁNG (Dịu mắt ban ngày) ===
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
    id: 'sea',
    name: 'Biển Sớm',
    emoji: '🌊',
    shortLabel: '🌊 Biển Sớm',
    description: 'Xanh sương mai trong trẻo, tỉnh táo và thoáng đãng đầu ngày',
    isDark: false,
    swatchBg: '#EDF5F9',
    swatchAccent: '#15506B',
    swatchBorder: '#C0D6E2',
  },
  {
    id: 'sakura',
    name: 'Anh Đào',
    emoji: '🌸',
    shortLabel: '🌸 Anh Đào',
    description: 'Hồng kem giấy thủ công êm dịu, nhẹ nhàng cho giờ đọc & ôn bài',
    isDark: false,
    swatchBg: '#FBF2F4',
    swatchAccent: '#8C3350',
    swatchBorder: '#E5CAD2',
  },
  // === 5 NỀN TỐI (Êm mắt học đêm) ===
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
  {
    id: 'pine',
    name: 'Rừng Đêm',
    emoji: '🌿',
    shortLabel: '🌿 Rừng Đêm',
    description: 'Xanh thông trầm tĩnh lặng, cực hợp cho những phiên code khuya',
    isDark: true,
    swatchBg: '#0D1714',
    swatchAccent: '#86C9A3',
    swatchBorder: '#233A32',
  },
  {
    id: 'espresso',
    name: 'Cà Phê Đêm',
    emoji: '🕯️',
    shortLabel: '🕯️ Cà Phê',
    description: 'Nâu espresso ấm giảm ánh sáng xanh, dễ chịu như đọc dưới đèn bàn',
    isDark: true,
    swatchBg: '#171310',
    swatchAccent: '#E2B67E',
    swatchBorder: '#382E26',
  },
  {
    id: 'nebula',
    name: 'Tinh Vân',
    emoji: '🪐',
    shortLabel: '🪐 Tinh Vân',
    description: 'Tím chàm vũ trụ huyền ảo, kích thích sáng tạo và tập trung sâu',
    isDark: true,
    swatchBg: '#141020',
    swatchAccent: '#C4B5FD',
    swatchBorder: '#32274B',
  },
  {
    id: 'graphite',
    name: 'Than Chì',
    emoji: '🌑',
    shortLabel: '🌑 Than Chì',
    description: 'Xám than tối giản chuẩn OLED, sắc nét tuyệt đối không pha sắc',
    isDark: true,
    swatchBg: '#111214',
    swatchAccent: '#E4E4E7',
    swatchBorder: '#2B2E33',
  },
] as const;

export const LIGHT_MOOD_THEMES: readonly MoodThemeDef[] = MOOD_THEMES.filter((m) => !m.isDark);
export const DARK_MOOD_THEMES: readonly MoodThemeDef[] = MOOD_THEMES.filter((m) => m.isDark);

export const MOOD_THEME_MAP: Record<MoodThemeId, MoodThemeDef> = {
  paper: MOOD_THEMES[0],
  moss: MOOD_THEMES[1],
  amber: MOOD_THEMES[2],
  sea: MOOD_THEMES[3],
  sakura: MOOD_THEMES[4],
  starlight: MOOD_THEMES[5],
  pine: MOOD_THEMES[6],
  espresso: MOOD_THEMES[7],
  nebula: MOOD_THEMES[8],
  graphite: MOOD_THEMES[9],
};

export const BG_PATTERNS: readonly BgPatternDef[] = [
  {
    id: 'clean',
    name: 'Trơn',
    emoji: '◻️',
    description: 'Nền phẳng tối giản, sạch thoáng tuyệt đối',
  },
  {
    id: 'dots',
    name: 'Chấm bi',
    emoji: '⠿',
    description: 'Chấm bi mảnh kiểu sổ tay bullet journal',
  },
  {
    id: 'grid',
    name: 'Ô ly',
    emoji: '▦',
    description: 'Lưới ô ly kỹ thuật thanh mảnh cho Toán & C++',
  },
  {
    id: 'lined',
    name: 'Kẻ ngang',
    emoji: '☰',
    description: 'Dòng kẻ ngang dịu nhẹ như trang vở ghi chép',
  },
  {
    id: 'aurora',
    name: 'Ánh dịu',
    emoji: '✨',
    description: 'Quầng sáng mờ nhẹ tự hòa theo tông nền đang chọn',
  },
  {
    id: 'grain',
    name: 'Giấy cổ',
    emoji: '📜',
    description: 'Vân giấy dệt chéo siêu mịn tạo cảm giác trang sách thật',
  },
] as const;

export const BG_PATTERN_MAP: Record<BgPatternId, BgPatternDef> = {
  clean: BG_PATTERNS[0],
  dots: BG_PATTERNS[1],
  grid: BG_PATTERNS[2],
  lined: BG_PATTERNS[3],
  aurora: BG_PATTERNS[4],
  grain: BG_PATTERNS[5],
};

export function isValidMoodTheme(value: unknown): value is MoodThemeId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(MOOD_THEME_MAP, value);
}

export function isDarkMoodTheme(mood: MoodThemeId): boolean {
  return MOOD_THEME_MAP[mood]?.isDark ?? false;
}

export function isValidBgPattern(value: unknown): value is BgPatternId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(BG_PATTERN_MAP, value);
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

export function loadLastLightMood(): MoodThemeId {
  if (typeof window === 'undefined') return 'paper';
  try {
    const raw = window.localStorage.getItem(LAST_LIGHT_MOOD_STORAGE_KEY);
    if (isValidMoodTheme(raw) && !isDarkMoodTheme(raw)) {
      return raw;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'paper';
}

export function loadLastDarkMood(): MoodThemeId {
  if (typeof window === 'undefined') return 'starlight';
  try {
    const raw = window.localStorage.getItem(LAST_DARK_MOOD_STORAGE_KEY);
    if (isValidMoodTheme(raw) && isDarkMoodTheme(raw)) {
      return raw;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'starlight';
}

export function saveMoodTheme(mood: MoodThemeId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MOOD_THEME_STORAGE_KEY, mood);
    if (isDarkMoodTheme(mood)) {
      window.localStorage.setItem(LAST_DARK_MOOD_STORAGE_KEY, mood);
    } else {
      window.localStorage.setItem(LAST_LIGHT_MOOD_STORAGE_KEY, mood);
    }
  } catch {
    // Ignore storage write errors
  }
}

export function loadBgPattern(): BgPatternId {
  if (typeof window === 'undefined') return 'clean';
  try {
    const raw = window.localStorage.getItem(BG_PATTERN_STORAGE_KEY);
    if (isValidBgPattern(raw)) return raw;
  } catch {
    // Ignore storage read errors
  }
  return 'clean';
}

export function saveBgPattern(pattern: BgPatternId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BG_PATTERN_STORAGE_KEY, pattern);
  } catch {
    // Ignore storage write errors
  }
}

export function loadDailyAutoMood(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(DAILY_AUTO_MOOD_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveDailyAutoMood(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DAILY_AUTO_MOOD_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage write errors
  }
}

function hashDateStr(dateStr: string): number {
  // Combine YYYY-MM-DD sequentially so consecutive calendar days always step forward cleanly
  const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const utcDay = Math.floor(
      Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86_400_000
    );
    return Math.abs(utcDay);
  }
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function getDailySuggestedMood(
  dateStr: string,
  polarity: 'light' | 'dark' | 'any' = 'any'
): MoodThemeId {
  const pool =
    polarity === 'light'
      ? LIGHT_MOOD_THEMES
      : polarity === 'dark'
        ? DARK_MOOD_THEMES
        : MOOD_THEMES;
  const idx = hashDateStr(dateStr) % pool.length;
  return pool[idx].id;
}

export function getDailySuggestedPattern(dateStr: string): BgPatternId {
  // Bias toward pleasant subtle textures (skipping plain 'clean' on rotation only? Include all 6 for variety!)
  const rotation: readonly BgPatternId[] = ['aurora', 'dots', 'grid', 'grain', 'lined', 'aurora'];
  return rotation[hashDateStr(dateStr) % rotation.length];
}

export function applyMoodThemeToDocument(mood: MoodThemeId): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.add('theme-switching');
  root.setAttribute('data-mood', mood);
  const isDark = isDarkMoodTheme(mood);
  root.classList.toggle('dark', isDark);
  root.style.colorScheme = isDark ? 'dark' : 'light';
  const def = MOOD_THEME_MAP[mood];
  if (def) {
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', def.swatchBg);
  }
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

export function applyBgPatternToDocument(pattern: BgPatternId): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-bg-pattern', pattern);
}

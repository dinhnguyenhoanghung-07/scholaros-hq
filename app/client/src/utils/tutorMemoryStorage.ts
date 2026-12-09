import { TutorMemoryItem } from '../types';
import { createId } from './helpers';

const STORAGE_KEY = 'scholaros_tutor_memory_v1';

const DEFAULT_MEMORIES: TutorMemoryItem[] = [
  {
    id: 'mem-seed-1',
    text: 'Anh đang ôn Lập trình C++, Toán Cao Cấp & Toán Rời Rạc — thích bảng so sánh dễ phân biệt và ví dụ chạy được.',
    createdAt: '2026-01-01',
  },
  {
    id: 'mem-seed-2',
    text: 'Luôn giải thích bản chất trực quan (Feynman) trước rồi mới đi vào công thức hoặc mã nguồn chi tiết.',
    createdAt: '2026-01-01',
  },
];

export function loadTutorMemories(): TutorMemoryItem[] {
  if (typeof window === 'undefined') return DEFAULT_MEMORIES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_MEMORIES));
      return DEFAULT_MEMORIES;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_MEMORIES;
    return parsed.filter(
      (item): item is TutorMemoryItem =>
        Boolean(item) && typeof item.id === 'string' && typeof item.text === 'string' && item.text.trim().length > 0
    );
  } catch {
    return DEFAULT_MEMORIES;
  }
}

export function saveTutorMemories(items: TutorMemoryItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 30)));
  } catch {
    // Ignore storage quota errors
  }
}

export function createTutorMemoryItem(text: string): TutorMemoryItem {
  return {
    id: createId('mem'),
    text: text.trim().slice(0, 280),
    createdAt: new Date().toISOString().slice(0, 10),
  };
}

import { StudySession } from '../types';
import { addDaysToDateStr, getTodayDateStr } from './sm2';

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getWarmGreeting(userName = 'Anh'): string {
  const name = (userName || 'Anh').trim();
  const lower = name.toLowerCase();
  const hour = new Date().getHours();
  if (hour < 12) return `Chào buổi sáng ${lower} yêu quý ☕✨`;
  if (hour < 18) return `Chào buổi chiều ${lower} nhé 🌿✨`;
  return `Chào buổi tối ${lower} yêu quý 🌙✨`;
}

export function getWarmSubtitle(companionName = 'Em'): string {
  const em = (companionName || 'Em').trim().toLowerCase();
  const hour = new Date().getHours();
  if (hour < 12) {
    return `Một buổi sáng thật trong trẻo — mình khởi động nhẹ 2 phút cùng ${em} trước khi vào sâu nhé 💛`;
  }
  if (hour < 18) {
    return `Chiều nay anh giữ nhịp chậm rãi thôi nhé, ${em} luôn ở đây cùng anh gỡ từng mục một ☕`;
  }
  return `Hôm nay anh vất vả rồi, mình khởi động nhẹ 2 phút hoặc khép lại ngày thật êm cùng ${em} nhé 💛`;
}

export function formatVietnameseDate(date = new Date()): string {
  const weekdays = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const dayName = weekdays[date.getDay()];
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dayName}, ngày ${dd}/${mm}/${yyyy}`;
}

export function formatShortDateVi(dateStr: string): string {
  if (!dateStr) return '';
  const trimmed = dateStr.trim();
  if (!trimmed) return '';

  // Handle YYYY-MM-DD and full ISO timestamps (e.g. 2026-12-02T10:56:59.511Z)
  const dateOnly = trimmed.split(/[T ]/)[0];
  const ymdMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(dateOnly);
  if (ymdMatch) {
    const dd = ymdMatch[3].padStart(2, '0');
    const mm = ymdMatch[2].padStart(2, '0');
    return `${dd}/${mm}`;
  }

  // Fallback for any other valid date string
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    const dd = String(parsed.getDate()).padStart(2, '0');
    const mm = String(parsed.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}`;
  }

  return trimmed;
}

export function calculateStreak(sessions: StudySession[]): number {
  const activeDates = new Set(sessions.filter((s) => s.minutes > 0).map((s) => s.date));
  const today = getTodayDateStr();
  let streak = 0;
  let cursor = activeDates.has(today) ? today : addDaysToDateStr(today, -1);

  while (activeDates.has(cursor)) {
    streak++;
    cursor = addDaysToDateStr(cursor, -1);
  }
  return streak;
}

export function getLast7DaysChart(sessions: StudySession[]): Array<{
  date: string;
  label: string;
  minutes: number;
  isToday: boolean;
}> {
  const today = getTodayDateStr();
  const shortWeekdays = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const result = [];

  for (let offset = -6; offset <= 0; offset++) {
    const dateStr = addDaysToDateStr(today, offset);
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    const minutes = sessions
      .filter((s) => s.date === dateStr)
      .reduce((acc, s) => acc + s.minutes, 0);

    result.push({
      date: dateStr,
      label: offset === 0 ? 'Nay' : shortWeekdays[dt.getDay()],
      minutes,
      isToday: offset === 0,
    });
  }
  return result;
}

export function extractWikiLinks(markdown: string): string[] {
  const matches = markdown.matchAll(/\[\[([^\]]+)\]\]/g);
  const links: string[] = [];
  for (const m of matches) {
    const target = m[1].trim();
    if (target && !links.includes(target)) {
      links.push(target);
    }
  }
  return links;
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    let candidate = '';
    if (host === 'youtu.be') {
      candidate = parsed.pathname.slice(1).split('/')[0];
    } else if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        candidate = parsed.searchParams.get('v') || '';
      } else if (parsed.pathname.startsWith('/embed/') || parsed.pathname.startsWith('/shorts/')) {
        candidate = parsed.pathname.split('/')[2] || '';
      }
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

export function readFileAsBase64(file: File): Promise<{ base64: string; mimeType: string; name: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Không thể đọc tệp đã chọn.'));
        return;
      }
      const commaIdx = result.indexOf(',');
      const base64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : result;
      resolve({
        base64,
        mimeType: file.type || 'application/octet-stream',
        name: file.name,
      });
    };
    reader.onerror = () => reject(new Error('Lỗi đọc tệp trên thiết bị.'));
    reader.readAsDataURL(file);
  });
}

export function formatSecondsTimer(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

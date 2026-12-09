import {
  DOMAIN_MAP,
  ExamCountdown,
  Flashcard,
  FlashcardDeck,
  GpaCourse,
  StudySession,
  StudyTask,
  WeeklyScheduleItem,
} from '../types';
import { score10ToGrade } from './plannerToolsStorage';
import { addDaysToDateStr, getTodayDateStr } from './sm2';

export type GoogleDocKind = 'docs' | 'sheets' | 'slides' | 'drive';

export interface SavedGoogleLink {
  id: string;
  title: string;
  url: string;
  kind: GoogleDocKind;
  subjectId: string; // empty string = 'Chung / Khác'
  note?: string;
  createdAt: string;
}

const GOOGLE_LINKS_STORAGE_KEY = 'scholaros_google_links_v1';
const GOOGLE_DEFAULT_DISMISSED_KEY = 'scholaros_google_defaults_dismissed_v1';
const GOOGLE_APP_CUSTOM_LINKS_KEY = 'scholaros_google_app_custom_links_v1';

export const DEFAULT_SAVED_GOOGLE_LINKS: SavedGoogleLink[] = [
  {
    id: 'default-gdoc-real-1',
    title: 'Tài liệu học tập chính (Google Docs)',
    url: 'https://docs.google.com/document/d/12Weh3X1qdkxrTIrtC6ShvERJjSMJx4k3Xd6JX5SLcAY/edit',
    kind: 'docs',
    subjectId: '',
    note: 'Tài liệu Google Docs mặc định — xem nhúng /preview trực tiếp',
    createdAt: '2026-01-01',
  },
  {
    id: 'default-gsheet-real-2',
    title: 'Bảng theo dõi học tập (Google Sheets)',
    url: 'https://docs.google.com/spreadsheets/d/1o4BIYX35VBgeC4sP2J6qgh-cqO6uEe9iDD9TBRqObc0/edit',
    kind: 'sheets',
    subjectId: '',
    note: 'Bảng tính Google Sheets mặc định — xem nhúng /preview trực tiếp',
    createdAt: '2026-01-01',
  },
];

function loadDismissedDefaultIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(GOOGLE_DEFAULT_DISMISSED_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x): x is string => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function markDefaultGoogleLinkDismissed(id: string): void {
  if (typeof window === 'undefined') return;
  if (!DEFAULT_SAVED_GOOGLE_LINKS.some((d) => d.id === id)) return;
  try {
    const set = loadDismissedDefaultIds();
    set.add(id);
    window.localStorage.setItem(GOOGLE_DEFAULT_DISMISSED_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore storage errors
  }
}

function extractGoogleResourceKey(url: string): string {
  const m = url.match(/\/d\/([a-zA-Z0-9_-]{12,})/);
  return m ? m[1] : url.trim();
}

export function loadSavedGoogleLinks(): SavedGoogleLink[] {
  if (typeof window === 'undefined') return [...DEFAULT_SAVED_GOOGLE_LINKS];
  try {
    const raw = window.localStorage.getItem(GOOGLE_LINKS_STORAGE_KEY);
    const dismissed = loadDismissedDefaultIds();

    if (!raw) {
      return DEFAULT_SAVED_GOOGLE_LINKS.filter((d) => !dismissed.has(d.id));
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return DEFAULT_SAVED_GOOGLE_LINKS.filter((d) => !dismissed.has(d.id));
    }

    const validLinks = parsed.filter(
      (item): item is SavedGoogleLink =>
        Boolean(
          item &&
            typeof item.id === 'string' &&
            typeof item.title === 'string' &&
            typeof item.url === 'string' &&
            typeof item.kind === 'string'
        )
    );

    const existingKeys = new Set(validLinks.map((l) => extractGoogleResourceKey(l.url)));
    const existingIds = new Set(validLinks.map((l) => l.id));

    const missingDefaults = DEFAULT_SAVED_GOOGLE_LINKS.filter(
      (d) =>
        !dismissed.has(d.id) &&
        !existingIds.has(d.id) &&
        !existingKeys.has(extractGoogleResourceKey(d.url))
    );

    return missingDefaults.length > 0 ? [...validLinks, ...missingDefaults] : validLinks;
  } catch {
    return [...DEFAULT_SAVED_GOOGLE_LINKS];
  }
}

export function saveGoogleLinks(links: SavedGoogleLink[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GOOGLE_LINKS_STORAGE_KEY, JSON.stringify(links));
  } catch {
    // Ignore storage quota errors
  }
}

export interface CustomGoogleAppLink {
  url: string;
  label?: string;
  updatedAt: string;
}

export function loadCustomGoogleAppLinks(): Record<string, CustomGoogleAppLink> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(GOOGLE_APP_CUSTOM_LINKS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, CustomGoogleAppLink> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v === 'object' && typeof (v as CustomGoogleAppLink).url === 'string') {
        const entry = v as CustomGoogleAppLink;
        result[k] = {
          url: entry.url,
          label: typeof entry.label === 'string' ? entry.label : undefined,
          updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : getTodayDateStr(),
        };
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function saveCustomGoogleAppLinks(map: Record<string, CustomGoogleAppLink>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GOOGLE_APP_CUSTOM_LINKS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function isValidHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function detectGoogleDocKind(rawUrl: string): GoogleDocKind {
  const lower = rawUrl.trim().toLowerCase();
  if (lower.includes('docs.google.com/spreadsheets')) return 'sheets';
  if (lower.includes('docs.google.com/presentation')) return 'slides';
  if (lower.includes('docs.google.com/document')) return 'docs';
  return 'drive';
}

export function isValidGoogleWorkspaceUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'docs.google.com' ||
      host === 'drive.google.com' ||
      host === 'sheets.google.com' ||
      host === 'slides.google.com'
    );
  } catch {
    return false;
  }
}

/**
 * Converts a Google Docs/Sheets/Slides/Drive share URL into a clean `/preview` embed URL.
 * Returns null if the URL is not a valid Google Docs/Drive resource URL.
 */
export function toGooglePreviewUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname;

    if (host === 'docs.google.com') {
      const docMatch = pathname.match(/\/(document|spreadsheets|presentation)\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]+)/);
      if (docMatch) {
        const [, product, id] = docMatch;
        if (product === 'spreadsheets') {
          return `https://docs.google.com/spreadsheets/d/${id}/preview`;
        }
        if (product === 'presentation') {
          return `https://docs.google.com/presentation/d/${id}/preview`;
        }
        return `https://docs.google.com/document/d/${id}/preview`;
      }
      // Published Docs/Sheets/Slides (/d/e/2PACX-...)
      const pubMatch = pathname.match(/\/(document|spreadsheets|presentation)\/(?:u\/\d+\/)?d\/e\/([a-zA-Z0-9_-]+)/);
      if (pubMatch) {
        const [, product, id] = pubMatch;
        if (product === 'presentation') {
          return `https://docs.google.com/presentation/d/e/${id}/embed`;
        }
        return `https://docs.google.com/${product}/d/e/${id}/pub?embedded=true`;
      }
      return null;
    }

    if (host === 'drive.google.com') {
      const fileMatch = pathname.match(/\/file\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]+)/);
      if (fileMatch) {
        return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
      }
      const openId = parsed.searchParams.get('id');
      if (openId && /^[a-zA-Z0-9_-]+$/.test(openId)) {
        return `https://drive.google.com/file/d/${openId}/preview`;
      }
      return null;
    }

    return null;
  } catch {
    return null;
  }
}

export function getGoogleDocKindLabel(kind: GoogleDocKind): string {
  switch (kind) {
    case 'docs':
      return 'Google Docs';
    case 'sheets':
      return 'Google Sheets';
    case 'slides':
      return 'Google Slides';
    default:
      return 'Google Drive';
  }
}

// ============================================================================
// Podcast Script Parser for Audio Overview (Anh & Em dialogue)
// ============================================================================

export interface PodcastTurn {
  id: string;
  speaker: 'user' | 'companion';
  speakerName: string;
  text: string;
}

function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parsePodcastScript(
  rawMarkdown: string,
  userName: string,
  companionName: string
): PodcastTurn[] {
  const userLabel = userName.trim() || 'Anh';
  const compLabel = companionName.trim() || 'Em';
  const lines = rawMarkdown
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const escapedUser = userLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedComp = compLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const userPrefixRe = new RegExp(
    `^(?:\\*\\*)?(?:${escapedUser}|Anh|Host\\s*1|Người học)(?:\\*\\*)?\\s*[:：]\\s*(.+)$`,
    'i'
  );
  const compPrefixRe = new RegExp(
    `^(?:\\*\\*)?(?:${escapedComp}|Em|Host\\s*2|Gia sư)(?:\\*\\*)?\\s*[:：]\\s*(.+)$`,
    'i'
  );

  const turns: PodcastTurn[] = [];
  let idx = 0;

  for (const line of lines) {
    if (line.startsWith('#') || /^---+$/.test(line)) continue;
    const cleanedLine = line.replace(/^[-*]\s+/, '').trim();

    const compMatch = cleanedLine.match(compPrefixRe);
    if (compMatch) {
      const text = stripMarkdownForSpeech(compMatch[1]);
      if (text) {
        turns.push({
          id: `turn-${idx++}`,
          speaker: 'companion',
          speakerName: compLabel,
          text,
        });
      }
      continue;
    }

    const userMatch = cleanedLine.match(userPrefixRe);
    if (userMatch) {
      const text = stripMarkdownForSpeech(userMatch[1]);
      if (text) {
        turns.push({
          id: `turn-${idx++}`,
          speaker: 'user',
          speakerName: userLabel,
          text,
        });
      }
      continue;
    }

    // Continuation or untagged paragraph: append to last turn if present, else treat as companion
    const plain = stripMarkdownForSpeech(cleanedLine);
    if (!plain) continue;
    if (turns.length > 0 && plain.length < 280) {
      turns[turns.length - 1].text = `${turns[turns.length - 1].text} ${plain}`;
    } else {
      turns.push({
        id: `turn-${idx++}`,
        speaker: turns.length % 2 === 0 ? 'companion' : 'user',
        speakerName: turns.length % 2 === 0 ? compLabel : userLabel,
        text: plain,
      });
    }
  }

  return turns;
}

// ============================================================================
// UTF-8 BOM CSV Builders for Google Sheets
// ============================================================================

function escapeCsvCell(value: string | number | undefined | null): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildUtf8BomCsv(headers: string[], rows: Array<Array<string | number | undefined | null>>): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return '\uFEFF' + [headerLine, ...bodyLines].join('\r\n');
}

export function triggerTextDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildGpaCsv(courses: GpaCourse[]): string {
  const headers = ['Môn học', 'Số tín chỉ', 'Điểm hệ 10', 'Điểm chữ', 'Điểm hệ 4'];
  let totalCredits = 0;
  let weighted10 = 0;
  let weighted4 = 0;

  const rows: Array<Array<string | number>> = courses.map((course) => {
    const conv = score10ToGrade(course.score10);
    totalCredits += course.credits;
    weighted10 += course.score10 * course.credits;
    weighted4 += conv.gpa4 * course.credits;
    return [course.name, course.credits, course.score10.toFixed(2), conv.letter, conv.gpa4.toFixed(2)];
  });

  if (totalCredits > 0) {
    rows.push([
      'TỔNG KẾT GPA TÍCH LŨY',
      totalCredits,
      (weighted10 / totalCredits).toFixed(2),
      '',
      (weighted4 / totalCredits).toFixed(2),
    ]);
  }

  return buildUtf8BomCsv(headers, rows);
}

export function buildFlashcardsCsv(cards: Flashcard[], decks: FlashcardDeck[]): string {
  const deckMap = new Map(decks.map((d) => [d.id, d]));
  const headers = [
    'Bộ thẻ',
    'Lĩnh vực',
    'Mặt trước',
    'Mặt sau',
    'Phiên âm IPA',
    'Ví dụ',
    'Chu kỳ (ngày)',
    'Độ dễ (EF)',
    'Lần ôn',
    'Lần quên',
    'Ngày ôn tiếp theo',
  ];

  const rows = cards.map((card) => {
    const deck = deckMap.get(card.deckId);
    const domainLabel = deck ? DOMAIN_MAP[deck.domain]?.shortLabel || deck.domain : '';
    return [
      deck?.title || 'Chưa phân bộ',
      domainLabel,
      card.front,
      card.back,
      card.ipa || '',
      card.example || '',
      card.interval,
      card.easeFactor.toFixed(2),
      card.repetitions,
      card.lapses,
      card.nextReview,
    ];
  });

  return buildUtf8BomCsv(headers, rows);
}

export function buildStudySessionsCsv(sessions: StudySession[]): string {
  const typeLabelMap: Record<StudySession['type'], string> = {
    pomodoro: 'Pomodoro',
    micro_review: 'Ôn thẻ nhanh',
    quiz: 'Làm Quiz',
    manual: 'Tự ghi nhận',
  };

  const headers = ['Ngày', 'Lĩnh vực', 'Loại phiên', 'Thời lượng (phút)', 'Ghi chú'];
  const sorted = [...sessions].sort((a, b) => b.date.localeCompare(a.date));
  const rows = sorted.map((ses) => [
    ses.date,
    DOMAIN_MAP[ses.domain]?.label || ses.domain,
    typeLabelMap[ses.type] || ses.type,
    ses.minutes,
    ses.note,
  ]);

  return buildUtf8BomCsv(headers, rows);
}

// ============================================================================
// Google Calendar Template URL & RFC 5545 .ics Semester Calendar Builder
// ============================================================================

function toCompactDate(dateStr: string): string {
  return dateStr.replace(/-/g, '');
}

export function buildGoogleCalendarTemplateUrl(options: {
  title: string;
  date: string; // YYYY-MM-DD
  details?: string;
  durationMinutes?: number;
  startHour?: number; // If omitted -> all-day event
}): string {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(options.date) ? options.date : getTodayDateStr();
  let datesParam = '';

  if (typeof options.startHour === 'number') {
    const startH = String(Math.max(0, Math.min(23, Math.floor(options.startHour)))).padStart(2, '0');
    const durMins = Math.max(15, options.durationMinutes || 60);
    const totalEndMins = options.startHour * 60 + durMins;
    const endH = String(Math.min(23, Math.floor(totalEndMins / 60))).padStart(2, '0');
    const endM = String(totalEndMins % 60).padStart(2, '0');
    const compact = toCompactDate(safeDate);
    datesParam = `${compact}T${startH}0000/${compact}T${endH}${endM}00`;
  } else {
    const startCompact = toCompactDate(safeDate);
    const endCompact = toCompactDate(addDaysToDateStr(safeDate, 1));
    datesParam = `${startCompact}/${endCompact}`;
  }

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: options.title,
    dates: datesParam,
    details: options.details || 'Đồng bộ từ ScholarOS — không gian học tập cá nhân.',
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeIcsText(raw: string): string {
  return raw
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatUtcStamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    date.getUTCFullYear().toString() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    'T' +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    'Z'
  );
}

function getNextWeekdayDate(dayIndexMonZero: number, fromDateStr = getTodayDateStr()): string {
  // dayIndexMonZero: 0 = Monday ... 6 = Sunday
  const [y, m, d] = fromDateStr.split('-').map(Number);
  const base = new Date(Date.UTC(y, m - 1, d));
  const jsDay = base.getUTCDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const currentMonZero = (jsDay + 6) % 7;
  const diff = (dayIndexMonZero - currentMonZero + 7) % 7;
  return addDaysToDateStr(fromDateStr, diff);
}

export function buildSemesterIcs(options: {
  exams: ExamCountdown[];
  tasks: StudyTask[];
  schedule: WeeklyScheduleItem[];
  includeExams: boolean;
  includeTasks: boolean;
  includeSchedule: boolean;
  semesterWeeks?: number;
}): string {
  const dtStamp = formatUtcStamp();
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ScholarOS//Google & Notebook Study Hub//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:ScholarOS · Lịch học & Kỳ thi',
  ];

  if (options.includeExams) {
    for (const exam of options.exams) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(exam.date)) continue;
      const start = toCompactDate(exam.date);
      const end = toCompactDate(addDaysToDateStr(exam.date, 1));
      const domainLabel = exam.domain ? DOMAIN_MAP[exam.domain]?.label : 'Kỳ thi';
      const descParts = [
        `Kỳ thi từ ScholarOS (${domainLabel})`,
        exam.time ? `Giờ thi: ${exam.time}` : '',
        exam.room ? `Phòng thi: ${exam.room}` : '',
        exam.format ? `Hình thức: ${exam.format}` : '',
        exam.targetScore ? `Mục tiêu điểm: ${exam.targetScore}` : '',
      ].filter(Boolean);
      const summaryTitle = exam.courseCode ? `${exam.courseCode} — ${exam.title}` : exam.title;

      lines.push(
        'BEGIN:VEVENT',
        `UID:scholaros-exam-${exam.id}@scholaros.local`,
        `DTSTAMP:${dtStamp}`,
        `DTSTART;VALUE=DATE:${start}`,
        `DTEND;VALUE=DATE:${end}`,
        `SUMMARY:${escapeIcsText(`[Kỳ thi] ${summaryTitle}`)}`,
        ...(exam.room ? [`LOCATION:${escapeIcsText(exam.room)}`] : []),
        `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
        'BEGIN:VALARM',
        'TRIGGER:-P1D',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escapeIcsText(`Nhắc ôn thi ngày mai: ${summaryTitle}`)}`,
        'END:VALARM',
        'END:VEVENT'
      );
    }
  }

  if (options.includeTasks) {
    const activeTasks = options.tasks.filter(
      (t) => t.status !== 'done' && t.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(t.dueDate)
    );
    for (const task of activeTasks) {
      const start = toCompactDate(task.dueDate!);
      const end = toCompactDate(addDaysToDateStr(task.dueDate!, 1));
      const domainLabel = DOMAIN_MAP[task.domain]?.label || task.domain;
      const priorityText =
        task.priority === 'high' ? 'Cao' : task.priority === 'medium' ? 'Trung bình' : 'Thấp';
      const desc = [
        `Nhiệm vụ học tập · ${domainLabel}`,
        `Độ ưu tiên: ${priorityText}`,
        task.estimatedMinutes ? `Dự kiến: ${task.estimatedMinutes} phút` : '',
      ]
        .filter(Boolean)
        .join('\n');

      lines.push(
        'BEGIN:VEVENT',
        `UID:scholaros-task-${task.id}@scholaros.local`,
        `DTSTAMP:${dtStamp}`,
        `DTSTART;VALUE=DATE:${start}`,
        `DTEND;VALUE=DATE:${end}`,
        `SUMMARY:${escapeIcsText(`[Nhiệm vụ] ${task.title}`)}`,
        `DESCRIPTION:${escapeIcsText(desc)}`,
        'END:VEVENT'
      );
    }
  }

  if (options.includeSchedule && options.schedule.length > 0) {
    const slotStartHour: Record<WeeklyScheduleItem['slot'], number> = {
      morning: 8,
      afternoon: 14,
      evening: 19,
    };
    const weeks = Math.max(1, Math.min(24, options.semesterWeeks || 16));
    const today = getTodayDateStr();

    for (const item of options.schedule) {
      const firstDate = getNextWeekdayDate(item.dayIndex, today);
      const compactDate = toCompactDate(firstDate);
      const startH = slotStartHour[item.slot] ?? 19;
      const dur = Math.max(30, item.minutes || 60);
      const endTotalMins = startH * 60 + dur;
      const endH = Math.min(23, Math.floor(endTotalMins / 60));
      const endM = endTotalMins % 60;
      const pad = (n: number) => String(n).padStart(2, '0');

      lines.push(
        'BEGIN:VEVENT',
        `UID:scholaros-sched-${item.id}@scholaros.local`,
        `DTSTAMP:${dtStamp}`,
        `DTSTART:${compactDate}T${pad(startH)}0000`,
        `DTEND:${compactDate}T${pad(endH)}${pad(endM)}00`,
        `RRULE:FREQ=WEEKLY;COUNT=${weeks}`,
        `SUMMARY:${escapeIcsText(`[Lịch học] ${item.topic}`)}`,
        `DESCRIPTION:${escapeIcsText(`Khung giờ học định kỳ (${DOMAIN_MAP[item.domain]?.label || item.domain}) · ${dur} phút`)}`,
        'END:VEVENT'
      );
    }
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

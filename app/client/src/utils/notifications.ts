import { ExamCountdown, StudyTask, WeeklyScheduleItem } from '../types';
import { getDaysUntilDate } from './plannerToolsStorage';
import { getTodayDateStr } from './sm2';

export interface NotificationPrefs {
  enabled: boolean;
  pomodoroFinish: boolean;
  studyAndExams: boolean;
  dueCards: boolean;
}

const PREFS_KEY = 'scholaros_notification_prefs_v1';
const SENT_LOG_KEY = 'scholaros_notification_sent_log_v1';

const DEFAULT_PREFS: NotificationPrefs = {
  enabled: false,
  pomodoroFinish: true,
  studyAndExams: true,
  dueCards: true,
};

const prefListeners = new Set<(prefs: NotificationPrefs) => void>();

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.Notification !== 'undefined';
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    return window.Notification.permission;
  } catch {
    return 'unsupported';
  }
}

export function getNotificationPrefs(): NotificationPrefs {
  if (typeof window === 'undefined') return { ...DEFAULT_PREFS };
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
    return {
      enabled: Boolean(parsed.enabled),
      pomodoroFinish: parsed.pomodoroFinish !== false,
      studyAndExams: parsed.studyAndExams !== false,
      dueCards: parsed.dueCards !== false,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function updateNotificationPrefs(patch: Partial<NotificationPrefs>): NotificationPrefs {
  const next: NotificationPrefs = { ...getNotificationPrefs(), ...patch };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  prefListeners.forEach((cb) => cb(next));
  return next;
}

export function subscribeNotificationPrefs(
  cb: (prefs: NotificationPrefs) => void
): () => void {
  prefListeners.add(cb);
  return () => {
    prefListeners.delete(cb);
  };
}

export async function requestNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    if (window.Notification.permission === 'granted') return 'granted';
    if (window.Notification.permission === 'denied') return 'denied';
    const result = await window.Notification.requestPermission();
    return result;
  } catch {
    return 'denied';
  }
}

export function sendBrowserNotification(
  title: string,
  options?: {
    body?: string;
    tag?: string;
    silent?: boolean;
  }
): boolean {
  if (!isNotificationSupported()) return false;
  if (getNotificationPermission() !== 'granted') return false;
  try {
    const n = new window.Notification(title, {
      body: options?.body,
      tag: options?.tag,
      icon: '/icon.svg',
      badge: '/icon.svg',
      silent: options?.silent ?? false,
    });
    n.onclick = () => {
      try {
        window.focus();
        n.close();
      } catch {
        // Ignore focus errors in restricted iframes
      }
    };
    window.setTimeout(() => {
      try {
        n.close();
      } catch {
        // Ignore close errors
      }
    }, 9000);
    return true;
  } catch {
    return false;
  }
}

export async function sendTestNotification(
  userName: string,
  companionName: string
): Promise<{ ok: boolean; message: string; permission: NotificationPermission | 'unsupported' }> {
  if (!isNotificationSupported()) {
    return {
      ok: false,
      permission: 'unsupported',
      message: 'Trình duyệt hiện tại không hỗ trợ Web Notification.',
    };
  }

  let perm = getNotificationPermission();
  if (perm === 'default') {
    perm = await requestNotificationPermission();
  }

  if (perm === 'denied') {
    return {
      ok: false,
      permission: 'denied',
      message:
        'Quyền thông báo đang bị chặn trên trình duyệt. Anh hãy bấm biểu tượng ổ khóa trên thanh địa chỉ và chọn Cho phép Thông báo nhé.',
    };
  }

  if (perm !== 'granted') {
    return {
      ok: false,
      permission: perm,
      message: 'Anh chưa cấp quyền thông báo cho trình duyệt.',
    };
  }

  const anh = userName.trim() || 'Anh';
  const em = (companionName || 'Em').trim() || 'Em';
  const sent = sendBrowserNotification(`ScholarOS · ${em} nhắc nhẹ ✨`, {
    body: `Thông báo học tập đã sẵn sàng! ${em} sẽ nhắc ${anh.toLowerCase()} khi xong phiên Pomodoro, gần kỳ thi và khi có thẻ SM-2 cần ôn ☕`,
    tag: 'scholaros-test-notification',
  });

  if (!sent) {
    return {
      ok: false,
      permission: perm,
      message:
        'Trình duyệt hoặc khung xem trước đang hạn chế cửa sổ thông báo hệ thống — khi mở trực tiếp trên tab trình duyệt, thông báo sẽ hiện đầy đủ nhé.',
    };
  }

  return {
    ok: true,
    permission: 'granted',
    message: `Đã gửi thông báo thử từ ${em} 🔔`,
  };
}

export function notifyPomodoroComplete(
  completedPhase: 'focus' | 'short_break' | 'long_break',
  minutes: number,
  userName: string,
  companionName: string
): boolean {
  const prefs = getNotificationPrefs();
  if (!prefs.enabled || !prefs.pomodoroFinish) return false;
  if (getNotificationPermission() !== 'granted') return false;

  const anh = userName.trim() || 'Anh';
  const em = (companionName || 'Em').trim() || 'Em';

  if (completedPhase === 'focus') {
    return sendBrowserNotification(`Hoàn thành Pomodoro ${minutes} phút 🎯`, {
      body: `${anh} giỏi quá! Nghỉ ngơi vài phút, uống ngụm nước cùng ${em.toLowerCase()} rồi mình học tiếp nhé ☕`,
      tag: 'scholaros-pomodoro-finish',
    });
  }

  return sendBrowserNotification('Hết giờ nghỉ Pomodoro ✨', {
    body: `Quay lại bàn học cùng ${em.toLowerCase()} nhé ${anh.toLowerCase()} ơi!`,
    tag: 'scholaros-pomodoro-break-end',
  });
}

function getSentLog(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SENT_LOG_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function markSentToday(eventKey: string, todayStr: string): void {
  if (typeof window === 'undefined') return;
  try {
    const log = getSentLog();
    log[eventKey] = todayStr;
    // Keep log compact
    const entries = Object.entries(log).slice(-30);
    window.localStorage.setItem(SENT_LOG_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore storage errors
  }
}

function wasSentToday(eventKey: string, todayStr: string): boolean {
  return getSentLog()[eventKey] === todayStr;
}

function getCurrentScheduleSlot(): 'morning' | 'afternoon' | 'evening' {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

function getTodayDayIndexMondayZero(): number {
  const jsDay = new Date().getDay(); // 0=Sun..6=Sat
  return jsDay === 0 ? 6 : jsDay - 1; // 0=Mon..6=Sun
}

export function checkAndNotifyStudyReminders(params: {
  dueCardsCount: number;
  exams: ExamCountdown[];
  schedule: WeeklyScheduleItem[];
  tasks: StudyTask[];
  userName: string;
  companionName: string;
}): void {
  const prefs = getNotificationPrefs();
  if (!prefs.enabled) return;
  if (getNotificationPermission() !== 'granted') return;

  const todayStr = getTodayDateStr();
  const anh = params.userName.trim() || 'Anh';
  const em = (params.companionName || 'Em').trim() || 'Em';

  // 1. Upcoming Exams within 3 days (including today)
  if (prefs.studyAndExams && params.exams.length > 0) {
    const soonExam = params.exams
      .map((ex) => ({ ...ex, daysLeft: getDaysUntilDate(ex.date) }))
      .filter((ex) => ex.daysLeft >= 0 && ex.daysLeft <= 3)
      .sort((a, b) => a.daysLeft - b.daysLeft)[0];

    if (soonExam) {
      const key = `exam:${soonExam.id}`;
      if (!wasSentToday(key, todayStr)) {
        const dayText =
          soonExam.daysLeft === 0
            ? 'diễn ra hôm nay'
            : soonExam.daysLeft === 1
              ? 'còn 1 ngày nữa'
              : `còn ${soonExam.daysLeft} ngày nữa`;
        const sent = sendBrowserNotification(`Sắp tới kỳ thi: ${soonExam.title} 📅`, {
          body: `Kỳ thi ${dayText}! ${em} đã chuẩn bị sẵn Sổ tay & Quiz để ${anh.toLowerCase()} ôn nước rút.`,
          tag: 'scholaros-upcoming-exam',
        });
        if (sent) {
          markSentToday(key, todayStr);
          return; // Avoid stacking multiple notifications simultaneously
        }
      }
    }

    // 2. Active scheduled study slot or tasks due today
    const dayIdx = getTodayDayIndexMondayZero();
    const slot = getCurrentScheduleSlot();
    const slotLabel = slot === 'morning' ? 'buổi sáng' : slot === 'afternoon' ? 'buổi chiều' : 'buổi tối';
    const scheduledNow = params.schedule.find(
      (item) => item.dayIndex === dayIdx && item.slot === slot && item.topic.trim().length > 0
    );

    if (scheduledNow) {
      const key = `schedule:${dayIdx}:${slot}`;
      if (!wasSentToday(key, todayStr)) {
        const sent = sendBrowserNotification(`Lịch học ${slotLabel} hôm nay 📚`, {
          body: `${scheduledNow.topic} (${scheduledNow.minutes} phút) — cùng ${em.toLowerCase()} mở Pomodoro học nhẹ nhé ${anh.toLowerCase()}!`,
          tag: 'scholaros-schedule-slot',
        });
        if (sent) {
          markSentToday(key, todayStr);
          return;
        }
      }
    } else {
      const dueTodayTasks = params.tasks.filter(
        (t) => t.status !== 'done' && t.dueDate === todayStr
      );
      if (dueTodayTasks.length > 0 && !wasSentToday('tasks:due-today', todayStr)) {
        const sent = sendBrowserNotification(
          `Có ${dueTodayTasks.length} đầu việc cần hoàn thành hôm nay`,
          {
            body: `Ưu tiên: "${dueTodayTasks[0].title}" — mở ScholarOS để bắt đầu cùng ${em.toLowerCase()} nhé.`,
            tag: 'scholaros-tasks-today',
          }
        );
        if (sent) {
          markSentToday('tasks:due-today', todayStr);
          return;
        }
      }
    }
  }

  // 3. Due SM-2 Flashcards reminder
  if (prefs.dueCards && params.dueCardsCount > 0 && !wasSentToday('cards:due', todayStr)) {
    const sent = sendBrowserNotification(
      `${params.dueCardsCount} thẻ Flashcard SM-2 đang đến hạn ôn 🧠`,
      {
        body: `Chỉ mất 2 phút ôn nhanh để giữ trí nhớ dài hạn và nối dài chuỗi học cùng ${em.toLowerCase()} nhé ${anh.toLowerCase()}!`,
        tag: 'scholaros-due-cards',
      }
    );
    if (sent) {
      markSentToday('cards:due', todayStr);
    }
  }
}

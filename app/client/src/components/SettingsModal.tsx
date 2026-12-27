import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Check,
  ChevronDown,
  CloudDownload,
  CloudUpload,
  Copy,
  Download,
  Eraser,
  Eye,
  EyeOff,
  Lightbulb,
  Loader2,
  Lock,
  Moon,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  AppSettings,
  ChatThread,
  ConcreteGeminiModelId,
  FontSizeScale,
  GEMINI_MODELS,
  GeminiModelId,
  HeadingStylePreference,
  ScholarData,
  getAIModelDefinition,
  normalizeGeminiModelId,
} from '../types';
import {
  AIStatus,
  AITestResult,
  countCustomGeminiKeys,
  testAIConnection,
} from '../services/aiClient';
import { pullFromSupabase, pushToSupabase } from '../utils/storage';
import {
  createPrivacyLockConfig,
  savePrivacyLockConfig,
  verifyPrivacyPin,
} from '../utils/privacyLock';
import { AIModelAdvisorModal, ModelAdvisorToast } from './AIModelAdvisorModal';
import {
  AIModelPicker,
  AUTO_MODEL_LABEL,
  AUTO_MODEL_SHORT_DESC,
  MANUAL_MODELS_DIVIDER_LABEL,
  MODEL_VISUAL_META,
  ROLE_TAG_STYLES,
  renderModelWhenToUse,
} from './AIModelPicker';
import {
  AudioPrefs,
  getAudioPrefs,
  playReceiveChime,
  playSecondTick,
  playSoftTap,
  playTypingKeySound,
  setTypingSoundEnabled,
  subscribeAudioPrefs,
  updateAudioPrefs,
} from '../utils/audio';
import {
  isCelebrationSoundEnabled,
  playCelebrationChord,
  setCelebrationSoundEnabled,
  subscribeCelebrationSound,
} from '../utils/celebration';
import {
  NotificationPrefs,
  getNotificationPermission,
  getNotificationPrefs,
  isNotificationSupported,
  requestNotificationPermission,
  sendTestNotification,
  subscribeNotificationPrefs,
  updateNotificationPrefs,
} from '../utils/notifications';
import { usePWAInstall } from '../utils/pwaInstall';
import {
  BackupValidationResult,
  exportFullScholarOSBackupAsync,
  exportScholarOSBackupAsync,
  getLastBackupAt,
  restoreScholarOSBackup,
  validateBackupFileAsync,
} from '../utils/backupStorage';
import { getBootState } from '../storage/bootstrap';
import {
  BG_PATTERNS,
  BgPatternId,
  DARK_MOOD_THEMES,
  LIGHT_MOOD_THEMES,
  MoodThemeId,
} from '../utils/moodTheme';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  data: ScholarData;
  aiStatus: AIStatus;
  onRefreshAIStatus: () => Promise<void>;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onImportFullData: (nextData: ScholarData) => void;
  onProfileRestored?: (restoredData: ScholarData, restoredChatThreads?: ChatThread[]) => void;
  onCleanSlateReset: () => void;
  onOpenOnboarding: () => void;
  onLockNow?: () => void;
  moodTheme?: MoodThemeId;
  onSelectMoodTheme?: (mood: MoodThemeId) => void;
  bgPattern?: BgPatternId;
  onSelectBgPattern?: (pattern: BgPatternId) => void;
  dailyAutoMood?: boolean;
  onToggleDailyAutoMood?: () => void;
}

type SettingsTabId = 'general' | 'ai' | 'data' | 'security';

const SETTINGS_TABS: Array<{ id: SettingsTabId; label: string }> = [
  { id: 'general', label: 'Chung & Giao diện' },
  { id: 'ai', label: 'Trí tuệ Nhân tạo (AI)' },
  { id: 'data', label: 'Dữ liệu & Đồng bộ' },
  { id: 'security', label: 'Bảo mật' },
];

const SUPABASE_SQL_SNIPPET = `create table if not exists scholaros_snapshots (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz default now()
);`;

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  data,
  aiStatus,
  onRefreshAIStatus,
  onUpdateSettings,
  onImportFullData,
  onProfileRestored,
  onCleanSlateReset,
  onOpenOnboarding,
  onLockNow,
  moodTheme = 'paper',
  onSelectMoodTheme,
  bgPattern = 'clean',
  onSelectBgPattern,
  dailyAutoMood = false,
  onToggleDailyAutoMood,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTabId>('general');
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [sqlOpen, setSqlOpen] = useState(false);

  const [syncBusy, setSyncBusy] = useState<'push' | 'pull' | null>(null);
  const [checkingAI, setCheckingAI] = useState(false);
  const [testingAI, setTestingAI] = useState(false);
  const [aiTestResult, setAiTestResult] = useState<AITestResult | null>(null);
  const [syncMessage, setSyncMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(() => getLastBackupAt());
  const [pendingRestore, setPendingRestore] = useState<{
    fileName: string;
    validation: BackupValidationResult;
  } | null>(null);
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [recoveryRequired, setRecoveryRequired] = useState<boolean>(
    () => getBootState() === 'recovery'
  );
  const [copiedSql, setCopiedSql] = useState(false);
  const [confirmCleanSlate, setConfirmCleanSlate] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [currentPinCheck, setCurrentPinCheck] = useState('');
  const [autoLockCheck, setAutoLockCheck] = useState(true);
  const [pinBusy, setPinBusy] = useState(false);
  const [pinMsg, setPinMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [advisorToast, setAdvisorToast] = useState<string | null>(null);
  const [audioPrefs, setAudioPrefs] = useState<AudioPrefs>(() => getAudioPrefs());
  const [celebrationSoundOn, setCelebrationSoundOn] = useState<boolean>(() =>
    isCelebrationSoundEnabled()
  );
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(() => getNotificationPrefs());
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermission()
  );
  const [notifFeedback, setNotifFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [pwaGuideOpen, setPwaGuideOpen] = useState(false);
  const [pwaFeedback, setPwaFeedback] = useState<string | null>(null);
  const pwa = usePWAInstall();
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return subscribeAudioPrefs(setAudioPrefs);
  }, []);

  useEffect(() => {
    return subscribeCelebrationSound(setCelebrationSoundOn);
  }, []);

  useEffect(() => {
    return subscribeNotificationPrefs(setNotifPrefs);
  }, []);

  useEffect(() => {
    if (open) {
      setNotifPerm(getNotificationPermission());
      setLastBackupAt(getLastBackupAt());
    } else {
      setShowGeminiKey(false);
      setPendingRestore(null);
    }
  }, [open]);

  useEffect(() => {
    if (!advisorToast) return;
    const timer = window.setTimeout(() => setAdvisorToast(null), 3400);
    return () => window.clearTimeout(timer);
  }, [advisorToast]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (advisorOpen) {
        setAdvisorOpen(false);
        return;
      }
      if (pwaGuideOpen) {
        setPwaGuideOpen(false);
        return;
      }
      if (pendingRestore) {
        setPendingRestore(null);
        return;
      }
      onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, advisorOpen, pwaGuideOpen, pendingRestore, onClose]);

  if (!open) return null;

  const { settings } = data;
  const displayUser = settings.userName.trim() || 'Anh';
  const displayCompanion = settings.companionName.trim() || 'Em';
  const userLower = displayUser.toLowerCase();
  const companionLower = displayCompanion.toLowerCase();

  const activeModel: GeminiModelId = normalizeGeminiModelId(settings.aiModel);
  const activeModelDef = getAIModelDefinition(activeModel);
  const currentFontSize: FontSizeScale = settings.fontSize || 'medium';
  const currentHeadingStyle: HeadingStylePreference = settings.headingStyle || 'editorial';
  const lockEnabled = Boolean(settings.privacyLock?.enabled);
  const customGeminiKeyCount = countCustomGeminiKeys(settings.geminiApiKey);
  const geminiReady = customGeminiKeyCount > 0 || aiStatus.configured;

  const [fullBackupBusy, setFullBackupBusy] = useState(false);

  const handleExportProfileBackup = async (mode: 'quick' | 'full' = 'quick') => {
    setSyncMessage(null);
    if (mode === 'full') {
      setFullBackupBusy(true);
    }
    try {
      const result =
        mode === 'full'
          ? await exportFullScholarOSBackupAsync(data)
          : await exportScholarOSBackupAsync(data, { mode: 'quick' });
      setLastBackupAt(result.exportedAt);
      if (mode === 'quick' && result.omittedMediaCount > 0) {
        setSyncMessage({
          type: 'ok',
          text: `Đã tải sao lưu nhanh ${result.fileName} (đã ẩn API key & mã PIN). Lưu ý: đã loại trừ ${result.omittedMediaCount} tệp ảnh/audio nặng > 50 KB — dùng "Tải sao lưu đầy đủ" nếu cần giữ toàn bộ media ✨`,
        });
      } else if (mode === 'full') {
        setSyncMessage({
          type: 'ok',
          text: `Đã tải sao lưu đầy đủ ${result.fileName} (kèm toàn bộ media + checksum SHA-256, đã ẩn API key & mã PIN) ✨`,
        });
      } else {
        setSyncMessage({
          type: 'ok',
          text: `Đã tải tệp sao lưu ${result.fileName} (đã tự động ẩn toàn bộ API key & mã PIN) ✨`,
        });
      }
    } catch (err) {
      setSyncMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể xuất tệp sao lưu lúc này.',
      });
    } finally {
      if (mode === 'full') {
        setFullBackupBusy(false);
      }
    }
  };

  const handleSelectBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSyncMessage(null);
    setPendingRestore(null);
    try {
      const text = await file.text();
      const validation = await validateBackupFileAsync(text);
      if (!validation.valid) {
        setSyncMessage({
          type: 'err',
          text: validation.error || 'Tệp sao lưu không hợp lệ.',
        });
        return;
      }
      setPendingRestore({ fileName: file.name, validation });
    } catch (err) {
      setSyncMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể đọc tệp sao lưu.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmRestoreBackup = async () => {
    if (!pendingRestore || restoreBusy || recoveryRequired) return;
    if (getBootState() === 'recovery') {
      setRecoveryRequired(true);
      setSyncMessage({
        type: 'err',
        text: 'Phát hiện nhật ký phục hồi chưa giải quyết. Vui lòng tải lại trang để hoàn tất phục hồi trước khi thử khôi phục mới.',
      });
      return;
    }
    setRestoreBusy(true);
    setSyncMessage(null);
    try {
      const result = await restoreScholarOSBackup(pendingRestore.validation, data);
      if (onProfileRestored) {
        onProfileRestored(result.restoredScholarData, result.restoredChatThreads);
      } else {
        onImportFullData(result.restoredScholarData);
      }
      setPendingRestore(null);
      setSyncMessage({
        type: 'ok',
        text: `${displayCompanion} đã khôi phục hồ sơ thành công cho ${userLower} (giữ nguyên Gemini API Key & mã PIN trên máy) ✨`,
      });
    } catch (err) {
      const errText =
        err instanceof Error ? err.message : 'Không thể khôi phục hồ sơ từ tệp sao lưu.';
      if (
        getBootState() === 'recovery' ||
        /nhật ký phục hồi|tải lại trang để hoàn tất phục hồi|pending_restore/i.test(errText)
      ) {
        setRecoveryRequired(true);
      }
      setSyncMessage({
        type: 'err',
        text: errText,
      });
    } finally {
      setRestoreBusy(false);
    }
  };

  const handlePushCloud = async () => {
    setSyncMessage(null);
    setSyncBusy('push');
    try {
      await pushToSupabase(settings.cloudSync, data);
      onUpdateSettings({
        cloudSync: {
          ...settings.cloudSync,
          lastSyncedAt: new Date().toISOString(),
        },
      });
      setSyncMessage({ type: 'ok', text: 'Đã đẩy bản đồng bộ mới nhất lên Supabase thành công ✨' });
    } catch (err) {
      setSyncMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Đồng bộ lên Supabase thất bại.',
      });
    } finally {
      setSyncBusy(null);
    }
  };

  const handlePullCloud = async () => {
    setSyncMessage(null);
    setSyncBusy('pull');
    try {
      const pulled = await pullFromSupabase(settings.cloudSync);
      onImportFullData({
        ...data,
        ...pulled,
        library: Array.isArray(pulled.library) ? pulled.library : data.library,
        mistakes: Array.isArray(pulled.mistakes) ? pulled.mistakes : data.mistakes,
        reflections: Array.isArray(pulled.reflections) ? pulled.reflections : data.reflections,
        settings: {
          ...data.settings,
          ...(pulled.settings || {}),
          companionName: pulled.settings?.companionName || data.settings.companionName || 'Em',
          aiModel: normalizeGeminiModelId(pulled.settings?.aiModel),
          geminiApiKey: settings.geminiApiKey || '',
          cloudSync: settings.cloudSync,
        },
      });
      setSyncMessage({ type: 'ok', text: 'Đã tải và cập nhật dữ liệu mới nhất từ Supabase ✨' });
    } catch (err) {
      setSyncMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Tải dữ liệu từ Supabase thất bại.',
      });
    } finally {
      setSyncBusy(null);
    }
  };

  const handlePingAI = async () => {
    setCheckingAI(true);
    try {
      await onRefreshAIStatus();
    } finally {
      setCheckingAI(false);
    }
  };

  const handleTestAIConnection = async () => {
    setTestingAI(true);
    setAiTestResult(null);
    try {
      const res = await testAIConnection(activeModel);
      setAiTestResult(res);
      await onRefreshAIStatus();
    } catch (err) {
      setAiTestResult({
        ok: false,
        statusCode: 500,
        testedModel: activeModel,
        message: err instanceof Error ? err.message : 'Không kiểm tra được kết nối lúc này.',
      });
    } finally {
      setTestingAI(false);
    }
  };

  const handleSetOrChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinMsg(null);
    if (lockEnabled) {
      const okCurrent = await verifyPrivacyPin(currentPinCheck, settings.privacyLock);
      if (!okCurrent) {
        setPinMsg({ type: 'err', text: 'Mã PIN hiện tại chưa khớp, anh kiểm tra lại nhé.' });
        return;
      }
    }
    if (pinInput.trim().length < 4 || pinInput.trim().length > 24) {
      setPinMsg({ type: 'err', text: 'Mã PIN hoặc mật khẩu mới cần từ 4 đến 24 ký tự.' });
      return;
    }
    if (pinInput !== pinConfirm) {
      setPinMsg({ type: 'err', text: 'Hai lần nhập mã PIN mới chưa khớp nhau.' });
      return;
    }
    setPinBusy(true);
    try {
      const cfg = await createPrivacyLockConfig(
        pinInput,
        lockEnabled ? Boolean(settings.privacyLock?.autoLockOnLoad) : autoLockCheck
      );
      savePrivacyLockConfig(cfg);
      onUpdateSettings({ privacyLock: cfg });
      setPinInput('');
      setPinConfirm('');
      setCurrentPinCheck('');
      setPinMsg({
        type: 'ok',
        text: lockEnabled
          ? `Đã cập nhật mã PIN bảo mật mới cho ${userLower} ✨`
          : 'Đã bật Khóa riêng tư (mã hóa SHA-256 + salt) ✨',
      });
    } catch (err) {
      setPinMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể lưu mã PIN.',
      });
    } finally {
      setPinBusy(false);
    }
  };

  const handleDisablePin = async () => {
    setPinMsg(null);
    if (!settings.privacyLock) return;
    setPinBusy(true);
    try {
      const ok = await verifyPrivacyPin(currentPinCheck, settings.privacyLock);
      if (!ok) {
        setPinMsg({ type: 'err', text: 'Nhập đúng mã PIN hiện tại để tắt khóa riêng tư nhé.' });
        return;
      }
      savePrivacyLockConfig(null);
      onUpdateSettings({ privacyLock: undefined });
      setCurrentPinCheck('');
      setPinInput('');
      setPinConfirm('');
      setPinMsg({ type: 'ok', text: 'Đã gỡ Khóa PIN riêng tư.' });
    } finally {
      setPinBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Cài đặt ScholarOS"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] overflow-hidden"
      >
        {/* Modal Header */}
        <div className="shrink-0 px-4 sm:px-6 pt-5 pb-3.5 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              Cài đặt góc học riêng ☕
            </h2>
            <p className="text-xs text-[#6B655E] dark:text-[#9B958C] mt-0.5">
              Lưu ưu tiên ngoại tuyến trên trình duyệt, riêng tư cùng {companionLower} và không yêu cầu đăng nhập.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cài đặt"
            className="p-1.5 rounded-lg text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#EFECE6] dark:hover:bg-[#24221F] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Top 4 Neat Tabs */}
        <div className="shrink-0 px-4 sm:px-6 border-b border-[#E6E2DA] dark:border-[#2D2B28] overflow-x-auto overflow-y-hidden">
          <div
            role="tablist"
            aria-label="Danh mục cài đặt"
            className="flex items-center gap-5 sm:gap-6 min-w-max"
          >
            {SETTINGS_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    playSoftTap();
                    setActiveTab(tab.id);
                  }}
                  className={`py-2.5 sm:py-3 text-sm leading-snug font-medium border-b-2 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-[#1C1917] dark:border-[#F2EFE9] text-[#1C1917] dark:text-[#F2EFE9]'
                      : 'border-transparent text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Tab Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-6">
          {/* TAB 1: CHUNG & GIAO DIỆN */}
          {activeTab === 'general' && (
            <>
              {/* Compact Onboarding Strip */}
              <div className="px-4 py-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    Thiết lập nhanh 1 phút cùng {displayCompanion} ✨
                  </p>
                  <p className="text-xs text-[#6B655E] dark:text-[#9B958C] mt-0.5">
                    Chọn lĩnh vực ưu tiên, đặt 1 mục tiêu thật và dọn dữ liệu mẫu trong 3 bước ngắn.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenOnboarding();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Mở trình thiết lập</span>
                </button>
              </div>

              {/* Xưng hô đồng hành */}
              <section className="p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    Xưng hô đồng hành
                  </h3>
                  <p className="text-xs text-[#6B655E] dark:text-[#9B958C] mt-0.5">
                    Tùy chỉnh cách gọi tên thân mật trong lời chào, hộp thoại AI và tổng kết cuối ngày.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="settings-user-name"
                      className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1.5"
                    >
                      Tên gọi của anh (mặc định: Anh)
                    </label>
                    <input
                      id="settings-user-name"
                      type="text"
                      value={settings.userName}
                      onChange={(e) => onUpdateSettings({ userName: e.target.value })}
                      placeholder="Anh"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="settings-companion-name"
                      className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1.5"
                    >
                      Tên người đồng hành (mặc định: Em)
                    </label>
                    <input
                      id="settings-companion-name"
                      type="text"
                      value={settings.companionName || 'Em'}
                      onChange={(e) => onUpdateSettings({ companionName: e.target.value })}
                      placeholder="Em"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                    />
                  </div>
                </div>

                <p className="text-xs italic text-[#6B655E] dark:text-[#9B958C] pt-3 border-t border-[#EFECE6] dark:border-[#262422]">
                  Xem trước: “Chào {userLower} yêu quý ☕✨ — {displayCompanion} đã dọn sẵn bàn học và luôn ở đây đồng hành cùng {userLower} 💛”
                </p>
              </section>

              {/* Giao diện đọc sách & Phông chữ chuẩn Tiếng Việt */}
              <section className="p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    Giao diện đọc sách &amp; Phông chữ Tiếng Việt
                  </h3>
                  <p className="text-xs text-[#6B655E] dark:text-[#9B958C] mt-0.5">
                    Tối ưu sắc nét cho dấu Tiếng Việt với Be Vietnam Pro &amp; Lora; tự động lưu trên trình duyệt.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2.5 sm:col-span-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="block text-xs text-[#6B655E] dark:text-[#9B958C]">
                        Không gian màu nền (5 Sáng · 5 Tối)
                      </span>
                      {onToggleDailyAutoMood && (
                        <button
                          type="button"
                          onClick={() => {
                            playSoftTap();
                            onToggleDailyAutoMood();
                          }}
                          aria-pressed={dailyAutoMood}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors cursor-pointer ${
                            dailyAutoMood
                              ? 'border-amber-400/80 dark:border-amber-600/70 bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-200'
                              : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                          }`}
                        >
                          <Sparkles className="w-3 h-3 shrink-0" />
                          <span>{dailyAutoMood ? 'Đang tự đổi nền mỗi ngày' : 'Tự đổi nền mỗi ngày'}</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C]">
                          <Sun className="w-3 h-3" />
                          <span>Nền sáng dịu mắt</span>
                        </span>
                        <div className="grid grid-cols-5 gap-1.5">
                          {LIGHT_MOOD_THEMES.map((mood) => {
                            const active = moodTheme === mood.id;
                            return (
                              <button
                                key={mood.id}
                                type="button"
                                onClick={() => {
                                  playSoftTap();
                                  if (onSelectMoodTheme) onSelectMoodTheme(mood.id);
                                  else onUpdateSettings({ theme: 'light' });
                                }}
                                aria-pressed={active}
                                title={`${mood.emoji} ${mood.name} — ${mood.description}`}
                                className={`py-2 px-1 rounded-xl border flex flex-col items-center justify-center gap-1 text-center transition-all cursor-pointer ${
                                  active
                                    ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#FFFFFF] dark:bg-[#262422] text-[#1C1917] dark:text-[#F2EFE9] ring-1 ring-[#1C1917]/15 dark:ring-[#F2EFE9]/25 font-medium'
                                    : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#161514] text-[#6B655E] dark:text-[#9B958C] hover:bg-[#FFFFFF] dark:hover:bg-[#1F1E1C]'
                                }`}
                              >
                                <span
                                  className="w-5 h-5 rounded-full border flex items-center justify-center"
                                  style={{ backgroundColor: mood.swatchBg, borderColor: mood.swatchBorder }}
                                  aria-hidden="true"
                                >
                                  <span
                                    className="w-2 h-2 rounded-full"
                                    style={{ backgroundColor: mood.swatchAccent }}
                                  />
                                </span>
                                <span className="text-[10.5px] leading-tight truncate max-w-full">
                                  {mood.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C]">
                          <Moon className="w-3 h-3" />
                          <span>Nền tối học đêm</span>
                        </span>
                        <div className="grid grid-cols-5 gap-1.5">
                          {DARK_MOOD_THEMES.map((mood) => {
                            const active = moodTheme === mood.id;
                            return (
                              <button
                                key={mood.id}
                                type="button"
                                onClick={() => {
                                  playSoftTap();
                                  if (onSelectMoodTheme) onSelectMoodTheme(mood.id);
                                  else onUpdateSettings({ theme: 'dark' });
                                }}
                                aria-pressed={active}
                                title={`${mood.emoji} ${mood.name} — ${mood.description}`}
                                className={`py-2 px-1 rounded-xl border flex flex-col items-center justify-center gap-1 text-center transition-all cursor-pointer ${
                                  active
                                    ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#FFFFFF] dark:bg-[#262422] text-[#1C1917] dark:text-[#F2EFE9] ring-1 ring-[#1C1917]/15 dark:ring-[#F2EFE9]/25 font-medium'
                                    : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#161514] text-[#6B655E] dark:text-[#9B958C] hover:bg-[#FFFFFF] dark:hover:bg-[#1F1E1C]'
                                }`}
                              >
                                <span
                                  className="w-5 h-5 rounded-full border flex items-center justify-center"
                                  style={{ backgroundColor: mood.swatchBg, borderColor: mood.swatchBorder }}
                                  aria-hidden="true"
                                >
                                  <span
                                    className="w-2 h-2 rounded-full"
                                    style={{ backgroundColor: mood.swatchAccent }}
                                  />
                                </span>
                                <span className="text-[10.5px] leading-tight whitespace-nowrap">
                                  {mood.id === 'espresso' ? 'Cà Phê' : mood.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {onSelectBgPattern && (
                      <div className="space-y-1.5 pt-1">
                        <span className="block text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C]">
                          Họa tiết nền bàn học
                        </span>
                        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                          {BG_PATTERNS.map((pat) => {
                            const active = bgPattern === pat.id;
                            return (
                              <button
                                key={pat.id}
                                type="button"
                                onClick={() => {
                                  playSoftTap();
                                  onSelectBgPattern(pat.id);
                                }}
                                aria-pressed={active}
                                title={pat.description}
                                className={`py-2 px-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                                  active
                                    ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#FFFFFF] dark:bg-[#262422] text-[#1C1917] dark:text-[#F2EFE9]'
                                    : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                                }`}
                              >
                                <span className="mr-1" aria-hidden="true">{pat.emoji}</span>
                                <span>{pat.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-xs text-[#6B655E] dark:text-[#9B958C]">
                      Cỡ chữ đọc
                    </span>
                    <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F3F1EC] dark:bg-[#141312] border border-[#E6E2DA] dark:border-[#2D2B28]">
                      {(
                        [
                          { id: 'small' as FontSizeScale, label: 'Gọn' },
                          { id: 'medium' as FontSizeScale, label: 'Chuẩn' },
                          { id: 'large' as FontSizeScale, label: 'Lớn' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            playSoftTap();
                            onUpdateSettings({ fontSize: opt.id });
                          }}
                          aria-pressed={currentFontSize === opt.id}
                          className={`py-2 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                            currentFontSize === opt.id
                              ? 'bg-[#FFFFFF] dark:bg-[#262422] text-[#1C1917] dark:text-[#F2EFE9] shadow-[0_1px_2px_rgba(28,25,23,0.08)]'
                              : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Phong cách tiêu đề: Học thuật · Lora vs Hiện đại · Be Vietnam Pro */}
                <div className="pt-3 border-t border-[#EFECE6] dark:border-[#262422] space-y-2">
                  <span className="block text-xs text-[#6B655E] dark:text-[#9B958C]">
                    Phong cách tiêu đề
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(
                      [
                        {
                          id: 'editorial' as HeadingStylePreference,
                          title: 'Học thuật · Lora',
                          sample: 'Tiếng Việt mượt nét, ấm áp kiểu sách in',
                          previewFont: '"Lora", Georgia, serif',
                        },
                        {
                          id: 'modern' as HeadingStylePreference,
                          title: 'Hiện đại · Be Vietnam Pro',
                          sample: 'Sắc nét, gọn gàng và đồng nhất toàn trang',
                          previewFont: '"Be Vietnam Pro", sans-serif',
                        },
                      ] as const
                    ).map((opt) => {
                      const active = currentHeadingStyle === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            playSoftTap();
                            onUpdateSettings({ headingStyle: opt.id });
                          }}
                          aria-pressed={active}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            active
                              ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#FAF9F6] dark:bg-[#141312] shadow-[0_1px_3px_rgba(28,25,23,0.08)]'
                              : 'border-[#E6E2DA] dark:border-[#2D2B28] hover:border-[#BDB6AA] dark:hover:border-[#44403B]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]"
                              style={{ fontFamily: opt.previewFont }}
                            >
                              {opt.title}
                            </span>
                            {active && (
                              <Check className="w-3.5 h-3.5 text-[#1C1917] dark:text-[#F2EFE9] shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-1 leading-snug">
                            {opt.sample}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Mục tiêu ngày & Thời lượng Pomodoro */}
              <section className="p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-4">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    Mục tiêu ngày & Pomodoro
                  </h3>
                  <span className="text-xs text-[#6B655E] dark:text-[#9B958C]">Đơn vị: phút</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    {
                      key: 'dailyTargetMinutes',
                      label: 'Mục tiêu / ngày',
                      val: settings.dailyTargetMinutes,
                      min: 15,
                      max: 480,
                    },
                    {
                      key: 'pomodoroMinutes',
                      label: 'Phiên tập trung',
                      val: settings.pomodoroMinutes,
                      min: 5,
                      max: 90,
                    },
                    {
                      key: 'shortBreakMinutes',
                      label: 'Nghỉ ngắn',
                      val: settings.shortBreakMinutes,
                      min: 1,
                      max: 30,
                    },
                    {
                      key: 'longBreakMinutes',
                      label: 'Nghỉ dài',
                      val: settings.longBreakMinutes,
                      min: 5,
                      max: 60,
                    },
                  ].map((item) => (
                    <div key={item.key}>
                      <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1.5">
                        {item.label}
                      </label>
                      <input
                        type="number"
                        min={item.min}
                        max={item.max}
                        value={item.val}
                        onChange={(e) =>
                          onUpdateSettings({
                            [item.key]: Math.max(item.min, Number(e.target.value) || item.min),
                          })
                        }
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                      />
                    </div>
                  ))}
                </div>
              </section>

              {/* Âm thanh giao diện & Nhịp học (Web Audio ngoại tuyến) */}
              <section className="p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Âm thanh giao diện & Nhịp học
                    </h3>
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C] mt-0.5">
                      Âm thanh tổng hợp ngoại tuyến lọc trầm siêu êm dịu, không làm gián đoạn sự tập trung.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => playReceiveChime(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Nghe thử</span>
                  </button>
                </div>

                <div className="divide-y divide-[#EFECE6] dark:divide-[#262422]">
                  {/* Toggle 1: Click / AI Sounds */}
                  <div className="py-2.5 first:pt-0 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                        Âm thanh thao tác & Gia sư AI
                      </p>
                      <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-0.5">
                        Tiếng chạm nhẹ khi chuyển tab, gửi câu hỏi, nhận phản hồi và hoàn thành bài học.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={audioPrefs.uiSoundsEnabled}
                      aria-label="Bật hoặc tắt âm thanh thao tác và Gia sư AI"
                      onClick={() => {
                        const next = !audioPrefs.uiSoundsEnabled;
                        updateAudioPrefs({ uiSoundsEnabled: next });
                        if (next) playSoftTap(true);
                      }}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                        audioPrefs.uiSoundsEnabled
                          ? 'bg-[#1C1917] dark:bg-[#F2EFE9]'
                          : 'bg-[#D8D3C8] dark:bg-[#34322E]'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-[#FAF9F6] dark:bg-[#141312] transition-transform ${
                          audioPrefs.uiSoundsEnabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Toggle 2: Soft Typing Sound */}
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                        Tiếng gõ phím êm (Gõ Code & Hỏi {displayCompanion})
                      </p>
                      <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-0.5">
                        Âm gõ phím cơ trầm ấm (thock), dịu tai khi luyện code và trò chuyện cùng {companionLower}.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={audioPrefs.uiSoundsEnabled && audioPrefs.typingSoundEnabled}
                      aria-label="Bật hoặc tắt tiếng gõ phím êm trong Gõ Code và Hỏi Em"
                      onClick={() => {
                        const currentlyActive =
                          audioPrefs.uiSoundsEnabled && audioPrefs.typingSoundEnabled;
                        const next = setTypingSoundEnabled(!currentlyActive);
                        if (next) playTypingKeySound('a', true);
                      }}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                        audioPrefs.uiSoundsEnabled && audioPrefs.typingSoundEnabled
                          ? 'bg-[#1C1917] dark:bg-[#F2EFE9]'
                          : 'bg-[#D8D3C8] dark:bg-[#34322E]'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-[#FAF9F6] dark:bg-[#141312] transition-transform ${
                          audioPrefs.uiSoundsEnabled && audioPrefs.typingSoundEnabled
                            ? 'translate-x-6'
                            : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Toggle 3: Pomodoro 1Hz Tick */}
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                        Tiếng tích-tắc Focus (1Hz)
                      </p>
                      <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-0.5">
                        Nhịp tích-tắc êm dịu (Đồng hồ gỗ ấm, Kim giây cơ học, Giọt nước) mỗi giây khi đồng hồ tập trung đang chạy.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={audioPrefs.pomodoroTickEnabled}
                      aria-label="Bật hoặc tắt tiếng tích-tắc Focus"
                      onClick={() => {
                        const next = !audioPrefs.pomodoroTickEnabled;
                        updateAudioPrefs({ pomodoroTickEnabled: next });
                        if (next) playSecondTick(true, true);
                      }}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                        audioPrefs.pomodoroTickEnabled
                          ? 'bg-[#1C1917] dark:bg-[#F2EFE9]'
                          : 'bg-[#D8D3C8] dark:bg-[#34322E]'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-[#FAF9F6] dark:bg-[#141312] transition-transform ${
                          audioPrefs.pomodoroTickEnabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Toggle 4: Celebration Piano/Chime Sound */}
                  <div className="py-2.5 last:pb-0 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                        Âm thanh ăn mừng thành tựu (Piano / Chime)
                      </p>
                      <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-0.5">
                        Hợp âm ấm êm tai khi đạt AC C++, hoàn thành Focus, Quiz, Rubric hoặc khởi động 2 phút.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={celebrationSoundOn}
                      aria-label="Bật hoặc tắt âm thanh ăn mừng thành tựu"
                      onClick={() => {
                        const next = setCelebrationSoundEnabled(!celebrationSoundOn);
                        if (next) playCelebrationChord(true);
                      }}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                        celebrationSoundOn
                          ? 'bg-[#1C1917] dark:bg-[#F2EFE9]'
                          : 'bg-[#D8D3C8] dark:bg-[#34322E]'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-[#FAF9F6] dark:bg-[#141312] transition-transform ${
                          celebrationSoundOn ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* UI Volume Slider */}
                <div className="pt-3 border-t border-[#EFECE6] dark:border-[#262422] flex items-center justify-between gap-4">
                  <label
                    htmlFor="settings-ui-audio-volume"
                    className="text-xs text-[#6B655E] dark:text-[#9B958C] whitespace-nowrap"
                  >
                    Âm lượng giao diện
                  </label>
                  <div className="flex-1 max-w-xs flex items-center gap-3">
                    <input
                      id="settings-ui-audio-volume"
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={audioPrefs.uiVolume}
                      onChange={(e) => {
                        const nextVol = Number(e.target.value);
                        updateAudioPrefs({ uiVolume: nextVol });
                      }}
                      onMouseUp={() => playSoftTap(true)}
                      onTouchEnd={() => playSoftTap(true)}
                      className="flex-1 accent-[#1C1917] dark:accent-[#F2EFE9] cursor-pointer"
                    />
                    <span className="w-10 text-right text-xs font-mono tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                      {Math.round(audioPrefs.uiVolume * 100)}%
                    </span>
                  </div>
                </div>
              </section>

              {/* Thông báo học tập trình duyệt (Web Notifications) */}
              <section className="p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5">
                      <Bell className="w-4 h-4" />
                      <span>Thông báo học tập trình duyệt</span>
                    </h3>
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C] mt-0.5">
                      Nhắc nhẹ khi xong phiên Pomodoro, sắp tới giờ học/kỳ thi và khi có thẻ Flashcard SM-2 đến hạn ôn.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        playSoftTap();
                        setNotifFeedback(null);
                        const res = await sendTestNotification(displayUser, displayCompanion);
                        setNotifPerm(res.permission);
                        if (res.ok && !notifPrefs.enabled) {
                          updateNotificationPrefs({ enabled: true });
                        }
                        setNotifFeedback({ type: res.ok ? 'ok' : 'err', text: res.message });
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>Thử gửi thông báo 🔔</span>
                    </button>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={notifPrefs.enabled}
                      onClick={async () => {
                        playSoftTap();
                        setNotifFeedback(null);
                        if (!notifPrefs.enabled) {
                          if (!isNotificationSupported()) {
                            setNotifPerm('unsupported');
                            setNotifFeedback({
                              type: 'err',
                              text: 'Trình duyệt hiện tại không hỗ trợ Web Notification.',
                            });
                            return;
                          }
                          const perm = await requestNotificationPermission();
                          setNotifPerm(perm);
                          if (perm === 'granted') {
                            updateNotificationPrefs({ enabled: true });
                            setNotifFeedback({
                              type: 'ok',
                              text: `${displayCompanion} đã bật thông báo học tập trình duyệt rồi ✨`,
                            });
                          } else {
                            setNotifFeedback({
                              type: 'err',
                              text:
                                perm === 'denied'
                                  ? 'Quyền thông báo đang bị chặn. Anh hãy mở khóa quyền Thông báo trên thanh địa chỉ trình duyệt nhé.'
                                  : 'Anh chưa cấp quyền thông báo cho trình duyệt.',
                            });
                          }
                        } else {
                          updateNotificationPrefs({ enabled: false });
                          setNotifFeedback({
                            type: 'ok',
                            text: 'Đã tạm tắt thông báo trình duyệt.',
                          });
                        }
                      }}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                        notifPrefs.enabled
                          ? 'bg-[#1C1917] dark:bg-[#F2EFE9]'
                          : 'bg-[#D8D3C8] dark:bg-[#34322E]'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 rounded-full transition-transform ${
                          notifPrefs.enabled
                            ? 'translate-x-6 bg-[#FAF9F6] dark:bg-[#141312]'
                            : 'translate-x-1 bg-[#FFFFFF] dark:bg-[#9B958C]'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {(
                    [
                      {
                        key: 'pomodoroFinish' as const,
                        label: 'Xong phiên Pomodoro',
                        desc: 'Báo khi kết thúc tập trung hoặc giờ nghỉ',
                      },
                      {
                        key: 'studyAndExams' as const,
                        label: 'Lịch học & Kỳ thi',
                        desc: 'Nhắc ca học hôm nay & kỳ thi ≤ 3 ngày',
                      },
                      {
                        key: 'dueCards' as const,
                        label: 'Thẻ SM-2 đến hạn',
                        desc: 'Nhắc nhẹ 1 lần/ngày khi có thẻ cần ôn',
                      },
                    ] as const
                  ).map((item) => {
                    const active = notifPrefs[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        disabled={!notifPrefs.enabled}
                        onClick={() => {
                          playSoftTap();
                          updateNotificationPrefs({ [item.key]: !active });
                        }}
                        className={`p-3 rounded-lg border text-left transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                          active && notifPrefs.enabled
                            ? 'border-[#1C1917]/40 dark:border-[#F2EFE9]/40 bg-[#FAF9F6] dark:bg-[#141312]'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-transparent'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                            {item.label}
                          </span>
                          <span
                            className={`w-4 h-4 rounded border inline-flex items-center justify-center shrink-0 ${
                              active && notifPrefs.enabled
                                ? 'bg-[#1C1917] border-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:border-[#F2EFE9] dark:text-[#141312]'
                                : 'border-[#A8A29E]'
                            }`}
                          >
                            {active && notifPrefs.enabled && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-1 leading-snug">
                          {item.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B655E] dark:text-[#9B958C] pt-1 border-t border-[#EFECE6] dark:border-[#262422]">
                  <span>
                    Trạng thái quyền trình duyệt:{' '}
                    <strong className="text-[#1C1917] dark:text-[#F2EFE9]">
                      {notifPerm === 'granted'
                        ? 'Đã cho phép'
                        : notifPerm === 'denied'
                          ? 'Đang bị chặn'
                          : notifPerm === 'unsupported'
                            ? 'Chưa hỗ trợ'
                            : 'Chưa hỏi quyền'}
                    </strong>
                  </span>
                  {notifFeedback && (
                    <span
                      className={
                        notifFeedback.type === 'ok'
                          ? 'text-[#15803D] dark:text-[#4ADE80] font-medium'
                          : 'text-[#B45309] dark:text-[#FBBF24]'
                      }
                    >
                      {notifFeedback.text}
                    </span>
                  )}
                </div>
              </section>

              {/* Cài đặt ScholarOS ra màn hình chính (PWA) */}
              <section className="p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4" />
                      <span>Cài ứng dụng ScholarOS (PWA)</span>
                    </h3>
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C] mt-0.5">
                      Mở ScholarOS toàn màn hình như ứng dụng riêng trên điện thoại &amp; máy tính, không bị lẫn tab trình duyệt.
                    </p>
                  </div>

                  {pwa.isInstalled ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F0FDF4] dark:bg-[#13261A] border border-[#BBF7D0] dark:border-[#1E462D] text-xs font-medium text-[#15803D] dark:text-[#4ADE80] whitespace-nowrap shrink-0">
                      <Check className="w-3.5 h-3.5" />
                      <span>Đã cài ứng dụng</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        playSoftTap();
                        setPwaFeedback(null);
                        if (pwa.isInstallable) {
                          const outcome = await pwa.install();
                          if (outcome === 'accepted') {
                            setPwaFeedback('Đã thêm ScholarOS ra màn hình chính thành công ✨');
                          } else if (outcome === 'dismissed') {
                            setPwaFeedback('Anh có thể cài lại bất kỳ lúc nào từ đây nhé.');
                          } else {
                            setPwaGuideOpen(true);
                          }
                        } else {
                          setPwaGuideOpen((v) => !v);
                        }
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Cài ScholarOS ra màn hình chính 📱</span>
                    </button>
                  )}
                </div>

                {pwaFeedback && (
                  <p className="text-xs text-[#15803D] dark:text-[#4ADE80] font-medium">
                    {pwaFeedback}
                  </p>
                )}

                <div className="pt-1 border-t border-[#EFECE6] dark:border-[#262422]">
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setPwaGuideOpen((v) => !v);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                  >
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${pwaGuideOpen ? 'rotate-180' : ''}`}
                    />
                    <span>Hướng dẫn nhanh trên iOS / Android / Desktop</span>
                  </button>

                  {pwaGuideOpen && (
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="p-3 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-1">
                        <p className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          iPhone / iPad (Safari)
                        </p>
                        <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
                          Mở trang bằng <strong>Safari</strong> → chạm nút <strong>Chia sẻ (Share)</strong> → chọn <strong>Thêm vào Màn hình chính</strong>.
                        </p>
                      </div>
                      <div className="p-3 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-1">
                        <p className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          Android (Chrome / Edge)
                        </p>
                        <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
                          Bấm nút cài phía trên hoặc mở menu <strong>⋮</strong> góc phải → chọn <strong>Cài đặt ứng dụng</strong>.
                        </p>
                      </div>
                      <div className="p-3 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-1">
                        <p className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          Máy tính (Chrome / Edge)
                        </p>
                        <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
                          Nhấn biểu tượng <strong>Cài đặt (⊕ / màn hình)</strong> ở cuối thanh địa chỉ URL để mở cửa sổ ScholarOS độc lập.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            </>
          )}

          {/* TAB 2: TRÍ TUỆ NHÂN TẠO (AI) */}
          {activeTab === 'ai' && (
            <>
              {/* Active Model Summary Card */}
              <section className="p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                      <span>Model mặc định đang dùng</span>
                      <span aria-hidden="true"> · </span>
                      <span>Google Gemini 4</span>
                      <span aria-hidden="true"> · </span>
                      <span
                        className={
                          geminiReady
                            ? 'text-[#15803D] dark:text-[#4ADE80] font-medium'
                            : 'text-[#B45309] dark:text-[#FBBF24] font-medium'
                        }
                      >
                        {geminiReady ? 'Sẵn sàng' : 'Chưa cấu hình khóa'}
                      </span>
                    </p>
                    <h3 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                      {activeModel === 'auto'
                        ? AUTO_MODEL_LABEL
                        : activeModelDef.label}
                    </h3>
                    <p className="text-xs text-[#57534E] dark:text-[#C7C2BA]">
                      {activeModel === 'auto'
                        ? AUTO_MODEL_SHORT_DESC
                        : activeModelDef.purpose}
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono text-[#6B655E] dark:text-[#A8A29E]">{activeModelDef.id}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {activeModel !== 'auto' && (
                      <button
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          onUpdateSettings({ aiModel: 'auto' });
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-amber-300/80 dark:border-amber-700/60 bg-amber-50/85 dark:bg-amber-950/35 text-xs font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100/85 dark:hover:bg-amber-900/45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Đặt Auto ✨ mặc định</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setAdvisorOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      <span>Chọn AI 💡</span>
                    </button>
                    <button
                      type="button"
                      disabled={testingAI}
                      onClick={() => void handleTestAIConnection()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {testingAI ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>Test kết nối</span>
                    </button>
                    <button
                      type="button"
                      disabled={checkingAI}
                      onClick={handlePingAI}
                      aria-label="Kiểm tra lại trạng thái kết nối AI"
                      title="Làm mới trạng thái máy chủ"
                      className="p-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] transition-colors cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${checkingAI ? 'animate-spin' : ''}`} />
                    </button>
                  </div>
                </div>

                {aiTestResult && (
                  <div
                    className={`p-3 rounded-lg border text-xs ${
                      aiTestResult.ok && aiTestResult.statusCode === 200
                        ? 'border-[#BBF7D0] dark:border-[#14532D] bg-[#F0FDF4] dark:bg-[#12261A] text-[#15803D] dark:text-[#86EFAC]'
                        : aiTestResult.statusCode === 429
                          ? 'border-amber-300/80 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
                          : 'border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2A1515] text-[#B91C1C] dark:text-[#FCA5A5]'
                    }`}
                  >
                    {aiTestResult.message}
                  </div>
                )}

                {/* Quick Switch Across Auto + 3 Google Gemini 4 Models */}
                <div className="pt-3.5 border-t border-[#EFECE6] dark:border-[#262422] flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <label
                    htmlFor="settings-ai-model-select"
                    className="text-xs font-medium text-[#57534E] dark:text-[#B8B2A8] whitespace-nowrap shrink-0"
                  >
                    Đổi nhanh (Auto + 3 model):
                  </label>
                  <div className="flex-1 min-w-0">
                    <AIModelPicker
                      id="settings-ai-model-select"
                      value={activeModel}
                      onChange={(modelId) => onUpdateSettings({ aiModel: modelId })}
                      onOpenAdvisor={() => setAdvisorOpen(true)}
                      aiStatus={aiStatus}
                      fullWidth
                      align="left"
                      ariaLabel="Đổi nhanh model AI"
                    />
                  </div>
                </div>
              </section>

              {/* Auto ✨ + Google Gemini 4 (Auto + 3 model sẵn sàng) + Gemini API Key tùy chọn */}
              <section className="p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Google Gemini 4 (Auto ✨ + 3 model sẵn sàng)
                    </h3>
                    <p className="text-xs text-[#57534E] dark:text-[#B8B2A8] mt-0.5">
                      Đặt <strong>Auto ✨</strong> làm mặc định để tự chọn model tối ưu theo câu hỏi, hoặc chọn cố định 1 trong 3 model Google Gemini 4.
                    </p>
                  </div>
                  <span
                    className={`text-xs font-medium tabular-nums shrink-0 ${
                      geminiReady
                        ? 'text-[#15803D] dark:text-[#4ADE80]'
                        : 'text-[#6B655E] dark:text-[#9B958C]'
                    }`}
                  >
                    {customGeminiKeyCount > 0
                      ? `✓ Máy chủ + ${customGeminiKeyCount} key cá nhân`
                      : aiStatus.configured
                        ? '✓ Sẵn sàng (Paid máy chủ)'
                        : 'Chưa có GEMINI_API_KEY'}
                  </span>
                </div>

                {/* Top Featured Card: Auto ✨ · Tự động chọn thông minh */}
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    onUpdateSettings({ aiModel: 'auto' });
                  }}
                  className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    activeModel === 'auto'
                      ? 'border-amber-600/85 dark:border-amber-400/85 bg-amber-50/85 dark:bg-amber-950/35 shadow-[0_2px_8px_rgba(245,158,11,0.16)]'
                      : 'border-amber-300/85 dark:border-amber-800/70 bg-amber-50/35 dark:bg-amber-950/15 hover:border-amber-400 dark:hover:border-amber-600 hover:bg-amber-50/65 dark:hover:bg-amber-950/25'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#1C1917] dark:text-[#F4F1EA]">
                      <span className="w-6 h-6 rounded-lg border border-amber-300/90 dark:border-amber-700/70 bg-amber-100/90 dark:bg-amber-950/70 flex items-center justify-center shrink-0">
                        <Sparkles className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300" />
                      </span>
                      <span>{AUTO_MODEL_LABEL}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 shrink-0">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded border text-[10px] font-semibold leading-none whitespace-nowrap ${ROLE_TAG_STYLES['Khuyên dùng']}`}
                      >
                        Khuyên dùng
                      </span>
                      {activeModel === 'auto' && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-900 dark:text-amber-200">
                          <Check className="w-3.5 h-3.5" />
                          <span>Đang chọn</span>
                        </span>
                      )}
                    </span>
                  </div>
                  <p className="mt-1.5 pl-8 text-xs leading-relaxed text-[#44403C] dark:text-[#D6D1C8]">
                    {AUTO_MODEL_SHORT_DESC}
                  </p>
                  <p className="mt-1.5 pl-8 text-[11px] text-[#6B655E] dark:text-[#A39D94]">
                    <span className="font-mono">auto</span> · tự định tuyến không tốn thêm token
                  </p>
                </button>

                {/* Clean Divider: Chọn thủ công (3 model Gemini 4) */}
                <div className="flex items-center gap-2 px-0.5 pt-0.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#A8A29E] whitespace-nowrap">
                    {MANUAL_MODELS_DIVIDER_LABEL}
                  </span>
                  <span className="flex-1 h-px bg-[#E2DDD4] dark:bg-[#2F2C28]" />
                </div>

                {/* 3 Concrete Google Gemini Models (Helium -> Neon -> Carbon) */}
                <div className="grid grid-cols-1 gap-2.5">
                  {GEMINI_MODELS.filter((m) => m.id !== 'auto').map((m) => {
                    const concreteId = m.id as ConcreteGeminiModelId;
                    const visual = MODEL_VISUAL_META[concreteId];
                    const TierIcon = visual.icon;
                    const selected = activeModel === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          onUpdateSettings({ aiModel: m.id });
                        }}
                        className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                          selected
                            ? visual.selectedCardClass
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] hover:border-[#B8B2A8] dark:hover:border-[#4A4640] hover:bg-[#FFFFFF] dark:hover:bg-[#1C1B19]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
                          <span className="inline-flex items-center gap-2 min-w-0">
                            <span
                              className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${visual.iconBoxClass}`}
                            >
                              <TierIcon className="w-3.5 h-3.5" />
                            </span>
                            <span className="text-[13px] font-semibold text-[#1C1917] dark:text-[#F4F1EA] truncate">
                              {m.label}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1.5 shrink-0">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded border text-[10px] font-semibold leading-none whitespace-nowrap ${visual.badgeClass}`}
                            >
                              {m.roleBadge}
                            </span>
                            {selected && (
                              <Check
                                className={`w-3.5 h-3.5 shrink-0 ${visual.checkClass}`}
                                aria-label="Đang chọn"
                              />
                            )}
                          </span>
                        </div>
                        <p className="mt-1.5 pl-8 text-xs leading-snug text-[#44403C] dark:text-[#D6D1C8]">
                          {renderModelWhenToUse(m.id, m.shortTagline)}
                        </p>
                        <p className="mt-1.5 pl-8 text-[11px] font-mono text-[#6B655E] dark:text-[#A39D94] truncate">
                          {m.id}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Gemini API Key Input */}
                <div className="pt-4 border-t border-[#EFECE6] dark:border-[#262422] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="gemini-keys-input"
                      className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]"
                    >
                      Gemini API Key tùy chọn
                    </label>
                    <div className="flex items-center gap-3 text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                      <span>
                        {customGeminiKeyCount > 0
                          ? `Đã lưu ${customGeminiKeyCount} key`
                          : '0 key cá nhân'}
                      </span>
                      {settings.geminiApiKey && (
                        <button
                          type="button"
                          onClick={() => onUpdateSettings({ geminiApiKey: '' })}
                          className="hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] cursor-pointer"
                        >
                          Xóa hết
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="relative">
                    <input
                      id="gemini-keys-input"
                      type={showGeminiKey ? 'text' : 'password'}
                      spellCheck={false}
                      value={(settings.geminiApiKey || '').replace(/[\r\n]+/g, ', ')}
                      onChange={(e) => onUpdateSettings({ geminiApiKey: e.target.value })}
                      placeholder="AIzaSy... (Nhiều key cách nhau bởi dấu phẩy — hệ thống ưu tiên key máy chủ trước)"
                      autoComplete="off"
                      className="w-full pl-3 pr-10 py-2 text-xs font-mono rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        setShowGeminiKey((v) => !v);
                      }}
                      aria-label={showGeminiKey ? 'Ẩn Gemini API Key' : 'Hiện Gemini API Key'}
                      title={showGeminiKey ? 'Ẩn API Key' : 'Hiện API Key'}
                      className="absolute inset-y-0 right-1.5 my-auto h-7 w-7 inline-flex items-center justify-center rounded-md text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#EFECE6] dark:hover:bg-[#24221F] transition-colors cursor-pointer"
                    >
                      {showGeminiKey ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </section>

              {/* Google Nano Banana 3 — Xưởng Ảnh Học Tập & Sơ Đồ */}
              <section className="p-5 rounded-xl border border-amber-300/70 dark:border-amber-800/55 bg-gradient-to-br from-amber-50/60 via-[#FFFFFF] to-[#FAF9F6] dark:from-amber-950/20 dark:via-[#1C1B19] dark:to-[#181715] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-amber-500/15 dark:bg-amber-400/15 text-amber-700 dark:text-amber-300 inline-flex items-center justify-center shrink-0">
                      <Sparkles className="w-3.5 h-3.5" />
                    </span>
                    <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Google Nano Banana 3 — Studio Ảnh &amp; Sơ đồ Học tập
                    </h3>
                  </div>
                  <span className="px-2 py-0.5 rounded-md border border-amber-400/50 bg-amber-50/90 dark:bg-amber-950/45 text-[11px] font-mono font-medium text-amber-900 dark:text-amber-200 whitespace-nowrap">
                    gemini-nano-banana-3
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#44403C] dark:text-[#D6D1C8]">
                  Tích hợp sẵn trong <strong>Hỏi {displayCompanion}</strong> và <strong>Sổ tay / Bài học</strong>: hỗ trợ vẽ minh họa bài giảng siêu nét 1K–8K, tách nền trong suốt <strong>PNG RGBA</strong>, xuất sơ đồ <strong>Vector SVG</strong> sửa chữ trực tiếp, chỉnh sửa chính xác từng vùng và khóa bảng màu theo mã <span className="font-mono">#Hex</span>.
                </p>
              </section>
            </>
          )}

          {/* TAB 3: DỮ LIỆU & ĐỒNG BỘ */}
          {activeTab === 'data' && (
            <>
              {/* Full Profile Backup & Restore */}
              <section className="p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      ☁️ Sao lưu &amp; Khôi phục hồ sơ
                    </h3>
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C] mt-0.5 leading-relaxed">
                      Xuất trọn bộ dữ liệu học tập (bài học, C++ AC &amp; bài AI, bài nhập PDF/Slide, Cây Tri Thức, Sổ tay, Thẻ SM-2, Sổ lỗi sai, Kế hoạch thi, Deep Research, link Google) ra tệp <span className="font-mono">.scholaros.json</span> — tự động loại bỏ hoàn toàn API key &amp; mã PIN.
                    </p>
                  </div>
                  <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C] tabular-nums shrink-0 px-2.5 py-1 rounded-md bg-[#FAF9F6] dark:bg-[#141312] border border-[#EFECE6] dark:border-[#262422]">
                    {lastBackupAt
                      ? `Sao lưu gần nhất: ${new Date(lastBackupAt).toLocaleString('vi-VN')}`
                      : 'Chưa sao lưu lần nào'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={fullBackupBusy || restoreBusy}
                    onClick={() => void handleExportProfileBackup('quick')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Tải sao lưu nhanh</span>
                  </button>

                  <button
                    type="button"
                    disabled={fullBackupBusy || restoreBusy}
                    onClick={() => void handleExportProfileBackup('full')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#1C1917]/25 dark:border-[#F2EFE9]/25 bg-[#F6F4EF] dark:bg-[#24221F] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#ECE8DF] dark:hover:bg-[#2E2C27] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {fullBackupBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>Tải sao lưu đầy đủ (kèm media)</span>
                  </button>

                  <input
                    ref={importInputRef}
                    type="file"
                    accept=".scholaros.json,.json,application/json"
                    className="hidden"
                    onChange={handleSelectBackupFile}
                  />
                  <button
                    type="button"
                    disabled={restoreBusy}
                    onClick={() => importInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Khôi phục từ file</span>
                  </button>
                </div>

                {/* Confirmation Summary before Restoring */}
                {pendingRestore && pendingRestore.validation.summary && (
                  <div className="p-4 rounded-xl border border-indigo-300/80 dark:border-indigo-800/70 bg-indigo-50/60 dark:bg-indigo-950/25 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          Xác nhận khôi phục hồ sơ từ tệp sao lưu
                        </p>
                        <p className="text-[11px] text-[#57534E] dark:text-[#B8B2A7] mt-0.5 break-all">
                          Tệp: <span className="font-mono">{pendingRestore.fileName}</span>
                          {pendingRestore.validation.exportedAt
                            ? ` · Xuất lúc ${new Date(pendingRestore.validation.exportedAt).toLocaleString('vi-VN')}`
                            : ''}
                          {(pendingRestore.validation.omittedMediaCount ?? 0) > 0
                            ? ` · ⚠️ Bản sao lưu nhanh (đã lược ${pendingRestore.validation.omittedMediaCount} tệp media nặng)`
                            : ''}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300/80 dark:border-emerald-800/60 text-[10px] font-medium text-emerald-800 dark:text-emerald-300 shrink-0">
                        <ShieldCheck className="w-3 h-3" />
                        <span>Giữ nguyên Gemini API Key trên máy</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] tabular-nums">
                      {[
                        { label: 'Bài học đã xong', val: pendingRestore.validation.summary.completedLessonsCount },
                        { label: 'Bài nhập PDF/Slide', val: pendingRestore.validation.summary.importedLessonsCount },
                        { label: 'Bài C++ AC', val: pendingRestore.validation.summary.cppSolvedCount },
                        { label: 'Bài C++ AI tạo', val: pendingRestore.validation.summary.cppAiProblemsCount },
                        { label: 'Sổ tay Tri thức', val: pendingRestore.validation.summary.notesCount },
                        { label: 'Thẻ nhớ SM-2', val: pendingRestore.validation.summary.cardsCount },
                        { label: 'Sổ lỗi sai', val: pendingRestore.validation.summary.mistakesCount },
                        { label: 'Kế hoạch thi', val: pendingRestore.validation.summary.examsCount },
                        { label: 'Deep Research', val: pendingRestore.validation.summary.deepResearchCount },
                        { label: 'Link Google', val: pendingRestore.validation.summary.googleLinksCount },
                        { label: 'Phiên Focus', val: pendingRestore.validation.summary.sessionsCount },
                        { label: 'Điểm Cây Tri Thức', val: pendingRestore.validation.summary.treePoints },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="px-2.5 py-1.5 rounded-lg bg-[#FFFFFF]/90 dark:bg-[#1C1B19]/90 border border-[#E6E2DA] dark:border-[#2D2B28] flex items-center justify-between gap-1.5"
                        >
                          <span className="text-[#6B655E] dark:text-[#9B958C] truncate">{item.label}</span>
                          <strong className="font-mono text-[#1C1917] dark:text-[#F2EFE9] shrink-0">
                            {item.val}
                          </strong>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        disabled={restoreBusy}
                        onClick={() => setPendingRestore(null)}
                        className="px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs text-[#57534E] dark:text-[#B8B2A7] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                      >
                        Hủy
                      </button>
                      {recoveryRequired && (
                        <button
                          type="button"
                          onClick={() => window.location.reload()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-medium hover:bg-amber-700 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Tải lại trang để hoàn tất phục hồi</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={restoreBusy || recoveryRequired}
                        onClick={() => void handleConfirmRestoreBackup()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer"
                      >
                        {restoreBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        <span>Xác nhận khôi phục hồ sơ</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Reset Learning Progress to Real Zero */}
                <div className="pt-4 border-t border-[#EFECE6] dark:border-[#262422] flex flex-wrap items-center justify-between gap-2.5">
                  {!confirmCleanSlate ? (
                    <button
                      type="button"
                      onClick={() => setConfirmCleanSlate(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/20 text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-red-100/70 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                    >
                      <Eraser className="w-3.5 h-3.5" />
                      <span>Đặt lại về 0 (Xóa dữ liệu học tập cũ)</span>
                    </button>
                  ) : (
                    <div className="w-full flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-lg border border-red-300 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 text-xs">
                      <span className="text-[#B91C1C] dark:text-[#FCA5A5] leading-relaxed">
                        Đặt lại tiến độ bài học, phút học, chuỗi ngày, bài tập, thẻ nhớ, lỗi sai, ghi chú, chat, GPA và Cây Tri Thức về <strong>0</strong>? (Giữ nguyên giáo trình C++, API key, Cài đặt, PIN, link Google &amp; kho ảnh)
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onCleanSlateReset();
                            setConfirmCleanSlate(false);
                            setSyncMessage({
                              type: 'ok',
                              text: `${displayCompanion} đã đặt lại toàn bộ dữ liệu học tập về 0 để ${userLower} bắt đầu thật gọn gàng ✨`,
                            });
                          }}
                          className="px-3 py-1.5 rounded-md bg-[#B91C1C] hover:bg-[#991B1B] text-white font-medium cursor-pointer"
                        >
                          Xác nhận đặt lại về 0
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCleanSlate(false)}
                          className="px-2.5 py-1.5 rounded-md text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                        >
                          Hủy
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* Supabase Auto-Sync */}
              <section className="p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Đồng bộ đám mây (Supabase cá nhân)
                    </h3>
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C] mt-0.5">
                      Tùy chọn hoàn toàn. Nhập URL & Anon Key dự án Supabase riêng để đồng bộ giữa máy tính và điện thoại.
                    </p>
                  </div>
                  {settings.cloudSync.lastSyncedAt && (
                    <span className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                      Lần cuối: {new Date(settings.cloudSync.lastSyncedAt).toLocaleString('vi-VN')}
                    </span>
                  )}
                </div>

                <div className="space-y-2.5">
                  <input
                    type="url"
                    value={settings.cloudSync.supabaseUrl}
                    onChange={(e) =>
                      onUpdateSettings({
                        cloudSync: { ...settings.cloudSync, supabaseUrl: e.target.value },
                      })
                    }
                    placeholder="https://your-project.supabase.co"
                    className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="password"
                      value={settings.cloudSync.supabaseAnonKey}
                      onChange={(e) =>
                        onUpdateSettings({
                          cloudSync: { ...settings.cloudSync, supabaseAnonKey: e.target.value },
                        })
                      }
                      placeholder="Supabase Anon Key"
                      className="px-3 py-2 text-xs font-mono rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                    />
                    <input
                      type="text"
                      value={settings.cloudSync.syncKey}
                      onChange={(e) =>
                        onUpdateSettings({
                          cloudSync: { ...settings.cloudSync, syncKey: e.target.value },
                        })
                      }
                      placeholder="Mã đồng bộ riêng (VD: scholar-cua-anh-01)"
                      className="px-3 py-2 text-xs font-mono rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                    />
                  </div>

                  <label className="flex items-center gap-2 text-xs text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.cloudSync.autoSync)}
                      onChange={(e) =>
                        onUpdateSettings({
                          cloudSync: { ...settings.cloudSync, autoSync: e.target.checked },
                        })
                      }
                    />
                    <span>
                      Tự động đồng bộ (Auto-Sync) lên Supabase sau mỗi lần chỉnh sửa dữ liệu
                    </span>
                  </label>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={syncBusy !== null}
                      onClick={handlePushCloud}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap cursor-pointer"
                    >
                      {syncBusy === 'push' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CloudUpload className="w-3.5 h-3.5" />
                      )}
                      <span>Đẩy lên Cloud</span>
                    </button>
                    <button
                      type="button"
                      disabled={syncBusy !== null}
                      onClick={handlePullCloud}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {syncBusy === 'pull' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CloudDownload className="w-3.5 h-3.5" />
                      )}
                      <span>Tải từ Cloud</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSqlOpen((o) => !o)}
                      className="ml-auto inline-flex items-center gap-1 text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                    >
                      <span>{sqlOpen ? 'Ẩn SQL tạo bảng' : 'Xem SQL tạo bảng'}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          sqlOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>

                  {sqlOpen && (
                    <div className="mt-2 p-3 rounded-lg bg-[#FAF9F6] dark:bg-[#141312] border border-[#E6E2DA] dark:border-[#2D2B28]">
                      <div className="flex items-center justify-between text-xs text-[#6B655E] dark:text-[#9B958C] mb-1.5">
                        <span>Chạy một lần trên Supabase SQL Editor:</span>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(SUPABASE_SQL_SNIPPET);
                              setCopiedSql(true);
                              window.setTimeout(() => setCopiedSql(false), 1800);
                            } catch {
                              // ignore clipboard errors
                            }
                          }}
                          className="inline-flex items-center gap-1 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                        >
                          {copiedSql ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedSql ? 'Đã chép' : 'Chép SQL'}</span>
                        </button>
                      </div>
                      <pre className="text-[11px] font-mono text-[#292524] dark:text-[#D6D1C8] overflow-x-auto">
                        {SUPABASE_SQL_SNIPPET}
                      </pre>
                    </div>
                  )}
                </div>
              </section>

              {syncMessage && (
                <div
                  className={`p-3 rounded-lg text-xs border ${
                    syncMessage.type === 'ok'
                      ? 'border-[#BBF7D0] dark:border-[#14532D] bg-[#F0FDF4] dark:bg-[#12261A] text-[#15803D] dark:text-[#86EFAC]'
                      : 'border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2A1515] text-[#B91C1C] dark:text-[#FCA5A5]'
                  }`}
                >
                  {syncMessage.text}
                </div>
              )}
            </>
          )}

          {/* TAB 4: BẢO MẬT */}
          {activeTab === 'security' && (
            <>
              <section className="p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Khóa PIN / Mật khẩu riêng tư
                    </h3>
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C] mt-0.5">
                      Bảo vệ góc học cá nhân trên máy dùng chung (băm SHA-256 + salt cục bộ, không lưu mật khẩu thô).
                    </p>
                  </div>
                  {lockEnabled && onLockNow && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onLockNow();
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Khóa ngay</span>
                    </button>
                  )}
                </div>

                {lockEnabled && settings.privacyLock && (
                  <div className="p-3.5 rounded-lg border border-[#BBF7D0] dark:border-[#14532D] bg-[#F0FDF4] dark:bg-[#12261A] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#15803D] dark:text-[#86EFAC]">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>Đang bật bảo vệ bằng mã PIN/mật khẩu</span>
                    </span>
                    <label className="inline-flex items-center gap-2 text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.privacyLock.autoLockOnLoad}
                        onChange={(e) => {
                          const nextCfg = {
                            ...settings.privacyLock!,
                            autoLockOnLoad: e.target.checked,
                          };
                          savePrivacyLockConfig(nextCfg);
                          onUpdateSettings({ privacyLock: nextCfg });
                        }}
                      />
                      <span>Tự khóa khi mở lại trang</span>
                    </label>
                  </div>
                )}

                <form onSubmit={handleSetOrChangePin} className="space-y-3">
                  {lockEnabled && (
                    <input
                      type="password"
                      value={currentPinCheck}
                      onChange={(e) => setCurrentPinCheck(e.target.value)}
                      placeholder="Mã PIN / mật khẩu hiện tại (cần để đổi hoặc gỡ khóa)"
                      autoComplete="off"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                    />
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="password"
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder={
                        lockEnabled
                          ? 'Mã PIN mới (4–24 ký tự)'
                          : 'Đặt mã PIN / mật khẩu (4–24 ký tự)'
                      }
                      autoComplete="new-password"
                      className="px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                    />
                    <input
                      type="password"
                      value={pinConfirm}
                      onChange={(e) => setPinConfirm(e.target.value)}
                      placeholder="Nhập lại mã PIN mới"
                      autoComplete="new-password"
                      className="px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                    />
                  </div>

                  {!lockEnabled && (
                    <label className="inline-flex items-center gap-2 text-xs text-[#6B655E] dark:text-[#9B958C] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoLockCheck}
                        onChange={(e) => setAutoLockCheck(e.target.checked)}
                      />
                      <span>Tự khóa khi mở lại trang</span>
                    </label>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={pinBusy || !pinInput.trim()}
                      className="px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 disabled:opacity-40 transition-opacity cursor-pointer"
                    >
                      {lockEnabled ? 'Đổi mã PIN' : 'Bật khóa riêng tư'}
                    </button>
                    {lockEnabled && (
                      <button
                        type="button"
                        disabled={pinBusy || !currentPinCheck.trim()}
                        onClick={handleDisablePin}
                        className="px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs text-[#6B655E] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] disabled:opacity-40 transition-colors cursor-pointer"
                      >
                        Tắt khóa riêng tư
                      </button>
                    )}
                  </div>

                  {pinMsg && (
                    <p
                      className={`text-xs ${
                        pinMsg.type === 'ok'
                          ? 'text-[#15803D] dark:text-[#4ADE80]'
                          : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                      }`}
                    >
                      {pinMsg.text}
                    </p>
                  )}
                </form>
              </section>

              <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
                Toàn bộ dữ liệu học tập của {userLower} được lưu trực tiếp trong IndexedDB & LocalStorage trên máy. Khi xuất bản sao lưu JSON, hệ thống tự động lược bỏ toàn bộ API key, thông tin Supabase và cấu hình khóa PIN để đảm bảo an toàn.
              </div>
            </>
          )}
        </div>
      </div>

      <AIModelAdvisorModal
        open={advisorOpen}
        onClose={() => setAdvisorOpen(false)}
        activeModel={activeModel}
        aiStatus={aiStatus}
        userName={displayUser}
        companionName={displayCompanion}
        onSelectModel={(modelId) => {
          onUpdateSettings({ aiModel: modelId });
          const chosen = getAIModelDefinition(modelId);
          setAdvisorToast(`${displayCompanion} đã đổi sang ${chosen.label} (${chosen.shortTagline}) ✨`);
        }}
        onSelectNanoBanana={() => {
          setAdvisorToast(
            'Dùng nút "Vẽ ảnh (Nano Banana 3) 🎨" ở Hỏi Em hoặc Sổ tay để vẽ PNG, nền trong suốt & sơ đồ SVG nhé!'
          );
        }}
      />
      <ModelAdvisorToast message={advisorToast} onDismiss={() => setAdvisorToast(null)} />
    </div>
  );
};

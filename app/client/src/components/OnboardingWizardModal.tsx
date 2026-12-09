import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { DomainId } from '../types';

export interface OnboardingResultPayload {
  userName: string;
  companionName: string;
  dailyTargetMinutes: number;
  primaryDomain: DomainId;
  personalGoalTitle: string;
  mode: 'keep_seed' | 'clean_slate';
}

interface OnboardingWizardModalProps {
  open: boolean;
  initialUserName: string;
  initialCompanionName: string;
  initialDailyTargetMinutes: number;
  onClose: () => void;
  onComplete: (result: OnboardingResultPayload) => void;
}

interface StarterSubjectOption {
  id: string;
  label: string;
  subtitle: string;
  domain: DomainId;
}

const DAILY_PRESETS = [30, 60, 90] as const;

const STARTER_SUBJECTS: ReadonlyArray<StarterSubjectOption> = [
  {
    id: 'cpp',
    label: 'C++ & Thuật toán',
    subtitle: 'Tư duy cấu trúc dữ liệu & tối ưu mã nguồn',
    domain: 'it',
  },
  {
    id: 'calculus1',
    label: 'Giải tích 1',
    subtitle: 'Giới hạn, đạo hàm, tích phân & chuỗi',
    domain: 'exam',
  },
  {
    id: 'discrete',
    label: 'Toán rời rạc',
    subtitle: 'Logic, đồ thị, tổ hợp & chứng minh',
    domain: 'exam',
  },
  {
    id: 'web',
    label: 'Web hiện đại',
    subtitle: 'TypeScript, React & kiến trúc giao diện',
    domain: 'it',
  },
];

function normalizePreset(minutes: number): number {
  if (minutes <= 45) return 30;
  if (minutes >= 75) return 90;
  return 60;
}

export const OnboardingWizardModal: React.FC<OnboardingWizardModalProps> = ({
  open,
  initialUserName,
  initialCompanionName,
  initialDailyTargetMinutes,
  onClose,
  onComplete,
}) => {
  const [dailyMinutes, setDailyMinutes] = useState<number>(() =>
    normalizePreset(initialDailyTargetMinutes || 60)
  );
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('cpp');

  useEffect(() => {
    if (open) {
      setDailyMinutes(normalizePreset(initialDailyTargetMinutes || 60));
    }
  }, [open, initialDailyTargetMinutes]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const displayUser = (initialUserName || 'Anh').trim() || 'Anh';
  const displayCompanion = (initialCompanionName || 'Em').trim() || 'Em';
  const activeSubject =
    STARTER_SUBJECTS.find((s) => s.id === selectedSubjectId) || STARTER_SUBJECTS[0];

  const handleStart = () => {
    onComplete({
      userName: displayUser,
      companionName: displayCompanion,
      dailyTargetMinutes: dailyMinutes,
      primaryDomain: activeSubject.domain,
      personalGoalTitle: activeSubject.label,
      mode: 'keep_seed',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-quick-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] shadow-2xl overflow-hidden"
      >
        {/* Warm Single-Screen Header */}
        <div className="px-6 pt-5 pb-4 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <h2
              id="onboarding-quick-title"
              className="text-lg sm:text-xl font-editorial font-semibold leading-snug text-[#1C1917] dark:text-[#F2EFE9]"
            >
              Chào mừng {displayUser} đến góc học tập
            </h2>
            <p className="text-[13px] text-stone-600 dark:text-stone-300 leading-snug">
              Chọn nhanh 2 mục bên dưới để {displayCompanion.toLowerCase()} chuẩn bị bàn học trong 10 giây.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] transition-colors shrink-0 cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: 2 Fast Choices on 1 Screen */}
        <div className="p-6 space-y-5">
          {/* Choice 1: Daily Study Target */}
          <div className="space-y-2.5">
            <label className="block text-[13px] font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              1. Mục tiêu học mỗi ngày
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {DAILY_PRESETS.map((mins) => {
                const active = dailyMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDailyMinutes(mins)}
                    aria-pressed={active}
                    className={`py-2.5 px-3 rounded-xl border text-sm font-mono tabular-nums transition-colors cursor-pointer ${
                      active
                        ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312] font-semibold'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] hover:border-stone-400 dark:hover:border-stone-500'
                    }`}
                  >
                    {mins}p
                  </button>
                );
              })}
            </div>
          </div>

          {/* Choice 2: Starter Subject */}
          <div className="space-y-2.5">
            <label className="block text-[13px] font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              2. Môn muốn bắt đầu ngay
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {STARTER_SUBJECTS.map((subj) => {
                const active = selectedSubjectId === subj.id;
                return (
                  <button
                    key={subj.id}
                    type="button"
                    onClick={() => setSelectedSubjectId(subj.id)}
                    aria-pressed={active}
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] hover:border-stone-400 dark:hover:border-stone-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold leading-snug">{subj.label}</span>
                      {active && <Check className="w-4 h-4 shrink-0" />}
                    </div>
                    <p
                      className={`mt-1 text-xs leading-snug ${
                        active ? 'opacity-85' : 'text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      {subj.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer: Exactly 2 Clear Buttons */}
        <div className="px-6 py-4 border-t border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg text-sm font-medium text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Bỏ qua
          </button>

          <button
            type="button"
            onClick={handleStart}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Bắt đầu học ngay</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

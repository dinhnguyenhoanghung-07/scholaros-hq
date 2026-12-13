import React from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import { playSoftTap } from '../../utils/audio';

export interface LessonMicroStepperProps {
  stepsDone: [boolean, boolean, boolean, boolean];
  isToeic?: boolean;
  isCpp?: boolean;
  isHolistic?: boolean;
  onToggleStep: (index: 0 | 1 | 2 | 3) => void;
}

export const LessonMicroStepper: React.FC<LessonMicroStepperProps> = ({
  stepsDone,
  isToeic = false,
  isCpp = false,
  isHolistic = false,
  onToggleStep,
}) => {
  const labels = isHolistic ? [
    { idx: 0 as const, title: '1. Khai mở', duration: '4p' },
    { idx: 1 as const, title: '2. Mô hình cốt lõi', duration: '5p' },
    { idx: 2 as const, title: '3. Quiz tình huống', duration: '5p' },
    { idx: 3 as const, title: '4. Thử thách 7 ngày', duration: '2p' },
  ] : [
    { idx: 0 as const, title: '1. Khái niệm gọn', duration: '3p' },
    {
      idx: 1 as const,
      title: isCpp ? '2. Ví dụ & Trace' : isToeic ? '2. Nghe & Mẫu câu' : '2. Ví dụ mẫu',
      duration: '4p',
    },
    { idx: 2 as const, title: '3. Thực hành', duration: '5p' },
    { idx: 3 as const, title: '4. Mindmap & SM-2', duration: '2p' },
  ];

  const doneCount = stepsDone.filter(Boolean).length;

  return (
    <div
      aria-label="Thanh tiến độ vi mô trong bài học"
      className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-3 space-y-2"
    >
      <div className="flex items-center justify-between text-[11px] text-[#6B655E] dark:text-[#9B958C]">
        <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
          Nhịp học từng bước ({doneCount}/4 bước)
        </span>
        <span>Học 1 bước ~3–5 phút rồi nghỉ cũng lưu tiến độ</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {labels.map((item) => {
          const done = stepsDone[item.idx];
          return (
            <button
              key={item.idx}
              type="button"
              onClick={() => {
                playSoftTap();
                onToggleStep(item.idx);
              }}
              className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer text-left ${
                done
                  ? 'border-emerald-400/70 bg-emerald-50/75 dark:border-emerald-700/70 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-100'
                  : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#C7C2BA] hover:border-[#C9C3B7]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 min-w-0">
                {done ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-[#9B958C] shrink-0" />
                )}
                <span className="truncate">{item.title}</span>
              </span>
              <span className="text-[10px] font-mono opacity-75 shrink-0">~{item.duration}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

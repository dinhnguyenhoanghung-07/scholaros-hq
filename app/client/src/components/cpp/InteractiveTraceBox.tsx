import React, { useState } from 'react';
import { CheckCircle2, Play, RotateCcw, Terminal } from 'lucide-react';
import { TraceLessonSample } from '../../data/cppV3FoundationData';
import { playSoftTap, playSuccessChime } from '../../utils/audio';

export interface InteractiveTraceBoxProps {
  sample: TraceLessonSample;
  onPractice: () => void;
}

export const InteractiveTraceBox: React.FC<InteractiveTraceBoxProps> = ({ sample, onPractice }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [pickedOption, setPickedOption] = useState<number | null>(null);

  const curStep = sample.steps[Math.min(stepIdx, sample.steps.length - 1)];
  const hasQuestion =
    typeof curStep?.questionPrompt === 'string' &&
    Array.isArray(curStep.options) &&
    curStep.options.length > 0;
  const answeredCorrect =
    hasQuestion && pickedOption !== null && pickedOption === curStep.correctOptionIndex;

  return (
    <section
      aria-label="Khung Trace từng dòng C++"
      className="rounded-xl border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/40 dark:bg-indigo-950/20 p-3.5 sm:p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-950 dark:text-indigo-100">
          <Terminal className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
          <span>Trace từng dòng (Dry-Run): {sample.title}</span>
        </span>
        <span className="text-[11px] font-mono text-indigo-800 dark:text-indigo-300 tabular-nums">
          Bước {stepIdx + 1}/{sample.steps.length}
        </span>
      </div>

      {/* Code Lines with active line highlight */}
      <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#1C1917] text-[#FAF9F6] p-2.5 font-mono text-xs overflow-x-auto space-y-0.5">
        {sample.codeLines.map((line, i) => {
          const ln = i + 1;
          const active = curStep && curStep.lineNumber === ln;
          return (
            <div
              key={ln}
              className={`px-2 py-0.5 rounded flex items-center gap-2.5 ${
                active ? 'bg-amber-500/25 border-l-2 border-amber-400 text-amber-100' : 'opacity-80'
              }`}
            >
              <span className="w-4 text-right text-[10px] text-stone-400 select-none">{ln}</span>
              <span className="whitespace-pre">{line}</span>
            </div>
          );
        })}
      </div>

      {/* Prediction micro-check when present */}
      {hasQuestion && (
        <div className="p-2.5 rounded-lg border border-amber-300/80 dark:border-amber-700/60 bg-amber-50/75 dark:bg-amber-950/30 space-y-2 text-xs">
          <p className="font-semibold text-amber-950 dark:text-amber-100">
            Đoán trước khi máy chạy: {curStep.questionPrompt}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {curStep.options!.map((opt, idx) => {
              const selected = pickedOption === idx;
              const isRight = idx === curStep.correctOptionIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setPickedOption(idx);
                    if (isRight) playSuccessChime();
                    else playSoftTap();
                  }}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer transition-colors ${
                    selected
                      ? isRight
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200'
                      : 'border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {pickedOption !== null && (
            <p className="text-[11px] text-[#57534E] dark:text-[#C7C2BA] inline-flex items-center gap-1">
              {answeredCorrect && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
              <span>
                {answeredCorrect
                  ? 'Chính xác! Bạn đã đọc đúng CPU đang nghĩ gì.'
                  : 'Chưa khớp — xem bảng RAM bên dưới để thấy lý do nhé.'}
              </span>
            </p>
          )}
        </div>
      )}

      {/* RAM Variables State & Explanation */}
      {curStep && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {Object.entries(curStep.variables).map(([name, val]) => (
              <span
                key={name}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[11px] font-mono text-[#1C1917] dark:text-[#F2EFE9]"
              >
                <span className="text-indigo-700 dark:text-indigo-300 font-semibold">{name}</span>
                <span>=</span>
                <span>{val}</span>
              </span>
            ))}
          </div>
          <p className="text-xs text-[#292524] dark:text-[#E5E0D8] leading-relaxed">
            {curStep.explanation}
          </p>
        </div>
      )}

      <div className="flex items-center gap-2 pt-0.5">
        <button
          type="button"
          disabled={stepIdx >= sample.steps.length - 1}
          onClick={() => {
            playSoftTap();
            setPickedOption(null);
            setStepIdx((s) => Math.min(sample.steps.length - 1, s + 1));
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-40 cursor-pointer"
        >
          <Play className="w-3 h-3 fill-current" />
          <span>
            {stepIdx >= sample.steps.length - 1 ? 'Đã Trace hết đoạn code' : 'Chạy bước tiếp theo'}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            playSoftTap();
            setStepIdx(0);
            setPickedOption(null);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#57534E] dark:text-[#C7C2BA] hover:text-[#1C1917] cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Trace lại</span>
        </button>
        <button
          type="button"
          className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white cursor-pointer"
          onClick={onPractice}
        >
          Luyện bài liên quan ở C++ Arena →
        </button>
      </div>
    </section>
  );
};

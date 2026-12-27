import React, { useState } from 'react';
import { BarChart3, BookmarkPlus, Check } from 'lucide-react';
import type { DomainId, MistakeItem } from '../types';
import {
  ExamAttemptRecord,
  buildMistakeItemFromTopic,
  summarizeWeakTopics,
} from '../utils/examWeaknessStorage';
import { playSoftTap } from '../utils/audio';

interface ExamWeaknessStripProps {
  subjectCode: ExamAttemptRecord['subjectCode'];
  domain: DomainId;
  records: readonly ExamAttemptRecord[];
  onSaveMistake?: (item: MistakeItem) => void;
}

export const ExamWeaknessStrip: React.FC<ExamWeaknessStripProps> = ({
  subjectCode,
  domain,
  records,
  onSaveMistake,
}) => {
  const [savedTopics, setSavedTopics] = useState<string[]>([]);
  const subjectRecords = records.filter((r) => r.subjectCode === subjectCode);
  if (subjectRecords.length === 0) return null;

  const latest = subjectRecords[0];
  const best = subjectRecords.reduce((m, r) => (r.score > m.score ? r : m), subjectRecords[0]);
  const weakTopics = summarizeWeakTopics(subjectRecords, subjectCode, 3);

  const handleSaveWeak = (topic: string, detail: string) => {
    if (!onSaveMistake || savedTopics.includes(topic)) return;
    playSoftTap();
    onSaveMistake(
      buildMistakeItemFromTopic({
        domain,
        topic: `${subjectCode} · ${topic}`,
        question: `Dạng bài hay mất điểm trong ${subjectCode}: ${topic}`,
        correction: detail,
        explanation: `Đã lưu từ thống kê thi thử ${subjectCode} để ôn lặp lại SM-2.`,
      })
    );
    setSavedTopics((prev) => [...prev, topic]);
  };

  return (
    <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#171614] p-3.5 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
          <BarChart3 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>Lịch sử thi thử {subjectCode} ({subjectRecords.length} lượt)</span>
        </span>
        <div className="flex flex-wrap items-center gap-2 text-[11px] tabular-nums text-[#57534E] dark:text-[#C7C2BA]">
          <span>
            Gần nhất:{' '}
            <strong className="text-[#1C1917] dark:text-[#F2EFE9]">
              {latest.score.toFixed(1).replace('.', ',')}/{latest.maxScore}đ
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Cao nhất:{' '}
            <strong className="text-emerald-700 dark:text-emerald-400">
              {best.score.toFixed(1).replace('.', ',')}/{best.maxScore}đ
            </strong>
          </span>
        </div>
      </div>

      {weakTopics.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#EFECE6] dark:border-[#262422]">
          <span className="text-[11px] font-medium text-rose-700 dark:text-rose-300 shrink-0">
            Hay mất điểm:
          </span>
          {weakTopics.map((w) => {
            const isSaved = savedTopics.includes(w.topic);
            return (
              <div
                key={w.topic}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-rose-200/80 dark:border-rose-800/50 bg-rose-50/70 dark:bg-rose-950/30 text-[11px] text-rose-900 dark:text-rose-200"
              >
                <span className="font-medium truncate max-w-[190px]">{w.topic}</span>
                <span className="font-mono text-[10.5px] opacity-80">×{w.missCount}</span>
                {onSaveMistake && (
                  <button
                    type="button"
                    disabled={isSaved}
                    onClick={() => handleSaveWeak(w.topic, w.latestDetail)}
                    className={`inline-flex items-center gap-0.5 underline underline-offset-2 font-semibold ${
                      isSaved ? 'text-emerald-700 dark:text-emerald-300 no-underline cursor-default' : 'cursor-pointer'
                    }`}
                  >
                    {isSaved ? <Check className="w-3 h-3" /> : <BookmarkPlus className="w-3 h-3" />}
                    <span>{isSaved ? 'SM-2' : 'Lưu'}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

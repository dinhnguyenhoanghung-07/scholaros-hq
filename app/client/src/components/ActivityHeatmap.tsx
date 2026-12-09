import React, { useMemo, useState } from 'react';
import { StudySession } from '../types';
import { addDaysToDateStr, getTodayDateStr } from '../utils/sm2';
import { formatShortDateVi } from '../utils/helpers';

interface ActivityHeatmapProps {
  sessions: StudySession[];
  weeks?: number;
  title?: string;
}

export const ActivityHeatmap: React.FC<ActivityHeatmapProps> = ({
  sessions,
  weeks = 16,
  title = 'Biểu đồ nhiệt tích lũy',
}) => {
  const [hovered, setHovered] = useState<{ date: string; minutes: number } | null>(null);

  const { grid, totalMinutes, activeDays } = useMemo(() => {
    const map = new Map<string, number>();
    sessions.forEach((s) => {
      map.set(s.date, (map.get(s.date) || 0) + s.minutes);
    });

    const today = getTodayDateStr();
    const totalDays = weeks * 7;
    const cols: Array<Array<{ date: string; minutes: number; level: 0 | 1 | 2 | 3 | 4 }>> = [];
    let total = 0;
    let active = 0;

    for (let w = 0; w < weeks; w++) {
      const col: Array<{ date: string; minutes: number; level: 0 | 1 | 2 | 3 | 4 }> = [];
      for (let d = 0; d < 7; d++) {
        const offset = -(totalDays - 1) + w * 7 + d;
        const dateStr = addDaysToDateStr(today, offset);
        const mins = map.get(dateStr) || 0;
        total += mins;
        if (mins > 0) active += 1;
        const level: 0 | 1 | 2 | 3 | 4 =
          mins === 0 ? 0 : mins < 25 ? 1 : mins < 50 ? 2 : mins < 75 ? 3 : 4;
        col.push({ date: dateStr, minutes: mins, level });
      }
      cols.push(col);
    }

    return { grid: cols, totalMinutes: total, activeDays: active };
  }, [sessions, weeks]);

  const cellClasses: Record<0 | 1 | 2 | 3 | 4, string> = {
    0: 'bg-[#EFECE6] dark:bg-[#23211E]',
    1: 'bg-[#D6D1C7] dark:bg-[#3A3732]',
    2: 'bg-[#9B958C] dark:bg-[#6B655E]',
    3: 'bg-[#57534E] dark:bg-[#B8B2A7]',
    4: 'bg-[#1C1917] dark:bg-[#F2EFE9]',
  };

  return (
    <div className="p-6 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            {title}
          </h2>
          <p className="text-xs text-[#6B655E] dark:text-[#9B958C] mt-0.5 tabular-nums">
            {weeks} tuần gần nhất · {activeDays} ngày giữ nhịp · Tổng {(totalMinutes / 60).toFixed(1)} giờ học ✨
          </p>
        </div>

        <div className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums min-h-[18px]">
          {hovered ? (
            <span>
              Ngày <strong className="text-[#1C1917] dark:text-[#F2EFE9]">{formatShortDateVi(hovered.date)}</strong>:{' '}
              {hovered.minutes > 0 ? `${hovered.minutes} phút` : 'Nghỉ ngơi'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <span>Ít</span>
              {([0, 1, 2, 3, 4] as const).map((lvl) => (
                <span key={lvl} className={`inline-block w-2.5 h-2.5 rounded-[2px] ${cellClasses[lvl]}`} />
              ))}
              <span>Nhiều</span>
            </span>
          )}
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="inline-flex gap-2 sm:gap-1.5">
          {grid.map((col, wIdx) => (
            <div key={wIdx} className="flex flex-col gap-2 sm:gap-1.5">
              {col.map((cell) => (
                <button
                  key={cell.date}
                  type="button"
                  onClick={() => setHovered({ date: cell.date, minutes: cell.minutes })}
                  onMouseEnter={() => setHovered({ date: cell.date, minutes: cell.minutes })}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered({ date: cell.date, minutes: cell.minutes })}
                  className={`w-4 h-4 sm:w-3.5 sm:h-3.5 rounded-[3px] transition-transform hover:scale-110 cursor-pointer ${cellClasses[cell.level]}`}
                  title={`${cell.date}: ${cell.minutes} phút`}
                  aria-label={`Ngày ${cell.date}: ${cell.minutes} phút học`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

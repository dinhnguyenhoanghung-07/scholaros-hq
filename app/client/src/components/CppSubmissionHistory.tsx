import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Code2,
  GitCompare,
  History,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { CodeVerdict } from '../types';
import { CppCodeHighlightPreview } from './CppCodeEditor';

export const MAX_SUBMISSIONS_PER_PROBLEM = 10;

export interface CppSubmissionRecord {
  id: string;
  submittedAt: string; // ISO string
  verdict: CodeVerdict;
  passed: number;
  total: number;
  timeMs: number;
  code: string;
  fromContest?: boolean;
}

export interface DiffLineRow {
  type: 'same' | 'added' | 'removed';
  oldLine?: number;
  newLine?: number;
  text: string;
}

/**
 * Lightweight LCS line-by-line diff suitable for C++ competitive programming files.
 */
export function computeLineDiff(oldCode: string, newCode: string): DiffLineRow[] {
  const a = oldCode.replace(/\r\n/g, '\n').split('\n');
  const b = newCode.replace(/\r\n/g, '\n').split('\n');
  const m = a.length;
  const n = b.length;

  // Guard for very large pasted files so UI stays instant
  if (m * n > 250000) {
    const fallback: DiffLineRow[] = [];
    const maxLen = Math.max(m, n);
    for (let i = 0; i < maxLen; i++) {
      if (i < m && i < n && a[i] === b[i]) {
        fallback.push({ type: 'same', oldLine: i + 1, newLine: i + 1, text: a[i] });
      } else {
        if (i < m) fallback.push({ type: 'removed', oldLine: i + 1, text: a[i] });
        if (i < n) fallback.push({ type: 'added', newLine: i + 1, text: b[i] });
      }
    }
    return fallback;
  }

  const dp: Uint16Array[] = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const rows: DiffLineRow[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      rows.push({ type: 'same', oldLine: i + 1, newLine: j + 1, text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      rows.push({ type: 'removed', oldLine: i + 1, text: a[i] });
      i++;
    } else {
      rows.push({ type: 'added', newLine: j + 1, text: b[j] });
      j++;
    }
  }
  while (i < m) {
    rows.push({ type: 'removed', oldLine: i + 1, text: a[i] });
    i++;
  }
  while (j < n) {
    rows.push({ type: 'added', newLine: j + 1, text: b[j] });
    j++;
  }
  return rows;
}

function formatSubmissionTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  const mo = String(dt.getMonth() + 1).padStart(2, '0');
  return `${hh}:${mm} · ${dd}/${mo}`;
}

function submissionVerdictMeta(verdict: CodeVerdict): {
  label: string;
  textCls: string;
  borderCls: string;
} {
  switch (verdict) {
    case 'AC':
      return {
        label: 'AC',
        textCls: 'text-emerald-700 dark:text-emerald-300',
        borderCls: 'border-emerald-200/85 dark:border-emerald-900/55',
      };
    case 'WA':
      return {
        label: 'WA',
        textCls: 'text-rose-700 dark:text-rose-300',
        borderCls: 'border-rose-200/85 dark:border-rose-900/55',
      };
    case 'CE':
      return {
        label: 'CE',
        textCls: 'text-amber-800 dark:text-amber-300',
        borderCls: 'border-amber-200/85 dark:border-amber-900/55',
      };
    case 'TLE':
      return {
        label: 'TLE',
        textCls: 'text-amber-800 dark:text-amber-300',
        borderCls: 'border-amber-200/85 dark:border-amber-900/55',
      };
    case 'RE':
      return {
        label: 'RE',
        textCls: 'text-rose-700 dark:text-rose-300',
        borderCls: 'border-rose-200/85 dark:border-rose-900/55',
      };
  }
}

export interface CppSubmissionHistoryProps {
  submissions: CppSubmissionRecord[];
  currentCode: string;
  onLoadCode: (code: string) => void;
}

export const CppSubmissionHistory: React.FC<CppSubmissionHistoryProps> = ({
  submissions,
  currentCode,
  onLoadCode,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inspectMode, setInspectMode] = useState<'diff' | 'code'>('diff');
  const [diffTarget, setDiffTarget] = useState<'current' | 'latestAc'>('current');
  const [onlyChangedContext, setOnlyChangedContext] = useState<boolean>(false);

  const latestAcSubmission = useMemo(
    () => submissions.find((s) => s.verdict === 'AC') || null,
    [submissions]
  );

  const activeSub = useMemo(() => {
    if (submissions.length === 0) return null;
    if (selectedId) {
      return submissions.find((s) => s.id === selectedId) || submissions[0];
    }
    return null;
  }, [submissions, selectedId]);

  const targetCode =
    diffTarget === 'latestAc' && latestAcSubmission && activeSub?.id !== latestAcSubmission.id
      ? latestAcSubmission.code
      : currentCode;

  const targetLabel =
    diffTarget === 'latestAc' && latestAcSubmission && activeSub?.id !== latestAcSubmission.id
      ? `Bản AC gần nhất (${formatSubmissionTime(latestAcSubmission.submittedAt)})`
      : 'Code đang mở trên trình soạn thảo';

  const diffRows = useMemo(() => {
    if (!activeSub || inspectMode !== 'diff') return [];
    return computeLineDiff(activeSub.code, targetCode);
  }, [activeSub, targetCode, inspectMode]);

  const diffStats = useMemo(() => {
    let added = 0;
    let removed = 0;
    for (const r of diffRows) {
      if (r.type === 'added') added++;
      else if (r.type === 'removed') removed++;
    }
    return { added, removed };
  }, [diffRows]);

  const displayedDiffRows = useMemo(() => {
    if (!onlyChangedContext) return diffRows;
    const keep = new Set<number>();
    diffRows.forEach((row, idx) => {
      if (row.type !== 'same') {
        for (let k = Math.max(0, idx - 2); k <= Math.min(diffRows.length - 1, idx + 2); k++) {
          keep.add(k);
        }
      }
    });
    return diffRows.filter((_, idx) => keep.has(idx));
  }, [diffRows, onlyChangedContext]);

  if (submissions.length === 0) {
    return (
      <div className="min-h-[320px] flex flex-col items-center justify-center px-6 py-10 text-center bg-[#FAF9F6] dark:bg-[#141312] space-y-2">
        <History className="w-6 h-6 text-[#8A837A]" />
        <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
          Chưa có lần nộp bài nào cho bài tập này
        </p>
        <p className="text-xs text-[#6B655E] dark:text-[#9B958C] max-w-md leading-relaxed">
          Mỗi lần bấm <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">Chạy &amp; Chấm Test Case (g++)</span> hoặc nhấn{' '}
          <kbd className="px-1.5 py-0.5 rounded border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] font-mono text-[#1C1917] dark:text-[#F2EFE9]">
            Ctrl+Enter
          </kbd>
          , hệ thống sẽ tự lưu tối đa {MAX_SUBMISSIONS_PER_PROBLEM} bản nộp gần nhất để bạn nạp lại hoặc so sánh Diff từng dòng.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-[#FAF9F6] dark:bg-[#141312] min-h-[320px] divide-y divide-[#E6E2DA] dark:divide-[#282623]">
      {/* Compact Scannable Submissions Table */}
      <div className="max-h-[220px] overflow-y-auto divide-y divide-[#EFECE6] dark:divide-[#24221F]">
        {submissions.map((sub, idx) => {
          const meta = submissionVerdictMeta(sub.verdict);
          const isSelected = activeSub?.id === sub.id;
          return (
            <div
              key={sub.id}
              className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs transition-colors ${
                isSelected
                  ? 'bg-[#EFECE4]/80 dark:bg-[#23211E]'
                  : 'hover:bg-[#F5F2EC]/70 dark:hover:bg-[#1C1B19]'
              }`}
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0 tabular-nums">
                <span className="font-mono text-[#8A837A] w-5">#{submissions.length - idx}</span>
                <span className={`inline-flex items-center gap-1 font-mono font-semibold ${meta.textCls}`}>
                  {sub.verdict === 'AC' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{meta.label}</span>
                </span>
                <span aria-hidden="true" className="text-[#B5AFA6]">·</span>
                <span className="font-mono font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  {sub.passed}/{sub.total} test
                </span>
                <span aria-hidden="true" className="text-[#B5AFA6]">·</span>
                <span className="font-mono text-[#6B655E] dark:text-[#9B958C]">{sub.timeMs} ms</span>
                <span aria-hidden="true" className="text-[#B5AFA6]">·</span>
                <span className="inline-flex items-center gap-1 text-[#6B655E] dark:text-[#9B958C]">
                  <Clock className="w-3 h-3 shrink-0" />
                  <span>{formatSubmissionTime(sub.submittedAt)}</span>
                </span>
                {sub.fromContest && (
                  <>
                    <span aria-hidden="true" className="text-[#B5AFA6]">·</span>
                    <span className="font-medium text-amber-800 dark:text-amber-300">Contest</span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (isSelected && inspectMode === 'diff') {
                      setSelectedId(null);
                    } else {
                      setSelectedId(sub.id);
                      setInspectMode('diff');
                      if (sub.verdict !== 'AC' && latestAcSubmission) {
                        setDiffTarget('current');
                      }
                    }
                  }}
                  className={`min-h-[28px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isSelected && inspectMode === 'diff'
                      ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]'
                      : 'border-[#DCD7CD] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#191816] text-[#44403C] dark:text-[#D6D0C6] hover:bg-[#F5F2EC] dark:hover:bg-[#252320]'
                  }`}
                >
                  <GitCompare className="w-3 h-3" />
                  <span>So sánh Diff</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (isSelected && inspectMode === 'code') {
                      setSelectedId(null);
                    } else {
                      setSelectedId(sub.id);
                      setInspectMode('code');
                    }
                  }}
                  className={`min-h-[28px] inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isSelected && inspectMode === 'code'
                      ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]'
                      : 'border-[#DCD7CD] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#191816] text-[#44403C] dark:text-[#D6D0C6] hover:bg-[#F5F2EC] dark:hover:bg-[#252320]'
                  }`}
                >
                  <Code2 className="w-3 h-3" />
                  <span>Xem</span>
                </button>

                <button
                  type="button"
                  onClick={() => onLoadCode(sub.code)}
                  className="min-h-[28px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-indigo-300/85 dark:border-indigo-800/70 bg-indigo-50/75 dark:bg-indigo-950/35 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100/85 dark:hover:bg-indigo-950/60 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Nạp lại code này</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Inline Line-by-Line Diff or Code Preview Drawer */}
      {activeSub && (
        <div className="p-3.5 space-y-2.5 bg-[#FFFFFF] dark:bg-[#181715]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                {inspectMode === 'diff'
                  ? `So sánh bản ${activeSub.verdict} (${formatSubmissionTime(activeSub.submittedAt)}) → ${targetLabel}`
                  : `Mã nguồn bản ${activeSub.verdict} (${formatSubmissionTime(activeSub.submittedAt)})`}
              </span>
              {inspectMode === 'diff' && (
                <span className="font-mono text-[11px] tabular-nums text-[#6B655E] dark:text-[#9B958C]">
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                    +{diffStats.added}
                  </span>{' '}
                  /{' '}
                  <span className="text-rose-700 dark:text-rose-400 font-semibold">
                    -{diffStats.removed}
                  </span>{' '}
                  dòng
                </span>
              )}
            </div>

            {inspectMode === 'diff' && (
              <div className="flex flex-wrap items-center gap-1.5">
                {latestAcSubmission && activeSub.id !== latestAcSubmission.id && (
                  <div className="inline-flex items-center p-0.5 rounded-md bg-[#F5F2EC] dark:bg-[#23211E] border border-[#E6E2DA] dark:border-[#2F2C28] text-[11px]">
                    <button
                      type="button"
                      onClick={() => setDiffTarget('current')}
                      className={`px-2 py-0.5 rounded font-medium cursor-pointer whitespace-nowrap ${
                        diffTarget === 'current'
                          ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]'
                          : 'text-[#6B655E] dark:text-[#9B958C]'
                      }`}
                    >
                      Với bản hiện tại
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiffTarget('latestAc')}
                      className={`px-2 py-0.5 rounded font-medium cursor-pointer whitespace-nowrap ${
                        diffTarget === 'latestAc'
                          ? 'bg-[#FFFFFF] dark:bg-[#141312] text-emerald-700 dark:text-emerald-300'
                          : 'text-[#6B655E] dark:text-[#9B958C]'
                      }`}
                    >
                      Với bản AC gần nhất
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setOnlyChangedContext((v) => !v)}
                  className="min-h-[26px] px-2 py-0.5 rounded-md border border-[#DCD7CD] dark:border-[#34322E] text-[11px] font-medium text-[#57534E] dark:text-[#A8A29E] hover:bg-[#F5F2EC] dark:hover:bg-[#24221F] cursor-pointer whitespace-nowrap"
                >
                  {onlyChangedContext ? 'Hiện toàn bộ dòng' : 'Chỉ hiện vùng thay đổi'}
                </button>
              </div>
            )}
          </div>

          {inspectMode === 'code' ? (
            <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-3 max-h-[240px] overflow-auto">
              <CppCodeHighlightPreview code={activeSub.code} />
            </div>
          ) : diffStats.added === 0 && diffStats.removed === 0 ? (
            <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] px-3.5 py-4 text-xs text-[#6B655E] dark:text-[#9B958C] text-center">
              Hai phiên bản mã nguồn hoàn toàn giống hệt nhau (0 dòng khác biệt).
            </div>
          ) : (
            <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] max-h-[250px] overflow-auto font-mono text-[12px] leading-5">
              {displayedDiffRows.map((row, idx) => {
                const rowBg =
                  row.type === 'added'
                    ? 'bg-emerald-50/95 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200'
                    : row.type === 'removed'
                      ? 'bg-rose-50/95 dark:bg-rose-950/40 text-rose-950 dark:text-rose-200'
                      : 'text-[#44403C] dark:text-[#C8C2B8]';
                const marker = row.type === 'added' ? '+' : row.type === 'removed' ? '-' : ' ';
                const markerCls =
                  row.type === 'added'
                    ? 'text-emerald-700 dark:text-emerald-400 font-bold'
                    : row.type === 'removed'
                      ? 'text-rose-700 dark:text-rose-400 font-bold'
                      : 'text-[#A8A29E] dark:text-[#57534E]';
                return (
                  <div key={idx} className={`flex items-start px-2 py-0.5 whitespace-pre ${rowBg}`}>
                    <span className="w-7 text-right pr-1.5 select-none text-[11px] text-[#9B958C] dark:text-[#6B655E] tabular-nums shrink-0">
                      {row.oldLine ?? ''}
                    </span>
                    <span className="w-7 text-right pr-2 select-none text-[11px] text-[#9B958C] dark:text-[#6B655E] tabular-nums shrink-0">
                      {row.newLine ?? ''}
                    </span>
                    <span className={`w-4 select-none shrink-0 ${markerCls}`}>{marker}</span>
                    <span className="min-w-0">{row.text || ' '}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

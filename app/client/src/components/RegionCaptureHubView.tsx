import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Download,
  ExternalLink,
  MessageCircleHeart,
  Scissors,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { SavedRegionCaptureRecord } from '../types';
import {
  clearAllRegionCaptures,
  deleteRegionCaptureRecord,
  loadSavedRegionCaptures,
  subscribeRegionCaptureHistory,
} from '../utils/regionCaptureHistoryStorage';
import { playSoftTap } from '../utils/audio';

interface RegionCaptureHubViewProps {
  lastStudyTabLabel: string;
  companionName: string;
  onLaunchCapture: (destination: 'tutor' | 'math3d') => void;
  onSendSavedToTutor: (record: SavedRegionCaptureRecord) => void;
  onSendSavedToMath3D: (record: SavedRegionCaptureRecord) => void;
}

export const RegionCaptureHubView: React.FC<RegionCaptureHubViewProps> = ({
  lastStudyTabLabel,
  companionName,
  onLaunchCapture,
  onSendSavedToTutor,
  onSendSavedToMath3D,
}) => {
  const [records, setRecords] = useState<SavedRegionCaptureRecord[]>([]);
  const [filter, setFilter] = useState<'all' | 'tutor' | 'math3d'>('all');

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void loadSavedRegionCaptures().then((rows) => {
        if (active) setRecords(rows);
      });
    };
    refresh();
    const unsub = subscribeRegionCaptureHistory(refresh);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const filtered = useMemo(() => {
    if (filter === 'all') return records;
    return records.filter((r) => r.destination === filter);
  }, [records, filter]);

  const handleDownloadPng = (rec: SavedRegionCaptureRecord) => {
    playSoftTap();
    const a = document.createElement('a');
    a.href = rec.imageDataUrl;
    a.download = `scholaros-khoanh-vung-${rec.id.slice(0, 16)}.png`;
    a.click();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-28 space-y-6">
      {/* Header / Overview */}
      <section className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 sm:p-6 shadow-[0_2px_10px_rgba(28,25,23,0.03)] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 text-[11px] font-semibold text-amber-900 dark:text-amber-200">
              <Scissors className="w-3.5 h-3.5" />
              <span>Không gian Khoanh vùng · Tách gọn để giao diện web luôn thoáng</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              Khoanh vùng Hỏi {companionName} &amp; Khoanh vùng 3D
            </h2>
            <p className="text-xs sm:text-sm text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
              Phân biệt rõ ràng 3 công cụ: <strong>Khoanh vùng Hỏi {companionName}</strong> (cắt đoạn
              lý thuyết/bài tập chưa hiểu để hỏi), <strong>Khoanh vùng 3D</strong> (Gemini 4 Vision đọc
              trực tiếp ảnh đề Toán dài và dựng mô hình 3D xoay 360°), còn{' '}
              <strong>Không gian 3D (Gemini 4 &amp; Genie 4)</strong> ở thanh bên là xưởng tạo mới
              3D &amp; thế giới 3D trực tiếp.
            </p>
          </div>
          <div className="text-[11px] px-3 py-2 rounded-xl bg-[#FAF9F6] dark:bg-[#141312] border border-[#E6E2DA] dark:border-[#2D2B28] text-[#57534E] dark:text-[#C7C2BA] space-y-1">
            <p>
              Trang đang học gần nhất:{' '}
              <strong className="text-[#1C1917] dark:text-[#F2EFE9]">{lastStudyTabLabel}</strong>
            </p>
            <p>
              Phím tắt toàn web: <kbd className="font-mono px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10">Alt+S</kbd>{' '}
              Hỏi Em · <kbd className="font-mono px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10">Alt+3</kbd>{' '}
              Khoanh 3D
            </p>
          </div>
        </div>

        {/* 2 Primary Launch Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="rounded-2xl border border-amber-300/80 dark:border-amber-800/60 bg-amber-50/55 dark:bg-amber-950/20 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-950 dark:text-amber-100">
                  <MessageCircleHeart className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>💬 Khoanh vùng Hỏi {companionName}</span>
                </span>
                <kbd className="font-mono text-[10px] px-2 py-0.5 rounded bg-amber-200/70 dark:bg-amber-900/60 text-amber-950 dark:text-amber-100">
                  Alt + S
                </kbd>
              </div>
              <p className="text-xs text-amber-900/85 dark:text-amber-200/85 leading-relaxed">
                Quay lại <strong>{lastStudyTabLabel}</strong> để kéo khung hoặc khoanh tròn chỗ anh chưa
                hiểu. Ảnh vùng khoanh + công thức KaTeX sẽ tự gắn vào ô nhập của {companionName} và{' '}
                <strong>chờ anh gõ câu hỏi rồi mới gửi</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                onLaunchCapture('tutor');
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>Bắt đầu Khoanh vùng Hỏi {companionName} trên {lastStudyTabLabel}</span>
            </button>
          </div>

          <div className="rounded-2xl border border-indigo-300/80 dark:border-indigo-800/60 bg-indigo-50/55 dark:bg-indigo-950/20 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-950 dark:text-indigo-100">
                  <Box className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>🧊 Khoanh vùng 3D (Đọc đề dựng hình)</span>
                </span>
                <kbd className="font-mono text-[10px] px-2 py-0.5 rounded bg-indigo-200/70 dark:bg-indigo-900/60 text-indigo-950 dark:text-indigo-100">
                  Alt + 3
                </kbd>
              </div>
              <p className="text-xs text-indigo-900/85 dark:text-indigo-200/85 leading-relaxed">
                Dành riêng cho đề Toán dài (hình chóp, lăng trụ, Oxyz, mặt cầu, thiết diện): khoanh
                trọn đề bài trên màn hình để <strong>Gemini 4 Vision</strong> tự đọc ảnh đề và dựng
                ngay mô hình 3D xoay 360° cho anh dễ hình dung.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                onLaunchCapture('math3d');
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 text-xs font-semibold active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Box className="w-3.5 h-3.5" />
              <span>Bắt đầu Khoanh vùng 3D trên {lastStudyTabLabel}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Recent Captures Library */}
      <section className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              Kho vùng đã khoanh gần đây ({records.length})
            </h3>
            <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
              Tự động lưu bền trong IndexedDB để anh gửi lại sang Hỏi {companionName} hoặc Khoanh
              vùng 3D bất kỳ lúc nào.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] p-0.5 bg-[#FAF9F6] dark:bg-[#141312] text-xs">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'tutor', label: 'Hỏi Em' },
                  { id: 'math3d', label: 'Khoanh vùng 3D' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer ${
                    filter === tab.id
                      ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]'
                      : 'text-[#6B655E] dark:text-[#9B958C]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {records.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  void clearAllRegionCaptures();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-300/80 dark:border-rose-800/70 text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa tất cả</span>
              </button>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6]/70 dark:bg-[#141312]/60 p-8 text-center space-y-2">
            <Sparkles className="w-6 h-6 mx-auto text-amber-500 opacity-85" />
            <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              Chưa có vùng khoanh nào trong mục này
            </p>
            <p className="text-xs text-[#6B655E] dark:text-[#9B958C] max-w-md mx-auto">
              Anh bấm nút <strong>Khoanh vùng Hỏi {companionName}</strong> hoặc{' '}
              <strong>Khoanh vùng 3D</strong> phía trên (hoặc nhấn phím tắt{' '}
              <kbd className="font-mono">Alt+S</kbd> / <kbd className="font-mono">Alt+3</kbd> ở bất kỳ
              trang học nào), vùng khoanh sẽ tự lưu vào đây.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((rec) => (
              <article
                key={rec.id}
                className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-video bg-[#FFFFFF] dark:bg-[#1C1B19] border-b border-[#E6E2DA] dark:border-[#2D2B28] flex items-center justify-center overflow-hidden p-1.5">
                    <img
                      src={rec.imageDataUrl}
                      alt={rec.sourceLabel}
                      className="max-h-full max-w-full object-contain rounded"
                    />
                  </div>
                  <div className="p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold ${
                          rec.destination === 'math3d'
                            ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200'
                            : 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                        }`}
                      >
                        {rec.destination === 'math3d' ? '🧊 Khoanh vùng 3D' : `💬 Hỏi ${companionName}`}
                      </span>
                      <span className="text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                        {new Date(rec.capturedAt).toLocaleString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                          day: '2-digit',
                          month: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                      {rec.sourceLabel}
                    </p>
                    {rec.extractedText && (
                      <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] line-clamp-2">
                        {rec.extractedText}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-3 pb-3 pt-1 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      onSendSavedToTutor(rec);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-[11px] font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Hỏi {companionName}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      onSendSavedToMath3D(rec);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Box className="w-3 h-3" />
                    <span>Khoanh vùng 3D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadPng(rec)}
                    className="p-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-[#57534E] dark:text-[#C7C2BA] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                    title="Tải ảnh PNG"
                    aria-label="Tải ảnh PNG"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      void deleteRegionCaptureRecord(rec.id);
                    }}
                    className="p-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                    title="Xóa vùng khoanh này"
                    aria-label="Xóa vùng khoanh"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

import React, { useState } from 'react';
import { AlertTriangle, Download, RefreshCw, ShieldCheck, Upload } from 'lucide-react';

export interface StorageRecoveryViewProps {
  title?: string;
  errorMessage?: string | null;
  onRetry?: () => void;
}

export const StorageRecoveryView: React.FC<StorageRecoveryViewProps> = ({
  title = 'Phát hiện sự cố dữ liệu hoặc hiển thị',
  errorMessage,
  onRetry,
}) => {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleDownloadRescueDump = () => {
    try {
      const dump: Record<string, string | null> = {};
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && (k.startsWith('scholaros') || k === 'chatThreads')) {
          dump[k] = window.localStorage.getItem(k);
        }
      }
      const blob = new Blob(
        [
          JSON.stringify(
            {
              rescueType: 'scholaros_raw_rescue_dump',
              exportedAt: new Date().toISOString(),
              errorMessage: errorMessage || null,
              localStorage: dump,
            },
            null,
            2
          ),
        ],
        { type: 'application/json' }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `scholaros-rescue-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatusMessage('Đã tải bản cứu hộ dữ liệu gốc (.json).');
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? `Không thể xuất bản cứu hộ: ${err.message}` : 'Không thể truy cập bộ nhớ trình duyệt.'
      );
    }
  };

  const handleScanAndRepair = () => {
    setBusy(true);
    let repaired = 0;
    let quarantined = 0;
    try {
      const keys: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && (k.startsWith('scholaros') || k === 'chatThreads')) keys.push(k);
      }
      for (const k of keys) {
        if (k.endsWith('_corrupt_backup')) continue;
        const raw = window.localStorage.getItem(k);
        if (!raw) continue;
        try {
          const parsed = JSON.parse(raw) as unknown;
          if (Array.isArray(parsed)) {
            const clean = parsed.filter((x) => x !== null && x !== undefined);
            if (clean.length !== parsed.length) {
              window.localStorage.setItem(k, JSON.stringify(clean));
              repaired += 1;
            }
          } else if (parsed && typeof parsed === 'object') {
            const obj = parsed as Record<string, unknown>;
            let changed = false;
            for (const [field, val] of Object.entries(obj)) {
              if (Array.isArray(val)) {
                const clean = val.filter((x) => x !== null && x !== undefined);
                if (clean.length !== val.length) {
                  obj[field] = clean;
                  changed = true;
                }
              }
            }
            if (changed) {
              window.localStorage.setItem(k, JSON.stringify(obj));
              repaired += 1;
            }
          }
        } catch {
          try {
            window.localStorage.setItem(`${k}_corrupt_backup`, raw);
            window.localStorage.removeItem(k);
            quarantined += 1;
          } catch {
            // ignore quota failure during rescue
          }
        }
      }
      setStatusMessage(
        `Đã quét xong: làm sạch ${repaired} khóa chứa bản ghi lỗi, cách ly ${quarantined} khóa JSON hỏng. Đang tải lại...`
      );
      window.setTimeout(() => {
        if (onRetry) onRetry();
        else window.location.reload();
      }, 600);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Lỗi khi quét sửa dữ liệu.');
    } finally {
      setBusy(false);
    }
  };

  const handleImportBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const text = await file.text();
      const backupMod = await import('../utils/backupStorage');
      const { createSeedData } = await import('../data/seedData');
      const validation = await backupMod.validateBackupFileAsync(text);
      if (!validation.valid) {
        setStatusMessage(validation.error || 'Tệp sao lưu không hợp lệ.');
        return;
      }
      await backupMod.restoreScholarOSBackup(validation, createSeedData());
      setStatusMessage('Đã khôi phục thành công từ tệp sao lưu! Đang tải lại...');
      window.setTimeout(() => window.location.reload(), 600);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Khôi phục thất bại.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] flex items-center justify-center p-4">
      <div className="max-w-lg w-full rounded-2xl border border-amber-300 dark:border-amber-700/70 bg-[#FFFFFF] dark:bg-[#1C1B19] p-6 space-y-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-semibold">{title}</h1>
            <p className="text-xs text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
              ScholarOS đã chặn sập trang và khóa tự động ghi đè để bảo toàn dữ liệu học tập của anh. Anh có thể tải bản cứu hộ gốc trước rồi quét dọn bản ghi hỏng.
            </p>
          </div>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-xl bg-[#FAF9F6] dark:bg-[#141312] border border-[#E6E2DA] dark:border-[#2D2B28] text-[11px] font-mono text-rose-700 dark:text-rose-300 break-words">
            {errorMessage}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => (onRetry ? onRetry() : window.location.reload())}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Thử tải lại trang</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={handleDownloadRescueDump}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>Tải bản cứu hộ gốc (.json)</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={handleScanAndRepair}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-500/60 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Quét &amp; sửa bản ghi lỗi</span>
          </button>

          <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-indigo-400/70 bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-900 dark:text-indigo-200 text-xs font-semibold cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>Khôi phục từ file Backup</span>
            <input
              type="file"
              accept=".json"
              onChange={handleImportBackupFile}
              className="hidden"
            />
          </label>
        </div>

        {statusMessage && (
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
            {statusMessage}
          </p>
        )}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { PrivacyLockConfig } from '../types';
import { verifyPrivacyPin } from '../utils/privacyLock';

interface PrivacyLockScreenProps {
  userName: string;
  companionName: string;
  lockConfig: PrivacyLockConfig;
  onUnlock: () => void;
}

export const PrivacyLockScreen: React.FC<PrivacyLockScreenProps> = ({
  userName,
  companionName,
  lockConfig,
  onUnlock,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim() || verifying) return;
    setVerifying(true);
    setError(null);
    try {
      const ok = await verifyPrivacyPin(pin, lockConfig);
      if (ok) {
        setPin('');
        onUnlock();
      } else {
        setError('Mã PIN chưa đúng rồi, anh kiểm tra lại giúp em nhé 💛');
      }
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-6 sm:p-7 space-y-5 shadow-lg">
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-11 h-11 rounded-full border border-[#E6E2DA] dark:border-[#34322E] bg-[#F5F3EE] dark:bg-[#24221F] flex items-center justify-center">
            <Lock className="w-5 h-5 text-[#1C1917] dark:text-[#F2EFE9]" />
          </div>
          <h1 className="text-xl font-editorial font-medium">
            Góc học riêng của {userName}
          </h1>
          <p className="text-xs text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
            {companionName} đang giữ bàn học riêng tư ở đây ☕ Nhập mã PIN để mở khóa tiếp tục nhé.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="password"
            autoFocus
            value={pin}
            onChange={(e) => {
              setPin(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Nhập mã PIN / mật khẩu..."
            aria-label="Mã PIN mở khóa ScholarOS"
            className="w-full px-3.5 py-2.5 text-sm text-center tracking-widest rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
          />

          {error && (
            <p className="text-xs text-center text-[#B91C1C] dark:text-[#FCA5A5]">{error}</p>
          )}

          <button
            type="submit"
            disabled={!pin.trim() || verifying}
            className="w-full py-2.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{verifying ? 'Đang kiểm tra...' : 'Mở khóa bàn học'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

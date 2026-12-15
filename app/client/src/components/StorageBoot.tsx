import React, { useEffect, useState } from 'react';
import {
  initializeStorageBoot,
  subscribeBootState,
  type BootInitResult,
} from '../storage/bootstrap';
import { StorageRecoveryView } from './StorageRecoveryView';

export const StorageBoot: React.FC = () => {
  const [bootResult, setBootResult] = useState<BootInitResult | null>(null);
  const [LoadedApp, setLoadedApp] = useState<React.ComponentType | null>(null);
  const [fatalError, setFatalError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeBootState((nextState) => {
      if (!active) return;
      setBootResult(nextState);
    });
    (async () => {
      try {
        const res = await initializeStorageBoot();
        if (!active) return;
        setBootResult(res);
        if (res.status === 'recovery') return;
        const appMod = await import('../App');
        if (!active) return;
        setLoadedApp(() => appMod.default);
      } catch (err) {
        if (!active) return;
        setFatalError(err instanceof Error ? err.message : 'Không thể nạp ứng dụng ScholarOS.');
      }
    })();
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  if (fatalError || bootResult?.status === 'recovery') {
    return (
      <StorageRecoveryView
        title="Kho lưu trữ ScholarOS cần kiểm tra trước khi mở"
        errorMessage={fatalError || bootResult?.error || null}
      />
    );
  }

  if (!LoadedApp) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#141312] text-[#6B655E] dark:text-[#9B958C] flex items-center justify-center p-6 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
          <span>Đang mở góc học ScholarOS an toàn...</span>
        </div>
      </div>
    );
  }

  return <LoadedApp />;
};

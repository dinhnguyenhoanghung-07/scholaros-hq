import { useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type PWAPlatform = 'ios' | 'android' | 'desktop';

let deferredPromptStore: BeforeInstallPromptEvent | null = null;
let installedStore = false;
let initialized = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

export function detectStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  } catch {
    return false;
  }
}

export function detectPWAPlatform(): PWAPlatform {
  if (typeof window === 'undefined') return 'desktop';
  const ua = window.navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  return 'desktop';
}

export function initPWAInstallCapture(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  installedStore = detectStandaloneMode();

  window.addEventListener('beforeinstallprompt', (event: Event) => {
    event.preventDefault();
    deferredPromptStore = event as BeforeInstallPromptEvent;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    installedStore = true;
    deferredPromptStore = null;
    notifyListeners();
  });
}

export function isCapacitorNativeApp(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
    return Boolean(cap?.isNativePlatform?.());
  } catch {
    return false;
  }
}

export function registerScholarServiceWorker(): void {
  if (typeof window === 'undefined') return;
  if (!('serviceWorker' in navigator)) return;
  // Native Capacitor APK serves bundled assets directly from disk — skip SW to avoid stale caches on APK upgrade
  if (isCapacitorNativeApp()) return;
  // Avoid registering inside embedded preview iframes (e.g., AI Studio editor canvas)
  try {
    if (window.self !== window.top) return;
  } catch {
    return;
  }
  // Only register on secure origins or localhost to avoid console errors in unsupported contexts
  const isSecure = window.location.protocol === 'https:' || window.location.hostname === 'localhost';
  if (!isSecure) return;

  const doRegister = () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Silently ignore in restricted contexts so we preserve 0 ConsoleErrors
    });
  };

  if (document.readyState === 'complete') {
    doRegister();
  } else {
    window.addEventListener('load', doRegister, { once: true });
  }
}

// Initialize capture immediately on module import so early beforeinstallprompt events are never missed
initPWAInstallCapture();

export function usePWAInstall() {
  const [, setTick] = useState(0);
  const [platform] = useState<PWAPlatform>(() => detectPWAPlatform());

  useEffect(() => {
    initPWAInstallCapture();
    const onChange = () => setTick((n) => n + 1);
    listeners.add(onChange);
    return () => {
      listeners.delete(onChange);
    };
  }, []);

  const install = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPromptStore) return 'unavailable';
    try {
      await deferredPromptStore.prompt();
      const { outcome } = await deferredPromptStore.userChoice;
      if (outcome === 'accepted') {
        installedStore = true;
        deferredPromptStore = null;
        notifyListeners();
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      return 'unavailable';
    }
  };

  return {
    isInstallable: Boolean(deferredPromptStore),
    isInstalled: installedStore,
    isIOS: platform === 'ios',
    isAndroid: platform === 'android',
    platform,
    install,
  };
}

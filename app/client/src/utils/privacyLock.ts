import { PrivacyLockConfig } from '../types';

const PRIVACY_LS_KEY = 'scholaros_privacy_lock_v1';

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateSaltHex(length = 16): string {
  const bytes = new Uint8Array(length);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytesToHex(bytes);
}

export async function hashPinWithSalt(pin: string, salt: string): Promise<string> {
  const input = new TextEncoder().encode(`${salt}:${pin}`);
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const digest = await window.crypto.subtle.digest('SHA-256', input);
    return bytesToHex(new Uint8Array(digest));
  }
  // Fallback deterministic hash only if Web Crypto subtle is unavailable in a non-secure test context
  let h1 = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h1 ^= input[i];
    h1 = Math.imul(h1, 0x01000193);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0');
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function createPrivacyLockConfig(
  pin: string,
  autoLockOnLoad = true
): Promise<PrivacyLockConfig> {
  const clean = pin.trim();
  if (clean.length < 4 || clean.length > 24) {
    throw new Error('Mã PIN hoặc mật khẩu cần từ 4 đến 24 ký tự.');
  }
  const salt = generateSaltHex(16);
  const pinHash = await hashPinWithSalt(clean, salt);
  return {
    enabled: true,
    salt,
    pinHash,
    autoLockOnLoad,
  };
}

export async function verifyPrivacyPin(
  candidatePin: string,
  config?: PrivacyLockConfig | null
): Promise<boolean> {
  if (!config || !config.enabled || !config.salt || !config.pinHash) return true;
  const candidateHash = await hashPinWithSalt(candidatePin.trim(), config.salt);
  return safeEqual(candidateHash, config.pinHash);
}

export function loadPrivacyLockConfig(): PrivacyLockConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PRIVACY_LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PrivacyLockConfig;
    if (
      parsed &&
      typeof parsed.enabled === 'boolean' &&
      typeof parsed.salt === 'string' &&
      typeof parsed.pinHash === 'string'
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function savePrivacyLockConfig(config: PrivacyLockConfig | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!config || !config.enabled) {
      window.localStorage.removeItem(PRIVACY_LS_KEY);
    } else {
      window.localStorage.setItem(PRIVACY_LS_KEY, JSON.stringify(config));
    }
  } catch {
    // ignore
  }
}

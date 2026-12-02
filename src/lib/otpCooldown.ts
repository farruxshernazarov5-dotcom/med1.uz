import { useCallback, useEffect, useRef, useState } from "react";

export const OTP_COOLDOWN_SECONDS = 60;
const STORAGE_PREFIX = "med1:otp-cd:";
const memoryStore = new Map<string, number>();

function hashKey(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

export function normalizeOtpCooldownKey(scope: string, target: string): string {
  const normalizedTarget = target.trim().toLowerCase().replace(/[\s()-]/g, "");
  return `${scope.trim().toLowerCase()}:${normalizedTarget}`;
}

export function getRemainingCooldownSeconds(expiresAtMs: number | undefined, nowMs = Date.now()): number {
  if (!expiresAtMs || !Number.isFinite(expiresAtMs)) return 0;
  const diff = expiresAtMs - nowMs;
  return diff > 0 ? Math.ceil(diff / 1000) : 0;
}

export function readOtpCooldownExpiry(key: string): number | undefined {
  const mem = memoryStore.get(key);
  if (mem && mem > Date.now()) return mem;
  try {
    if (typeof sessionStorage !== "undefined") {
      const raw = sessionStorage.getItem(`${STORAGE_PREFIX}${hashKey(key)}`);
      const parsed = raw ? Number(raw) : NaN;
      if (Number.isFinite(parsed) && parsed > Date.now()) {
        memoryStore.set(key, parsed);
        return parsed;
      }
    }
  } catch {
    // Ignore storage access failures in private/restricted WebViews.
  }
  memoryStore.delete(key);
  return undefined;
}

export function writeOtpCooldownExpiry(key: string, expiresAtMs: number): void {
  memoryStore.set(key, expiresAtMs);
  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(`${STORAGE_PREFIX}${hashKey(key)}`, String(expiresAtMs));
    }
  } catch {
    // Ignore storage access failures.
  }
}

export function clearOtpCooldownStore(): void {
  memoryStore.clear();
  try {
    if (typeof sessionStorage !== "undefined") {
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const k = sessionStorage.key(i);
        if (k?.startsWith(STORAGE_PREFIX)) sessionStorage.removeItem(k);
      }
    }
  } catch {
    // Ignore storage access failures.
  }
}

export function useOtpCooldown(key: string, durationSeconds = OTP_COOLDOWN_SECONDS) {
  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    getRemainingCooldownSeconds(readOtpCooldownExpiry(key)),
  );
  const [sending, setSending] = useState(false);
  const inFlightRef = useRef(false);
  const keyRef = useRef(key);
  keyRef.current = key;

  useEffect(() => {
    setRemainingSeconds(getRemainingCooldownSeconds(readOtpCooldownExpiry(key)));
  }, [key]);

  useEffect(() => {
    if (remainingSeconds <= 0) return;
    const id = window.setInterval(() => {
      const next = getRemainingCooldownSeconds(readOtpCooldownExpiry(keyRef.current));
      setRemainingSeconds(next);
    }, 1000);
    return () => window.clearInterval(id);
  }, [remainingSeconds > 0, key]);

  const beginSend = useCallback(() => {
    const currentKey = keyRef.current;
    if (inFlightRef.current) return false;
    const remaining = getRemainingCooldownSeconds(readOtpCooldownExpiry(currentKey));
    if (remaining > 0) {
      setRemainingSeconds(remaining);
      return false;
    }
    inFlightRef.current = true;
    setSending(true);
    return true;
  }, []);

  const finishSend = useCallback((sent: boolean) => {
    const currentKey = keyRef.current;
    if (sent) {
      const expiresAt = Date.now() + durationSeconds * 1000;
      writeOtpCooldownExpiry(currentKey, expiresAt);
      setRemainingSeconds(durationSeconds);
    }
    inFlightRef.current = false;
    setSending(false);
  }, [durationSeconds]);

  return {
    remainingSeconds,
    isCoolingDown: remainingSeconds > 0,
    isSending: sending,
    isBlocked: sending || remainingSeconds > 0,
    beginSend,
    finishSend,
  };
}
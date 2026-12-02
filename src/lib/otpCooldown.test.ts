import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import {
  OTP_COOLDOWN_SECONDS,
  clearOtpCooldownStore,
  getRemainingCooldownSeconds,
  normalizeOtpCooldownKey,
  useOtpCooldown,
  writeOtpCooldownExpiry,
} from "./otpCooldown";

describe("otpCooldown", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-02T08:00:00Z"));
    clearOtpCooldownStore();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("normalizes phone formatting so formatted and compact inputs share one cooldown key", () => {
    expect(normalizeOtpCooldownKey("login:sms", "+998 90 123-45-67"))
      .toBe(normalizeOtpCooldownKey("login:sms", "+998901234567"));
    expect(normalizeOtpCooldownKey("login:sms", "+998901234567"))
      .not.toBe(normalizeOtpCooldownKey("login:telegram", "+998901234567"));
  });

  it("computes remaining whole seconds until expiry and clamps at zero", () => {
    const now = Date.now();
    expect(getRemainingCooldownSeconds(now + 60_000, now)).toBe(60);
    expect(getRemainingCooldownSeconds(now + 1_100, now)).toBe(2);
    expect(getRemainingCooldownSeconds(now - 500, now)).toBe(0);
    expect(getRemainingCooldownSeconds(undefined, now)).toBe(0);
  });

  it("blocks duplicate clicks while in-flight and during the 60s countdown, then unlocks", () => {
    const key = normalizeOtpCooldownKey("login:sms", "+998901234567");
    const { result } = renderHook(() => useOtpCooldown(key));

    expect(result.current.isBlocked).toBe(false);

    let firstStarted = false;
    let duplicateWhileInFlight = true;
    act(() => {
      firstStarted = result.current.beginSend();
      duplicateWhileInFlight = result.current.beginSend();
    });
    expect(firstStarted).toBe(true);
    expect(duplicateWhileInFlight).toBe(false);
    expect(result.current.isSending).toBe(true);
    expect(result.current.isBlocked).toBe(true);

    act(() => {
      result.current.finishSend(true);
    });
    expect(result.current.isSending).toBe(false);
    expect(result.current.isCoolingDown).toBe(true);
    expect(result.current.remainingSeconds).toBe(OTP_COOLDOWN_SECONDS);

    let retryDuringCooldown = true;
    act(() => {
      retryDuringCooldown = result.current.beginSend();
    });
    expect(retryDuringCooldown).toBe(false);

    act(() => {
      vi.advanceTimersByTime(30_000);
    });
    expect(result.current.remainingSeconds).toBe(30);
    expect(result.current.isBlocked).toBe(true);

    act(() => {
      vi.advanceTimersByTime(30_000);
    });
    expect(result.current.remainingSeconds).toBe(0);
    expect(result.current.isBlocked).toBe(false);
  });

  it("does not start cooldown when send fails", () => {
    const key = normalizeOtpCooldownKey("login:telegram", "+998901234567");
    const { result } = renderHook(() => useOtpCooldown(key));

    act(() => {
      expect(result.current.beginSend()).toBe(true);
      result.current.finishSend(false);
    });
    expect(result.current.isCoolingDown).toBe(false);
    expect(result.current.isBlocked).toBe(false);
  });

  it("persists hashed cooldown keys without storing raw phone numbers in sessionStorage", () => {
    const phone = "+998901234567";
    const key = normalizeOtpCooldownKey("login:sms", phone);
    writeOtpCooldownExpiry(key, Date.now() + 45_000);

    const allKeys: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k) allKeys.push(k);
    }
    expect(allKeys.some((k) => k.includes(phone))).toBe(false);
  });
});
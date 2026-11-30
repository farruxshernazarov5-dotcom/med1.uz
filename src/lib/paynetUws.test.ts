import { describe, expect, it } from "vitest";
import {
  formatPaynetTimestamp,
  normalizeUzPhoneDigits,
  parsePaynetDateGmt5,
  parsePositiveInt,
  PAYNET_DEFAULT_SERVICE_ID,
  PAYNET_DEFAULT_USERNAME,
  PAYNET_ERROR,
  rpcError,
  rpcResult,
  verifyPaynetBasicAuth,
} from "../../supabase/functions/_shared/paynet-uws";

describe("Paynet UWS JSON-RPC 2.0 helpers", () => {
  it("uses configured medall_paynet username and 10424 serviceId defaults", () => {
    expect(PAYNET_DEFAULT_USERNAME).toBe("medall_paynet");
    expect(PAYNET_DEFAULT_SERVICE_ID).toBe(10424);
  });

  it("verifies HTTP Basic Auth strictly for medall_paynet", () => {
    const validHeader = `Basic ${btoa("medall_paynet:StrongPass!2026")}`;
    const wrongPass = `Basic ${btoa("medall_paynet:WrongPass")}`;
    const wrongUser = `Basic ${btoa("other_user:StrongPass!2026")}`;

    expect(verifyPaynetBasicAuth(validHeader, "medall_paynet", "StrongPass!2026")).toBe(true);
    expect(verifyPaynetBasicAuth(wrongPass, "medall_paynet", "StrongPass!2026")).toBe(false);
    expect(verifyPaynetBasicAuth(wrongUser, "medall_paynet", "StrongPass!2026")).toBe(false);
    expect(verifyPaynetBasicAuth(null, "medall_paynet", "StrongPass!2026")).toBe(false);
    expect(verifyPaynetBasicAuth("Bearer token", "medall_paynet", "StrongPass!2026")).toBe(false);
    expect(verifyPaynetBasicAuth(validHeader, "medall_paynet", "")).toBe(false);
  });

  it("normalizes Uzbek phone formats to 12-digit 998XXXXXXXXX", () => {
    expect(normalizeUzPhoneDigits("+998901234567")).toBe("998901234567");
    expect(normalizeUzPhoneDigits("998901234567")).toBe("998901234567");
    expect(normalizeUzPhoneDigits("901234567")).toBe("998901234567");
    expect(normalizeUzPhoneDigits("+998 (90) 123-45-67")).toBe("998901234567");
    expect(normalizeUzPhoneDigits(901234567)).toBe("998901234567");

    expect(normalizeUzPhoneDigits("12345")).toBeNull();
    expect(normalizeUzPhoneDigits("+79991234567")).toBeNull();
    expect(normalizeUzPhoneDigits("")).toBeNull();
    expect(normalizeUzPhoneDigits(null)).toBeNull();
  });

  it("formats and parses GMT+5 timestamps per UWS spec", () => {
    expect(formatPaynetTimestamp("2026-11-30T12:45:00.000Z")).toBe("2026-11-30 17:45:00");

    const parsedIso = parsePaynetDateGmt5("2026-11-30 17:45:00");
    expect(parsedIso?.toISOString()).toBe("2026-11-30T12:45:00.000Z");

    const parsedDot = parsePaynetDateGmt5("16.06.2021 12:44:57");
    expect(parsedDot?.toISOString()).toBe("2021-06-16T07:44:57.000Z");

    expect(parsePaynetDateGmt5("2026-02-30 10:00:00")).toBeNull();
    expect(parsePaynetDateGmt5("invalid")).toBeNull();
  });

  it("validates positive integer parameters", () => {
    expect(parsePositiveInt(10424)).toBe(10424);
    expect(parsePositiveInt("12345678900")).toBe(12345678900);
    expect(parsePositiveInt(0)).toBeNull();
    expect(parsePositiveInt(-100)).toBeNull();
    expect(parsePositiveInt(12.5)).toBeNull();
    expect(parsePositiveInt("abc")).toBeNull();
  });

  it("builds spec-compliant JSON-RPC 2.0 envelopes", () => {
    const ok = rpcResult(12350, { status: "0" });
    expect(ok).toEqual({ jsonrpc: "2.0", id: 12350, result: { status: "0" } });
    expect("error" in ok).toBe(false);

    const err = rpcError("12345", PAYNET_ERROR.TX_ALREADY_EXISTS, "Транзакция уже существует");
    expect(err).toEqual({
      jsonrpc: "2.0",
      id: "12345",
      error: { code: 201, message: "Транзакция уже существует" },
    });
    expect("result" in err).toBe(false);
  });
});
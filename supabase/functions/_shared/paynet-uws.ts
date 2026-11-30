export const PAYNET_DEFAULT_USERNAME = "medall_paynet";
export const PAYNET_DEFAULT_SERVICE_ID = 10424;
export const PAYNET_MAX_AMOUNT_TIYIN = 10_000_000_000; // 100,000,000 UZS

export const PAYNET_ERROR = {
  INVALID_HTTP_METHOD: -32300,
  PARSE_ERROR: -32700,
  INVALID_REQUEST: -32600,
  METHOD_NOT_FOUND: -32601,
  INVALID_PARAMS: -32602,
  INTERNAL_ERROR: -32603,
  INSUFFICIENT_FUNDS: 77,
  TX_ALREADY_EXISTS: 201,
  TX_ALREADY_CANCELLED: 202,
  TX_NOT_FOUND: 203,
  CLIENT_NOT_FOUND: 302,
  SERVICE_NOT_FOUND: 305,
  INVALID_PARAM_1: 401,
  MISSING_PARAMS: 411,
  INVALID_CREDENTIALS: 412,
  INVALID_AMOUNT: 413,
  INVALID_DATE_FORMAT: 414,
  AMOUNT_EXCEEDS_LIMIT: 415,
} as const;

export type JsonRpcId = string | number | null;

function constantTimeEqual(left: string, right: string): boolean {
  const length = Math.max(left.length, right.length);
  let diff = left.length ^ right.length;
  for (let i = 0; i < length; i += 1) {
    const a = i < left.length ? left.charCodeAt(i) : 0;
    const b = i < right.length ? right.charCodeAt(i) : 0;
    diff |= a ^ b;
  }
  return diff === 0;
}

export function verifyPaynetBasicAuth(
  authorization: string | null,
  expectedUsername: string,
  expectedPassword: string,
): boolean {
  if (!authorization || !expectedUsername || !expectedPassword) return false;
  const match = /^Basic\s+([A-Za-z0-9+/]+={0,2})$/i.exec(authorization.trim());
  if (!match) return false;
  let decoded: string;
  try {
    decoded = atob(match[1]);
  } catch {
    return false;
  }
  const sep = decoded.indexOf(":");
  if (sep < 1) return false;
  return (
    constantTimeEqual(decoded.slice(0, sep), expectedUsername) &&
    constantTimeEqual(decoded.slice(sep + 1), expectedPassword)
  );
}

/**
 * Normalize an Uzbekistan phone number to 12 digits ("998XXXXXXXXX").
 * Accepts +998901234567, 998901234567, 901234567, or formatted strings.
 */
export function normalizeUzPhoneDigits(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const digits = String(value).replace(/\D/g, "");
  if (digits.length === 9) return `998${digits}`;
  if (digits.length === 12 && digits.startsWith("998")) return digits;
  return null;
}

export function parsePositiveInt(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  }
  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number(value.trim());
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
  }
  return null;
}

const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Format a Date or ISO string as GMT+5 "YYYY-MM-DD HH:mm:ss". */
export function formatPaynetTimestamp(input: Date | string = new Date()): string {
  const date = typeof input === "string" ? new Date(input) : input;
  const shifted = new Date(date.getTime() + TASHKENT_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = pad2(shifted.getUTCMonth() + 1);
  const d = pad2(shifted.getUTCDate());
  const hh = pad2(shifted.getUTCHours());
  const mm = pad2(shifted.getUTCMinutes());
  const ss = pad2(shifted.getUTCSeconds());
  return `${y}-${m}-${d} ${hh}:${mm}:${ss}`;
}

/**
 * Parse GMT+5 "YYYY-MM-DD HH:mm:ss" (or "DD.MM.YYYY HH:mm:ss") to UTC Date.
 */
export function parsePaynetDateGmt5(value: unknown): Date | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  let y: number;
  let m: number;
  let d: number;
  let hh: number;
  let mm: number;
  let ss: number;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})$/.exec(trimmed);
  const dotMatch = /^(\d{2})\.(\d{2})\.(\d{4})\s+(\d{2}):(\d{2}):(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    y = Number(isoMatch[1]);
    m = Number(isoMatch[2]);
    d = Number(isoMatch[3]);
    hh = Number(isoMatch[4]);
    mm = Number(isoMatch[5]);
    ss = Number(isoMatch[6]);
  } else if (dotMatch) {
    d = Number(dotMatch[1]);
    m = Number(dotMatch[2]);
    y = Number(dotMatch[3]);
    hh = Number(dotMatch[4]);
    mm = Number(dotMatch[5]);
    ss = Number(dotMatch[6]);
  } else {
    return null;
  }

  if (m < 1 || m > 12 || d < 1 || d > 31 || hh > 23 || mm > 59 || ss > 59) return null;
  const utcMs = Date.UTC(y, m - 1, d, hh, mm, ss) - TASHKENT_OFFSET_MS;
  const date = new Date(utcMs);
  const verify = new Date(utcMs + TASHKENT_OFFSET_MS);
  if (
    verify.getUTCFullYear() !== y ||
    verify.getUTCMonth() + 1 !== m ||
    verify.getUTCDate() !== d
  ) {
    return null;
  }
  return date;
}

export function rpcResult(id: JsonRpcId, result: Record<string, unknown>) {
  return { jsonrpc: "2.0" as const, id, result };
}

export function rpcError(id: JsonRpcId, code: number, message: string) {
  return { jsonrpc: "2.0" as const, id, error: { code, message } };
}
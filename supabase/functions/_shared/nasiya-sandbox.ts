import { selectNasiyaTariff, type NasiyaPeriodMonths } from "./nasiya-pricing.ts";

export const NASIYA_SANDBOX_URL = "https://merchants-api.unfintech.uz";
export const NASIYA_TEST_PHONE = 998909781663;

export function nasiyaWebview(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    const allowed = ["unfintech.uz", "uzumnasiya.uz", "paymart.uz"];
    if (url.protocol !== "https:" || url.username || url.password || !allowed.some(host => url.hostname === host || url.hostname.endsWith(`.${host}`))) return null;
    return url.href;
  } catch { return null; }
}

export function eligibleNasiyaBuyer(data: Record<string, unknown>): boolean {
  return data.status === 4 && data.has_limit === true && data.is_in_black_list === false && data.has_overdue_contracts !== true && Number.isSafeInteger(data.buyer_id) && Number(data.buyer_id) > 0;
}

export function extractProviderError(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const obj = data as Record<string, unknown>;
  const parts: string[] = [];
  const push = (value: unknown) => {
    if (typeof value === "string" && value.trim()) parts.push(value.trim());
  };
  push(obj.message);
  if (typeof obj.error === "string") {
    push(obj.error);
  } else if (Array.isArray(obj.error)) {
    for (const item of obj.error) {
      if (typeof item === "string") push(item);
      else if (item && typeof item === "object") {
        const rec = item as Record<string, unknown>;
        push(rec.text ?? rec.message ?? rec.error);
      }
    }
  } else if (obj.error && typeof obj.error === "object") {
    const rec = obj.error as Record<string, unknown>;
    push(rec.text ?? rec.message);
  }
  if (obj.errors && typeof obj.errors === "object" && !Array.isArray(obj.errors)) {
    for (const [field, val] of Object.entries(obj.errors as Record<string, unknown>)) {
      if (Array.isArray(val)) {
        const msgs = val.filter((v): v is string => typeof v === "string" && v.trim().length > 0).map(v => v.trim());
        if (msgs.length > 0) parts.push(`${field}: ${msgs.join(", ")}`);
      } else if (typeof val === "string" && val.trim()) {
        parts.push(`${field}: ${val.trim()}`);
      }
    }
  } else if (Array.isArray(obj.errors)) {
    for (const item of obj.errors) {
      if (typeof item === "string") push(item);
      else if (item && typeof item === "object") {
        const rec = item as Record<string, unknown>;
        push(rec.text ?? rec.message ?? rec.error);
      }
    }
  }
  if (obj.response && typeof obj.response === "object") {
    const resp = obj.response as Record<string, unknown>;
    push(resp.message ?? resp.text);
  }
  const unique = Array.from(new Set(parts));
  if (unique.length === 0) return null;
  const joined = unique.join(" | ").replace(/Bearer\s+\S+/gi, "Bearer [redacted]");
  return joined.length > 500 ? `${joined.slice(0, 497)}...` : joined;
}

export function sandboxTariff(data: unknown, amount: number, preferredMonths: NasiyaPeriodMonths = 3) {
  if (!Array.isArray(data)) return null;
  const valid = data
    .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === "object" && typeof (t as Record<string, unknown>).tariff === "string" && String((t as Record<string, unknown>).tariff).length > 0))
    .map(t => ({
      period_months: Number(t.period_months),
      is_available: t.is_available === true,
      tariff: String(t.tariff),
      total: Number(t.total),
      origin: t.origin != null ? Number(t.origin) : amount,
    }))
    .filter(t => Number.isFinite(t.total) && t.total > 0);
  return selectNasiyaTariff(valid, amount, preferredMonths);
}

export function sandboxProduct(amount: number, category: number, unitId: number) {
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 100_000_000 || !Number.isSafeInteger(category) || category <= 0 || !Number.isSafeInteger(unitId) || unitId <= 0) throw new Error("Noto‘g‘ri sinov parametrlari");
  return { product_id: 1, name: "MED ALL sandbox test", price: amount, amount: 1, category, unit_id: unitId };
}

export function sandboxExtOrderId(requestId: string): number {
  const hex = requestId.replace(/-/g, "").slice(0, 8);
  const parsed = Number.parseInt(hex, 16);
  const raw = Number.isFinite(parsed) ? parsed : Date.now();
  return (Math.abs(raw) % 1_900_000_000) + 100_000_000;
}

export function parseNasiyaId(value: unknown): string | number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  return null;
}

export function parseNasiyaContractId(value: unknown): number | null {
  if (typeof value === "number" && Number.isSafeInteger(value) && value > 0) return value;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^\d+$/.test(trimmed)) {
      const num = Number(trimmed);
      if (Number.isSafeInteger(num) && num > 0) return num;
    }
  }
  return null;
}

export function extractNasiyaContractStatus(data: unknown): {
  contract_status: number | null;
  is_signed: boolean;
  updated_at: string | null;
  type: string | null;
} {
  const obj = data && typeof data === "object" ? (data as Record<string, unknown>) : null;
  const rawStatus = obj?.contract_status;
  const parsedStatus =
    typeof rawStatus === "number" && Number.isInteger(rawStatus)
      ? rawStatus
      : typeof rawStatus === "string" && /^-?\d+$/.test(rawStatus.trim())
        ? Number(rawStatus.trim())
        : null;
  return {
    contract_status: parsedStatus,
    is_signed: obj?.is_signed === true,
    updated_at: typeof obj?.updated_at === "string" && obj.updated_at ? obj.updated_at : null,
    type: typeof obj?.type === "string" && obj.type ? obj.type : null,
  };
}

export function extractNasiyaConfirmResult(data: unknown): { client_act_pdf: string | null } {
  const obj = data && typeof data === "object" ? (data as Record<string, unknown>) : null;
  return { client_act_pdf: nasiyaWebview(obj?.client_act_pdf) };
}

export function nasiyaSandboxCallbackUrl(returnUrl: unknown, requestId: string): string {
  let base = "https://admin.med1.uz/admin/payment-sandbox";
  if (typeof returnUrl === "string") {
    try {
      const parsed = new URL(returnUrl);
      const exactHosts = ["admin.med1.uz", "med1.uz", "www.med1.uz", "med1-uz.lovable.app"];
      const allowedHost =
        exactHosts.includes(parsed.hostname) ||
        parsed.hostname.endsWith(".lovable.app") ||
        parsed.hostname.endsWith(".lovableproject.com");
      if (
        parsed.protocol === "https:" &&
        !parsed.username &&
        !parsed.password &&
        allowedHost &&
        parsed.pathname === "/admin/payment-sandbox"
      ) {
        base = `${parsed.origin}${parsed.pathname}`;
      }
    } catch {
      // keep default sandbox callback
    }
  }
  const url = new URL(base);
  url.searchParams.set("nasiya_return", "1");
  url.searchParams.set("nasiya_request_id", requestId);
  return url.href;
}

export function extractNasiyaOrderIds(data: unknown): {
  contract_id: string | number | null;
  order_id: string | number | null;
} {
  const root = data && typeof data === "object" ? (data as Record<string, unknown>) : null;
  const client = root?.paymart_client && typeof root.paymart_client === "object"
    ? (root.paymart_client as Record<string, unknown>)
    : null;
  const nestedContract = client?.contract && typeof client.contract === "object"
    ? (client.contract as Record<string, unknown>)
    : null;
  const contract_id =
    parseNasiyaId(client?.contract_id) ??
    parseNasiyaId(root?.contract_id) ??
    parseNasiyaId(nestedContract?.id);
  const order_id =
    parseNasiyaId(client?.order) ??
    parseNasiyaId(client?.order_id) ??
    parseNasiyaId(root?.order_id) ??
    parseNasiyaId(root?.order);
  return { contract_id, order_id };
}
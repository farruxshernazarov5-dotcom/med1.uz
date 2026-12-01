import { selectNasiyaTariff } from "./nasiya-pricing.ts";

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

export function sandboxTariff(data: unknown, amount: number) {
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
  return selectNasiyaTariff(valid, amount);
}

export function sandboxProduct(amount: number, category: number, unitId: number) {
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 100_000_000 || !Number.isSafeInteger(category) || category <= 0 || !Number.isSafeInteger(unitId) || unitId <= 0) throw new Error("Noto‘g‘ri sinov parametrlari");
  return { product_id: 1, name: "MED ALL sandbox test", price: amount, amount: 1, category, unit_id: unitId };
}
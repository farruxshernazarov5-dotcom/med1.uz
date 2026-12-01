export type NasiyaId = string | number;

export interface NasiyaHistoryItem {
  id: string;
  created_at: string;
  contract_id: NasiyaId | null;
  order_id: NasiyaId | null;
  ext_order_id: NasiyaId | null;
  tariff: string | null;
  period_months: number | null;
  sent_price: number | null;
  total: number | null;
  webview_url: string | null;
}

export const NASIYA_HISTORY_STORAGE_KEY = "med1_uzum_nasiya_sandbox_history";
const MAX_HISTORY_ITEMS = 20;

const toId = (v: unknown): NasiyaId | null => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim().length > 0) return v.trim();
  return null;
};

const toNum = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

export function loadNasiyaHistory(
  storage: Pick<Storage, "getItem"> | null = typeof window !== "undefined" ? window.localStorage : null,
): NasiyaHistoryItem[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(NASIYA_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
      .map((item, idx): NasiyaHistoryItem => ({
        id: typeof item.id === "string" && item.id ? item.id : `item-${idx}`,
        created_at: typeof item.created_at === "string" ? item.created_at : "",
        contract_id: toId(item.contract_id),
        order_id: toId(item.order_id),
        ext_order_id: toId(item.ext_order_id),
        tariff: typeof item.tariff === "string" && item.tariff ? item.tariff : null,
        period_months: toNum(item.period_months),
        sent_price: toNum(item.sent_price),
        total: toNum(item.total),
        webview_url: typeof item.webview_url === "string" && item.webview_url ? item.webview_url : null,
      }))
      .slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

export function saveNasiyaHistory(
  items: NasiyaHistoryItem[],
  storage: Pick<Storage, "setItem"> | null = typeof window !== "undefined" ? window.localStorage : null,
): NasiyaHistoryItem[] {
  const trimmed = items.slice(0, MAX_HISTORY_ITEMS);
  if (storage) {
    try {
      storage.setItem(NASIYA_HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore storage quota errors
    }
  }
  return trimmed;
}

export function clearNasiyaHistory(
  storage: Pick<Storage, "removeItem"> | null = typeof window !== "undefined" ? window.localStorage : null,
): void {
  if (!storage) return;
  try {
    storage.removeItem(NASIYA_HISTORY_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function formatNasiyaTelegramReply(
  item: Pick<NasiyaHistoryItem, "contract_id" | "order_id" | "ext_order_id" | "tariff" | "period_months" | "total">,
): string {
  const parts: string[] = [`Тестовый contract_id: ${item.contract_id ?? "—"}`];
  if (item.order_id != null) parts.push(`order_id: ${item.order_id}`);
  else if (item.ext_order_id != null) parts.push(`ext_order_id: ${item.ext_order_id}`);
  const meta: string[] = [];
  if (item.tariff) meta.push(`тариф: ${item.tariff}`);
  if (item.period_months != null) meta.push(`срок: ${item.period_months} мес.`);
  if (item.total != null) meta.push(`сумма: ${item.total.toLocaleString("ru-RU")} сум`);
  const suffix = meta.length > 0 ? ` (${meta.join(", ")})` : "";
  return `Добрый день! ${parts.join(", ")}${suffix}.`;
}
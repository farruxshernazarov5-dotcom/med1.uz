export { nasiyaThreeMonthQuote, nasiyaPriceForPeriod, selectNasiyaTariff } from "../../supabase/functions/_shared/nasiya-pricing";
export type { NasiyaPeriodMonths } from "../../supabase/functions/_shared/nasiya-pricing";

/** Average only; exact payment dates and rounding remain bank-owned. */
export function nasiyaMonthlyAverage(total: number, months: 3 | 6 | 12): number {
  if (!Number.isFinite(total) || total <= 0) throw new Error("Bank summasi noto‘g‘ri");
  return total / months;
}

export { NASIYA_STALE_ACTIVATION_MS, isNasiyaActivationStale } from "../../supabase/functions/_shared/nasiya-production";
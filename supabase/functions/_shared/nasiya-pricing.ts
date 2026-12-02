export type NasiyaPeriodMonths = 3 | 6 | 12;

export function nasiyaThreeMonthQuote(baseAmount: number) {
  if (!Number.isSafeInteger(baseAmount) || baseAmount <= 0 || baseAmount > 100_000_000) throw new Error("Noto‘g‘ri xizmat narxi");
  const total = Math.round(baseAmount * 113 / 100);
  const monthly = Math.floor(total / 3);
  return { months: 3 as const, markupPercent: 13, baseAmount, total, markup: total - baseAmount,
    installments: [monthly, monthly, total - monthly * 2] };
}

export function nasiyaPriceForPeriod(baseAmount: number, periodMonths: NasiyaPeriodMonths): number {
  const quote = nasiyaThreeMonthQuote(baseAmount);
  return periodMonths === 3 ? quote.total : baseAmount;
}

export function selectNasiyaTariff(
  tariffs: { period_months: number; is_available: boolean; tariff: string; total: number; origin: number }[],
  baseAmount: number,
  preferredMonths: NasiyaPeriodMonths = 3,
) {
  nasiyaThreeMonthQuote(baseAmount);
  const available = tariffs.filter(
    t => t.is_available === true && typeof t.tariff === "string" && t.tariff.length > 0 && Number.isFinite(Number(t.total)) && Number(t.total) > 0,
  );
  if (available.length === 0) return null;
  const preferred = available.filter(t => Number(t.period_months) === preferredMonths);
  if (preferred.length > 0) {
    return preferred.find(t => Number(t.origin) === baseAmount) ?? preferred[0] ?? null;
  }
  const fallback = available.filter(t => Number(t.period_months) === 6 || Number(t.period_months) === 12);
  if (fallback.length > 0) {
    return fallback.find(t => Number(t.origin) === baseAmount) ?? fallback[0] ?? null;
  }
  return available.find(t => Number(t.origin) === baseAmount) ?? available[0] ?? null;
}
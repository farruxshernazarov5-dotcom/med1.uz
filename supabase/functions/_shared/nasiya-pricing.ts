export function nasiyaThreeMonthQuote(baseAmount: number) {
  if (!Number.isSafeInteger(baseAmount) || baseAmount <= 0 || baseAmount > 100_000_000) throw new Error("Noto‘g‘ri xizmat narxi");
  const total = Math.round(baseAmount * 113 / 100);
  const monthly = Math.floor(total / 3);
  return { months: 3 as const, markupPercent: 13, baseAmount, total, markup: total - baseAmount,
    installments: [monthly, monthly, total - monthly * 2] };
}
export function selectNasiyaTariff(tariffs: { period_months: number; is_available: boolean; tariff: string; total: number; origin: number }[], baseAmount: number) {
  nasiyaThreeMonthQuote(baseAmount);
  const available = tariffs.filter(
    t => t.is_available === true && typeof t.tariff === "string" && t.tariff.length > 0 && Number.isFinite(Number(t.total)) && Number(t.total) > 0,
  );
  if (available.length === 0) return null;
  const threeMonth = available.filter(t => Number(t.period_months) === 3);
  if (threeMonth.length > 0) {
    return threeMonth.find(t => Number(t.origin) === baseAmount) ?? threeMonth[0] ?? null;
  }
  return available.find(t => Number(t.origin) === baseAmount) ?? available[0] ?? null;
}
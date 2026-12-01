import { expect, it } from "vitest";
import { nasiyaThreeMonthQuote, selectNasiyaTariff } from "./nasiyaPricing";
it("adds exactly 13% for the three-month plan", () => {
  expect(nasiyaThreeMonthQuote(1_000_000)).toEqual({ months: 3, markupPercent: 13, baseAmount: 1_000_000,
    total: 1_130_000, markup: 130_000, installments: [376666, 376666, 376668] });
});
it("preserves the total across all three rounded payments", () => {
  const q = nasiyaThreeMonthQuote(15001);
  expect(q.installments.reduce((a,b) => a+b,0)).toBe(16951);
});
it("prefers an available three-month tariff with bank-calculated total", () => {
  const picked = selectNasiyaTariff([
    { period_months: 6, is_available: true, tariff: "six", origin: 1000000, total: 1200000 },
    { period_months: 3, is_available: true, tariff: "bank-3m", origin: 1000000, total: 1120000 },
  ], 1000000);
  expect(picked?.tariff).toBe("bank-3m");
  expect(picked?.total).toBe(1120000);
});
it("falls back to another available tariff if no three-month tariff is available and rejects unavailable ones", () => {
  expect(selectNasiyaTariff([
    { period_months: 3, is_available: false, tariff: "off-3m", origin: 1000000, total: 1130000 },
    { period_months: 6, is_available: true, tariff: "six", origin: 1000000, total: 1240000 },
  ], 1000000)?.tariff).toBe("six");
  expect(selectNasiyaTariff([
    { period_months: 3, is_available: false, tariff: "off-3m", origin: 1000000, total: 1130000 },
  ], 1000000)).toBeNull();
});
import { expect, it } from "vitest";
import { nasiyaMonthlyAverage, nasiyaPriceForPeriod, nasiyaThreeMonthQuote, selectNasiyaTariff } from "./nasiyaPricing";
it("shows six-month monthly payments from the bank total, not the service price", () => {
  expect(nasiyaMonthlyAverage(1_290_000, 6)).toBe(215_000);
});
it("shows twelve-month monthly payments from the bank total", () => {
  expect(nasiyaMonthlyAverage(1_200_000, 12)).toBe(100_000);
});
it("does not display an invalid bank monthly amount", () => {
  expect(() => nasiyaMonthlyAverage(NaN, 6)).toThrow();
});
it("adds exactly 13% for the three-month plan", () => {
  expect(nasiyaThreeMonthQuote(1_000_000)).toEqual({ months: 3, markupPercent: 13, baseAmount: 1_000_000,
    total: 1_130_000, markup: 130_000, installments: [376666, 376666, 376668] });
});
it("applies +13% only to 3-month contracts and keeps base price for 6 and 12 months", () => {
  expect(nasiyaPriceForPeriod(1_000_000, 3)).toBe(1_130_000);
  expect(nasiyaPriceForPeriod(1_000_000, 6)).toBe(1_000_000);
  expect(nasiyaPriceForPeriod(1_000_000, 12)).toBe(1_000_000);
});
it("preserves the total across all three rounded payments", () => {
  const q = nasiyaThreeMonthQuote(15001);
  expect(q.installments.reduce((a,b) => a+b,0)).toBe(16951);
});
it("prefers the requested term and falls back to 6 or 12 months when 3-month is unavailable", () => {
  const picked = selectNasiyaTariff([
    { period_months: 6, is_available: true, tariff: "six", origin: 1000000, total: 1200000 },
    { period_months: 3, is_available: true, tariff: "bank-3m", origin: 1000000, total: 1120000 },
  ], 1000000, 3);
  expect(picked?.tariff).toBe("bank-3m");
  expect(selectNasiyaTariff([
    { period_months: 6, is_available: true, tariff: "six", origin: 1000000, total: 1200000 },
    { period_months: 12, is_available: true, tariff: "twelve", origin: 1000000, total: 1380000 },
  ], 1000000, 12)?.tariff).toBe("twelve");
});
it("falls back to another available tariff if no three-month tariff is available and rejects unavailable ones", () => {
  expect(selectNasiyaTariff([
    { period_months: 3, is_available: false, tariff: "off-3m", origin: 1000000, total: 1120000 },
    { period_months: 6, is_available: true, tariff: "six", origin: 1000000, total: 1240000 },
  ], 1000000, 3)?.tariff).toBe("six");
  expect(selectNasiyaTariff([
    { period_months: 3, is_available: false, tariff: "off-3m", origin: 1000000, total: 1120000 },
  ], 1000000, 3)).toBeNull();
});
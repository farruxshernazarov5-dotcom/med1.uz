import { nasiyaPriceForPeriod, type NasiyaPeriodMonths } from './nasiya-pricing.ts';
import { sandboxTariff } from './nasiya-sandbox.ts';
export const NASIYA_PRODUCTION_URL = 'https://merchants-api.uzumnasiya.uz';
export function productionNasiyaTariff(data: unknown, base: number, months: NasiyaPeriodMonths) {
  const price = nasiyaPriceForPeriod(base, months);
  const tariff = sandboxTariff(data, price, months);
  // Never silently create a debt for a different term or a smaller financed price.
  if (!tariff || tariff.period_months !== months || tariff.total < price) return null;
  return { ...tariff, price };
}
export function canConfirmNasiya(status: number | null) { return status === 2; }

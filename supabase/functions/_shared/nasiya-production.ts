import { nasiyaPriceForPeriod, type NasiyaPeriodMonths } from './nasiya-pricing.ts';
import { sandboxTariff } from './nasiya-sandbox.ts';
export const NASIYA_PRODUCTION_URL = 'https://merchants-api.uzumnasiya.uz';
export function resolveNasiyaProductionUrl(configured?: string | null): string | null {
  const raw = typeof configured === 'string' && configured.trim() ? configured.trim() : NASIYA_PRODUCTION_URL;
  try {
    const url = new URL(raw);
    const isProdHost = url.hostname === 'uzumnasiya.uz' || url.hostname.endsWith('.uzumnasiya.uz');
    if (url.protocol !== 'https:' || url.username || url.password || !isProdHost || (url.pathname && url.pathname !== '/') || url.search || url.hash) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}
export function productionNasiyaTariff(data: unknown, base: number, months: NasiyaPeriodMonths) {
  const price = nasiyaPriceForPeriod(base, months);
  const tariff = sandboxTariff(data, price, months);
  // Never silently create a debt for a different term or a smaller financed price.
  if (!tariff || tariff.period_months !== months || tariff.total < price) return null;
  return { ...tariff, price };
}
export function canConfirmNasiya(status: number | null) { return status === 2; }

// Never replace a signed debt or infer cancellation from the age of a link.
export function canRenewNasiya(status: number | null, isSigned: boolean, paymentStatus: string) {
  return status === 0 && !isSigned && paymentStatus === 'pending';
}
export function nasiyaCancellationOrderId(value: unknown): number | null {
  const number = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  return typeof number === 'number' && Number.isSafeInteger(number) && number > 0 ? number : null;
}

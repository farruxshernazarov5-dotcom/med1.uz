export const PAYNET_PAY_URL = "https://app.paynet.uz/?m=55564";

/** Canonical result page used after Paynet confirms a real wallet transaction. */
export function paynetSuccessPath(paymentId: string): string {
  const id = paymentId.trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    throw new Error("Paynet tranzaksiya identifikatori noto‘g‘ri");
  }
  return `/payment/success?payment_id=${encodeURIComponent(id)}&provider=paynet`;
}

/** Ignore the payment that already existed before the current Paynet visit. */
export function isNewPaynetPayment(latestId: string | null | undefined, baselineId: string | null): boolean {
  return Boolean(latestId && latestId !== baselineId);
}

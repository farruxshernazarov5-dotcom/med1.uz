// Pure Click link builders (no runtime APIs), so the app's tests can check them against Click's guide.

/** Public Click One MiniApp identifier, not a credential. An environment value may override it at deployment. */
export const CLICK_MINIAPP_ID = "117255";

export function resolveClickMiniAppId(value?: string | null) {
  const candidate = (value || CLICK_MINIAPP_ID).trim();
  return /^[A-Za-z0-9_-]{1,64}$/.test(candidate) ? candidate : null;
}
export function checkoutUrl(opts: {
  serviceId: string;
  merchantId: string;
  amount: number;
  transactionParam: string;
  returnUrl: string;
  /** Click's MiniApp guide writes the pay path with a trailing slash. */
  miniApp?: boolean;
}) {
  const params: Record<string, string> = {
    service_id: opts.serviceId,
    merchant_id: opts.merchantId,
    amount: String(opts.amount),
    transaction_param: opts.transactionParam,
    return_url: opts.returnUrl,
  };

  const p = new URLSearchParams(params);
  return `https://my.click.uz/services/pay${opts.miniApp ? "/" : ""}?${p.toString()}`;
}

export const CLICK_SHELL_PATH = /^\/click(?:\/[a-z0-9-]{1,40}){0,3}$/;

/** Return link of a MiniApp payment, as Click's guide defines it: the Click WebView with the MiniApp ID and
 * launch flags, and the page address last so Click can append the transaction id. The page is the
 * request-aware entry, because only it receives the `web-session` header and can sign the payer back in. */
export function miniAppReturnUrl(opts: { entryUrl: string; path: string; paymentId: string; mid: string | null }) {
  const path = CLICK_SHELL_PATH.test(opts.path) ? opts.path : "/click";
  const inner = `${opts.entryUrl}?to=${encodeURIComponent(path)}&payment_id=${opts.paymentId}&transaction_id=`;
  const flags = `auth=true&hide_cross=true&show_header=true&url=${encodeURIComponent(inner)}`;
  return `https://my.click.uz/app/webView?${opts.mid ? `mid=${encodeURIComponent(opts.mid)}&` : ""}${flags}`;
}

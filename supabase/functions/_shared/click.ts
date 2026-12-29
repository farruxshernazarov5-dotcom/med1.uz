// Click integratsiyasi uchun umumiy yordamchilar
export const clickCors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

export type ClickChannel = "web" | "miniapp";

/** The cheap real payment Click uses to check the MiniApp billing chain; the price is never taken from the caller. */
export const CLICK_TEST_PURPOSE = "click_test";
export const CLICK_TEST_AMOUNT = 1000;

/** Website and MiniApp use separate Click credentials (MiniApp has its own Service ID). */
export function clickEnv(channel: ClickChannel = "web") {
  const prefix = channel === "miniapp" ? "CLICK_MINIAPP_" : "CLICK_";
  const get = (k: string) => (Deno.env.get(`${prefix}${k}`) ?? "").trim();
  return { channel, serviceId: get("SERVICE_ID"), merchantId: get("MERCHANT_ID"), merchantUserId: get("MERCHANT_USER_ID"), secretKey: get("SECRET_KEY") };
}

/** Pick credentials by the service_id Click sends in a callback; unknown IDs get null. */
export function clickEnvForService(serviceId: string) {
  for (const ch of ["web", "miniapp"] as const) {
    const env = clickEnv(ch);
    if (env.serviceId && env.secretKey && env.serviceId === serviceId) return env;
  }
  return null;
}

export function mask(v: string) {
  if (!v) return "";
  if (v.length <= 6) return "*".repeat(v.length);
  return `${v.slice(0, 3)}${"*".repeat(Math.max(4, v.length - 6))}${v.slice(-3)}`;
}

/** Click Merchant API v2 auth: sha1(timestamp + secret_key) */
export async function clickAuthHeader(merchantUserId: string, secretKey: string) {
  const timestamp = Math.floor(Date.now() / 1000);
  const bytes = new TextEncoder().encode(`${timestamp}${secretKey}`);
  const buf = await crypto.subtle.digest("SHA-1", bytes);
  const digest = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${merchantUserId}:${digest}:${timestamp}`;
}

export function checkoutUrl(opts: {
  serviceId: string;
  merchantId: string;
  amount: number;
  transactionParam: string;
  returnUrl: string;
}) {
  const params: Record<string, string> = {
    service_id: opts.serviceId,
    merchant_id: opts.merchantId,
    amount: String(opts.amount),
    transaction_param: opts.transactionParam,
    return_url: opts.returnUrl,
  };

  const p = new URLSearchParams(params);
  return `https://my.click.uz/services/pay?${p.toString()}`;
}

/** Konfiguratsiya sog'lig'ini tekshirish — "yetkazib beruvchi ma'lumoti yetarli emas" xatosining sabablari */
export function validateClickConfig(env: ReturnType<typeof clickEnv>) {
  const issues: { level: "error" | "warn"; message: string }[] = [];
  const P = env.channel === "miniapp" ? "CLICK_MINIAPP_" : "CLICK_";
  if (!env.serviceId) issues.push({ level: "error", message: `${P}SERVICE_ID topilmadi` });
  else if (!/^\d+$/.test(env.serviceId)) issues.push({ level: "error", message: `${P}SERVICE_ID faqat raqamlardan iborat bo'lishi kerak` });
  if (!env.merchantId) issues.push({ level: "error", message: `${P}MERCHANT_ID topilmadi` });
  else if (!/^\d+$/.test(env.merchantId)) issues.push({ level: "error", message: `${P}MERCHANT_ID faqat raqamlardan iborat bo'lishi kerak` });
  if (!env.merchantUserId) issues.push({ level: "warn", message: `${P}MERCHANT_USER_ID yo'q — fiskalizatsiya (chek) ishlamaydi` });
  if (!env.secretKey) issues.push({ level: "error", message: `${P}SECRET_KEY topilmadi` });
  else if (env.secretKey.length < 8) issues.push({ level: "warn", message: `${P}SECRET_KEY juda qisqa — noto'g'ri nusxalangan bo'lishi mumkin` });
  return issues;
}

import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { NASIYA_SANDBOX_URL, NASIYA_TEST_PHONE, eligibleNasiyaBuyer, nasiyaWebview, sandboxProduct, sandboxTariff } from "../_shared/nasiya-sandbox.ts";

const input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("config") }).strict(),
  z.object({ action: z.literal("check") }).strict(),
  z.object({ action: z.literal("create"), amount: z.number().int().positive().max(100_000_000), category: z.number().int().positive(), unit_id: z.number().int().positive(), request_id: z.string().uuid() }).strict(),
]);
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "POST talab qilinadi" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) return json({ error: "Server sozlamalari mavjud emas" }, 503);
    const authorization = req.headers.get("Authorization") ?? "";
    if (!authorization.startsWith("Bearer ")) return json({ error: "Hisobga kiring" }, 401);
    const client = createClient(url, anonKey, { global: { headers: { Authorization: authorization } } });
    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError || !user) return json({ error: "Hisobga kiring" }, 401);
    const admin = createClient(url, serviceKey);
    const { data: isAdmin, error: roleError } = await admin.rpc("has_role", { _user_id: user.id, _role: "admin" });
    if (roleError || isAdmin !== true) return json({ error: "Faqat admin uchun" }, 403);
    const parsed = input.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "Sinov parametrlari noto‘g‘ri" }, 400);
    const body = parsed.data;
    const token = Deno.env.get("UZUM_NASIYA_API_TOKEN");
    if (body.action === "config") return json({ configured: Boolean(token), environment: "sandbox", server: NASIYA_SANDBOX_URL, phone: `+${NASIYA_TEST_PHONE}` });
    if (!token) return json({ error: "Nasiya tokeni sozlanmagan" }, 503);
    const call = async (path: string, payload: unknown) => {
      const res = await fetch(`${NASIYA_SANDBOX_URL}${path}`, { method: "POST", redirect: "error", signal: AbortSignal.timeout(25000), headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json().catch(() => null);
      // Never forward arbitrary provider errors/payloads: they may echo credentials.
      if (!res.ok || !data || data.status !== "success") return { ok: false as const, http_status: res.status, response_code: typeof data?.response_code === "number" ? data.response_code : null };
      return { ok: true as const, data: data.data };
    };
    const buyer = await call("/api/v1/buyers/check-status", { phone: NASIYA_TEST_PHONE });
    if (!buyer.ok) return json({ ok: false, stage: "buyer", ...buyer, error: "Bank test hisobini tekshirishni rad etdi. Token ruxsatini va test muhitini bank bilan tekshiring." });
    const detail = buyer.data && typeof buyer.data === "object" ? buyer.data : {};
    const buyerStatus = { ok: true, stage: "buyer", eligible: eligibleNasiyaBuyer(detail), buyer_status: typeof detail.status === "number" ? detail.status : null, has_limit: detail.has_limit === true, webview_url: nasiyaWebview(detail.webview) };
    if (body.action === "check") return json(buyerStatus);
    if (!buyerStatus.eligible) return json({ ...buyerStatus, ok: false, error: "Test hisobida shartnoma uchun tasdiq yoki limit yetishmaydi." });
    const product = sandboxProduct(body.amount, body.category, body.unit_id);
    const calculated = await call("/api/v1/orders/calculate", { user_id: detail.buyer_id, products: [{ product_id: product.product_id, price: product.price, amount: 1 }] });
    if (!calculated.ok) return json({ ...calculated, stage: "calculate", error: "Bank uch oylik hisob-kitobni qabul qilmadi." });
    const tariff = sandboxTariff(calculated.data, body.amount);
    if (!tariff) return json({ ok: false, stage: "calculate", error: "Bankda mavjud bo‘lib-to‘lash tarifi topilmadi." });
    const created = await call("/api/v1/orders", { user_id: detail.buyer_id, period: tariff.tariff, products: [product], callback: "https://admin.med1.uz/admin/payment-sandbox", ext_order_id: `MEDALL-SANDBOX-${body.request_id}` });
    if (!created.ok) return json({ ...created, stage: "create", error: "Bank test shartnomasini yaratishni rad etdi. Qayta yuborishdan oldin bankdagi buyurtmani tekshiring." });
    const contract = created.data?.paymart_client;
    const webview = nasiyaWebview(created.data?.webview_path ?? created.data?.webview ?? contract?.webview_path);
    return json({ ok: true, stage: "created", environment: "sandbox", request_id: body.request_id, order_id: typeof contract?.order === "number" ? contract.order : null, contract_id: typeof contract?.contract_id === "number" ? contract.contract_id : null, tariff: tariff.tariff, period_months: tariff.period_months, total: Number(tariff.total), webview_url: webview, warning: webview ? null : "Shartnoma yaratildi, lekin bankning tasdiqlash havolasi olinmadi. Qayta yaratmang; bankdagi shartnomani tekshiring." });
  } catch {
    return json({ ok: false, stage: "unknown", error: "Bank bilan aloqa yakunlanmadi. Shartnoma yaratilgan bo‘lishi mumkin; qayta yuborishdan oldin bankdagi buyurtmani tekshiring." });
  }
});
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import {
  NASIYA_SANDBOX_URL,
  NASIYA_TEST_PHONE,
  eligibleNasiyaBuyer,
  extractNasiyaConfirmResult,
  extractNasiyaContractStatus,
  extractNasiyaOrderIds,
  extractProviderError,
  nasiyaSandboxCallbackUrl,
  nasiyaWebview,
  parseNasiyaContractId,
  sandboxExtOrderId,
  sandboxProduct,
  sandboxTariff,
} from "../_shared/nasiya-sandbox.ts";
import { nasiyaPriceForPeriod, type NasiyaPeriodMonths } from "../_shared/nasiya-pricing.ts";

const contractIdSchema = z.union([z.number().int().positive(), z.string().regex(/^\d+$/)]);

const input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("config") }).strict(),
  z.object({ action: z.literal("check") }).strict(),
  z.object({
    action: z.literal("create"),
    amount: z.number().int().positive().max(100_000_000),
    period_months: z.union([z.literal(3), z.literal(6), z.literal(12)]).default(3),
    category: z.number().int().positive(),
    unit_id: z.number().int().positive(),
    request_id: z.string().uuid(),
    return_url: z.string().url().optional(),
  }).strict(),
  z.object({
    action: z.literal("check_status"),
    contract_id: contractIdSchema,
    autoconfirm: z.boolean().optional(),
  }).strict(),
  z.object({
    action: z.literal("confirm"),
    contract_id: contractIdSchema,
  }).strict(),
  z.object({
    action: z.literal("cancel"),
    contract_id: contractIdSchema,
  }).strict(),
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
      if (!res.ok || !data || data.status !== "success") {
        return {
          ok: false as const,
          http_status: res.status,
          response_code: typeof data?.response_code === "number" ? data.response_code : null,
          provider_detail: extractProviderError(data),
        };
      }
      return { ok: true as const, data: data.data, response_code: typeof data?.response_code === "number" ? data.response_code : null };
    };

    const confirmContract = async (contractId: number, autoconfirmTriggered: boolean) => {
      const confirmed = await call("/api/v1/contracts/confirm", { contract_id: contractId });
      if (!confirmed.ok) {
        if (confirmed.response_code === 4010) {
          return json({
            ok: true,
            stage: "confirmed",
            autoconfirm_triggered: autoconfirmTriggered,
            already_confirmed: true,
            contract_id: contractId,
            contract_status: 1,
            is_signed: true,
            client_act_pdf: null,
            response_code: 4010,
            warning: "Shartnoma allaqachon tasdiqlangan.",
          });
        }
        const errorMsg =
          confirmed.response_code === 4009
            ? "Shartnoma hali tasdiqlash holatida emas (mijoz WebView’da OTP kiritib imzolashi kerak)."
            : "Bank shartnomani tasdiqlashni rad etdi.";
        return json({ ...confirmed, stage: "confirm", autoconfirm_triggered: autoconfirmTriggered, contract_id: contractId, error: errorMsg });
      }
      const { client_act_pdf } = extractNasiyaConfirmResult(confirmed.data);
      return json({
        ok: true,
        stage: "confirmed",
        autoconfirm_triggered: autoconfirmTriggered,
        contract_id: contractId,
        contract_status: 1,
        is_signed: true,
        client_act_pdf,
        response_code: confirmed.response_code ?? 0,
      });
    };

    if (body.action === "check_status") {
      const contractId = parseNasiyaContractId(body.contract_id);
      if (!contractId) return json({ ok: false, stage: "status", error: "Shartnoma ID noto‘g‘ri" }, 400);
      const statusRes = await call("/api/v1/contracts/check-status", { contract_id: contractId });
      if (!statusRes.ok) return json({ ...statusRes, stage: "status", contract_id: contractId, error: "Shartnoma holatini tekshirib bo‘lmadi." });
      const info = extractNasiyaContractStatus(statusRes.data);
      if (body.autoconfirm === true && info.contract_status === 2) {
        return await confirmContract(contractId, true);
      }
      return json({
        ok: true,
        stage: "status",
        autoconfirm_triggered: false,
        contract_id: contractId,
        contract_status: info.contract_status,
        is_signed: info.is_signed,
        updated_at: info.updated_at,
        type: info.type,
      });
    }

    if (body.action === "confirm") {
      const contractId = parseNasiyaContractId(body.contract_id);
      if (!contractId) return json({ ok: false, stage: "confirm", error: "Shartnoma ID noto‘g‘ri" }, 400);
      return await confirmContract(contractId, false);
    }

    if (body.action === "cancel") {
      const contractId = parseNasiyaContractId(body.contract_id);
      if (!contractId) return json({ ok: false, stage: "cancel", error: "Shartnoma ID noto‘g‘ri" }, 400);
      const cancelled = await call("/api/v1/contracts/cancel", { contract_id: contractId });
      if (!cancelled.ok) {
        return json({
          ...cancelled,
          stage: "cancel",
          contract_id: contractId,
          error: "Bank shartnomani bekor qilishni rad etdi.",
        });
      }
      return json({
        ok: true,
        stage: "cancelled",
        contract_id: contractId,
        contract_status: 5,
        response_code: cancelled.response_code ?? 0,
      });
    }

    const buyer = await call("/api/v1/buyers/check-status", { phone: NASIYA_TEST_PHONE });
    if (!buyer.ok) return json({ ok: false, stage: "buyer", ...buyer, error: "Bank test hisobini tekshirishni rad etdi. Token ruxsatini va test muhitini bank bilan tekshiring." });
    const detail = buyer.data && typeof buyer.data === "object" ? buyer.data : {};
    const buyerStatus = { ok: true, stage: "buyer", eligible: eligibleNasiyaBuyer(detail), buyer_status: typeof detail.status === "number" ? detail.status : null, has_limit: detail.has_limit === true, webview_url: nasiyaWebview(detail.webview) };
    if (body.action === "check") return json(buyerStatus);
    if (!buyerStatus.eligible) return json({ ...buyerStatus, ok: false, error: "Test hisobida shartnoma uchun tasdiq yoki limit yetishmaydi." });
    const requestedPeriod: NasiyaPeriodMonths = body.period_months;
    let productPrice = nasiyaPriceForPeriod(body.amount, requestedPeriod);
    let product = sandboxProduct(productPrice, body.category, body.unit_id);
    const calculated = await call("/api/v1/orders/calculate", { user_id: detail.buyer_id, products: [{ product_id: product.product_id, price: product.price, amount: 1 }] });
    if (!calculated.ok) return json({ ...calculated, stage: "calculate", error: "Bank bo‘lib-to‘lash hisob-kitobini qabul qilmadi." });
    let tariff = sandboxTariff(calculated.data, productPrice, requestedPeriod);
    if (!tariff) return json({ ok: false, stage: "calculate", error: "Bankda mavjud bo‘lib-to‘lash tarifi topilmadi." });
    if (requestedPeriod === 3 && Number(tariff.period_months) !== 3) {
      const fallbackPeriod: NasiyaPeriodMonths = Number(tariff.period_months) === 12 ? 12 : 6;
      productPrice = nasiyaPriceForPeriod(body.amount, fallbackPeriod);
      product = sandboxProduct(productPrice, body.category, body.unit_id);
      const recalculated = await call("/api/v1/orders/calculate", { user_id: detail.buyer_id, products: [{ product_id: product.product_id, price: product.price, amount: 1 }] });
      if (!recalculated.ok) return json({ ...recalculated, stage: "calculate", error: "Bank muqobil muddat hisob-kitobini qabul qilmadi." });
      const fallbackTariff = sandboxTariff(recalculated.data, productPrice, fallbackPeriod);
      if (!fallbackTariff) return json({ ok: false, stage: "calculate", error: "Bankda mavjud bo‘lib-to‘lash tarifi topilmadi." });
      tariff = fallbackTariff;
    }
    const extOrderId = sandboxExtOrderId(body.request_id);
    const callbackUrl = nasiyaSandboxCallbackUrl(body.return_url, body.request_id);
    const created = await call("/api/v1/orders", { user_id: detail.buyer_id, period: tariff.tariff, products: [product], callback: callbackUrl, ext_order_id: extOrderId });
    if (!created.ok) return json({ ...created, stage: "create", error: "Bank test shartnomasini yaratishni rad etdi. Qayta yuborishdan oldin bankdagi buyurtmani tekshiring." });
    const contract = created.data?.paymart_client;
    const { contract_id, order_id } = extractNasiyaOrderIds(created.data);
    const webview = nasiyaWebview(created.data?.webview_path ?? created.data?.webview ?? contract?.webview_path);
    return json({ ok: true, stage: "created", environment: "sandbox", request_id: body.request_id, ext_order_id: extOrderId, order_id, contract_id, tariff: tariff.tariff, requested_period: requestedPeriod, period_months: tariff.period_months, sent_price: productPrice, total: Number(tariff.total), webview_url: webview, warning: webview ? null : "Shartnoma yaratildi, lekin bankning tasdiqlash havolasi olinmadi. Qayta yaratmang; bankdagi shartnomani tekshiring." });
  } catch {
    return json({ ok: false, stage: "unknown", error: "Bank bilan aloqa yakunlanmadi. Shartnoma yaratilgan bo‘lishi mumkin; qayta yuborishdan oldin bankdagi buyurtmani tekshiring." });
  }
});
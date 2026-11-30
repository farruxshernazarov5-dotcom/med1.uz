// Super Admin Uzum Bank Merchant API diagnostics & sandbox full-flow test runner
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const SANDBOX_ORDER_ID = "10000000-0000-4000-8000-000000000001";
const SANDBOX_SERVICE_ID = 10324;
const SANDBOX_AMOUNT_TIYIN = 1_000_000; // 10 000 UZS

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

interface StepResult {
  name: string;
  ok: boolean;
  httpStatus?: number;
  detail: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);

    const anon = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userRes } = await anon.auth.getUser();
    const userId = userRes?.user?.id;
    if (!userId) return json({ error: "Unauthorized" }, 401);

    const admin = createClient(supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: isAdmin } = await admin.rpc("has_role", { _user_id: userId, _role: "admin" });
    if (!isAdmin) return json({ error: "Forbidden — admin roli talab qilinadi" }, 403);

    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const action = String(body?.action ?? "healthcheck");
    const username = Deno.env.get("UZUM_BASIC_AUTH_USERNAME") ?? "";
    const password = Deno.env.get("UZUM_BASIC_AUTH_PASSWORD") ?? "";
    const directBase = `${supabaseUrl}/functions/v1/uzum-webhook`;

    if (action === "healthcheck") {
      const checks: StepResult[] = [];

      try {
        const badAuth = await fetch(`${directBase}/status`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Basic d3Jvbmc6d3Jvbmc=" },
          body: JSON.stringify({ serviceId: SANDBOX_SERVICE_ID, timestamp: Date.now(), transId: crypto.randomUUID() }),
        });
        const badData = await badAuth.json().catch(() => null);
        const ok = badAuth.status === 401 || (badAuth.status === 400 && String(badData?.errorCode ?? "") === "10001");
        checks.push({
          name: "direct:basic_auth_guard",
          ok,
          httpStatus: badAuth.status,
          detail: ok
            ? `uzum-webhook noto'g'ri Basic Auth ni rad etdi (${badAuth.status}${badData?.errorCode ? `, code=${badData.errorCode}` : ""})`
            : `Kutilmagan javob (${badAuth.status}): ${JSON.stringify(badData)}`,
        });
      } catch (e) {
        checks.push({ name: "direct:basic_auth_guard", ok: false, detail: String(e) });
      }

      try {
        const pBase = await fetch("https://pay.med1.uz/uzum", { method: "GET" });
        await pBase.text();
        const ok = [200, 400, 401, 405].includes(pBase.status);
        checks.push({
          name: "proxy:uzum",
          ok,
          httpStatus: pBase.status,
          detail: ok
            ? `pay.med1.uz/uzum javob berdi (${pBase.status})`
            : `pay.med1.uz/uzum ${pBase.status} qaytardi`,
        });
      } catch (e) {
        checks.push({ name: "proxy:uzum", ok: false, detail: String(e) });
      }

      try {
        const pSub = await fetch("https://pay.med1.uz/uzum/status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        });
        await pSub.text();
        const ok = pSub.status === 401 || pSub.status === 400;
        checks.push({
          name: "proxy:uzum_subpaths",
          ok,
          httpStatus: pSub.status,
          detail: ok
            ? `pay.med1.uz/uzum/status TAS-IX proksi faol (${pSub.status})`
            : `pay.med1.uz/uzum/status ${pSub.status} qaytardi — VPS'da fix-payme-now.sh ni ishga tushiring`,
        });
      } catch (e) {
        checks.push({ name: "proxy:uzum_subpaths", ok: false, detail: String(e) });
      }

      return json({
        ok: checks.every((c) => c.ok),
        auth_configured: Boolean(username && password),
        checks,
      });
    }

    if (action === "test_flow") {
      if (!username || !password) {
        return json({ ok: false, error: "UZUM_BASIC_AUTH_USERNAME / UZUM_BASIC_AUTH_PASSWORD sozlanmagan" }, 400);
      }

      await admin.rpc("reset_uzum_sandbox_test_orders", { _order_id: SANDBOX_ORDER_ID });

      const basic = `Basic ${btoa(`${username}:${password}`)}`;
      const transId = crypto.randomUUID();
      const post = async (endpoint: string, payload: Record<string, unknown>) => {
        const res = await fetch(`${directBase}/${endpoint}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: basic },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => null);
        return { status: res.status, data };
      };

      const steps: StepResult[] = [];

      const chk = await post("check", {
        serviceId: SANDBOX_SERVICE_ID,
        timestamp: Date.now(),
        params: { order_id: SANDBOX_ORDER_ID },
      });
      steps.push({
        name: "POST /check",
        ok: chk.status === 200 && chk.data?.status === "OK",
        httpStatus: chk.status,
        detail: chk.data?.status === "OK" ? "Buyurtma tasdiqlandi (OK)" : JSON.stringify(chk.data),
      });

      const crt = await post("create", {
        serviceId: SANDBOX_SERVICE_ID,
        timestamp: Date.now(),
        transId,
        params: { order_id: SANDBOX_ORDER_ID },
        amount: SANDBOX_AMOUNT_TIYIN,
      });
      steps.push({
        name: "POST /create",
        ok: crt.status === 200 && crt.data?.status === "CREATED",
        httpStatus: crt.status,
        detail: crt.data?.status === "CREATED" ? `Tranzaksiya yaratildi (${transId.slice(0, 8)}...)` : JSON.stringify(crt.data),
      });

      const st1 = await post("status", { serviceId: SANDBOX_SERVICE_ID, timestamp: Date.now(), transId });
      steps.push({
        name: "POST /status (CREATED)",
        ok: st1.status === 200 && st1.data?.status === "CREATED",
        httpStatus: st1.status,
        detail: `status=${st1.data?.status ?? "?"}`,
      });

      const cnf = await post("confirm", {
        serviceId: SANDBOX_SERVICE_ID,
        timestamp: Date.now(),
        transId,
        paymentSource: "UZCARD",
        phone: "998901234567",
      });
      steps.push({
        name: "POST /confirm",
        ok: cnf.status === 200 && cnf.data?.status === "CONFIRMED",
        httpStatus: cnf.status,
        detail: `status=${cnf.data?.status ?? "?"}`,
      });

      const rev = await post("reverse", { serviceId: SANDBOX_SERVICE_ID, timestamp: Date.now(), transId });
      steps.push({
        name: "POST /reverse",
        ok: rev.status === 200 && rev.data?.status === "REVERSED",
        httpStatus: rev.status,
        detail: `status=${rev.data?.status ?? "?"}`,
      });

      const st2 = await post("status", { serviceId: SANDBOX_SERVICE_ID, timestamp: Date.now(), transId });
      steps.push({
        name: "POST /status (REVERSED)",
        ok: st2.status === 200 && st2.data?.status === "REVERSED",
        httpStatus: st2.status,
        detail: `status=${st2.data?.status ?? "?"}`,
      });

      // Reset sandbox order back to pending for Uzum testers
      await admin.rpc("reset_uzum_sandbox_test_orders", { _order_id: SANDBOX_ORDER_ID });

      return json({
        ok: steps.every((s) => s.ok),
        order_id: SANDBOX_ORDER_ID,
        trans_id: transId,
        passed: steps.filter((s) => s.ok).length,
        total: steps.length,
        steps,
      });
    }

    return json({ error: "Noma'lum action" }, 400);
  } catch (err) {
    console.error("uzum-admin-diag error:", err instanceof Error ? err.message : String(err));
    return json({ error: err instanceof Error ? err.message : "Server xatolik" }, 500);
  }
});
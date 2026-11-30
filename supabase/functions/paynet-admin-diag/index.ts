// Super Admin Paynet UWS diagnostics & live JSON-RPC 2.0 test runner
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import {
  formatPaynetTimestamp,
  normalizeUzPhoneDigits,
  parsePositiveInt,
  PAYNET_DEFAULT_SERVICE_ID,
  PAYNET_DEFAULT_USERNAME,
} from "../_shared/paynet-uws.ts";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function configuredServiceId(): number {
  const raw = Deno.env.get("PAYNET_SERVICE_ID");
  const parsed = raw ? parsePositiveInt(raw) : null;
  return parsed ?? PAYNET_DEFAULT_SERVICE_ID;
}

interface StepResult {
  name: string;
  ok: boolean;
  httpStatus?: number;
  detail: string;
  response?: unknown;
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
    const action = String(body?.action ?? "config");
    const username = (Deno.env.get("PAYNET_BASIC_AUTH_USERNAME") ?? PAYNET_DEFAULT_USERNAME).trim();
    const password = Deno.env.get("PAYNET_BASIC_AUTH_PASSWORD") ?? "";
    const serviceId = configuredServiceId();
    const directUrl = `${supabaseUrl}/functions/v1/paynet-webhook`;
    const proxyUrl = "https://pay.med1.uz/paynet";

    if (action === "config") {
      const { data: recentTx } = await admin
        .from("paynet_transactions")
        .select("provider_trn_id,transaction_id,service_id,phone,amount_uzs,state,performed_at,cancelled_at")
        .order("performed_at", { ascending: false })
        .limit(20);

      return json({
        ok: Boolean(username && password),
        config: {
          username,
          service_id: serviceId,
          password_configured: Boolean(password),
          direct_url: directUrl,
          proxy_url: proxyUrl,
        },
        transactions: recentTx ?? [],
      });
    }

    const basicHeader = password ? `Basic ${btoa(`${username}:${password}`)}` : "";
    const callRpc = async (url: string, rpcBody: unknown, auth = basicHeader) => {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (auth) headers.Authorization = auth;
      const res = await fetch(url, { method: "POST", headers, body: JSON.stringify(rpcBody) });
      const parsed = await res.json().catch(() => null);
      return { status: res.status, data: parsed };
    };

    if (action === "healthcheck") {
      const checks: StepResult[] = [];

      try {
        const getRes = await fetch(directUrl, { method: "GET" });
        const getData = await getRes.json().catch(() => null);
        const ok = getRes.status === 200 && getData?.error?.code === -32300;
        checks.push({
          name: "direct:get_guard",
          ok,
          httpStatus: getRes.status,
          detail: ok ? "GET so'roviga JSON-RPC -32300 qaytardi" : `Kutilmagan javob (${getRes.status})`,
        });
      } catch (e) {
        checks.push({ name: "direct:get_guard", ok: false, detail: String(e) });
      }

      try {
        const bad = await callRpc(directUrl, { jsonrpc: "2.0", id: 1, method: "GetStatement", params: { serviceId } }, "Basic d3Jvbmc6d3Jvbmc=");
        const ok = bad.status === 401 && bad.data?.error?.code === 412;
        checks.push({
          name: "direct:basic_auth_guard",
          ok,
          httpStatus: bad.status,
          detail: ok ? "Noto'g'ri Basic Auth 401/412 bilan rad etildi" : `Kutilmagan javob (${bad.status})`,
        });
      } catch (e) {
        checks.push({ name: "direct:basic_auth_guard", ok: false, detail: String(e) });
      }

      if (password) {
        try {
          const now = new Date();
          const from = formatPaynetTimestamp(new Date(now.getTime() - 60 * 60 * 1000));
          const to = formatPaynetTimestamp(now);
          const stmt = await callRpc(directUrl, {
            jsonrpc: "2.0",
            id: 2,
            method: "GetStatement",
            params: { serviceId, dateFrom: from, dateTo: to },
          });
          const ok = stmt.status === 200 && Array.isArray(stmt.data?.result?.statements);
          checks.push({
            name: "direct:authenticated_statement",
            ok,
            httpStatus: stmt.status,
            detail: ok
              ? `GetStatement muvaffaqiyatli (${stmt.data.result.statements.length} ta yozuv)`
              : `Xatolik: ${JSON.stringify(stmt.data?.error ?? stmt.data)}`,
          });
        } catch (e) {
          checks.push({ name: "direct:authenticated_statement", ok: false, detail: String(e) });
        }
      } else {
        checks.push({ name: "direct:authenticated_statement", ok: false, detail: "PAYNET_BASIC_AUTH_PASSWORD sozlanmagan" });
      }

      try {
        const proxyRes = await fetch(proxyUrl, { method: "GET" });
        const proxyTxt = (await proxyRes.text()).slice(0, 200);
        const ok = proxyRes.status === 200 && proxyTxt.includes("-32300");
        checks.push({
          name: "proxy:paynet",
          ok,
          httpStatus: proxyRes.status,
          detail: ok
            ? "pay.med1.uz/paynet TAS-IX proksi to'g'ri ishlamoqda"
            : `pay.med1.uz/paynet ${proxyRes.status} qaytardi — VPS'da fix-payme-now.sh ni ishga tushiring`,
        });
      } catch (e) {
        checks.push({ name: "proxy:paynet", ok: false, detail: String(e) });
      }

      return json({ ok: checks.every((c) => c.ok), checks });
    }

    if (action === "test_flow") {
      if (!password) return json({ ok: false, error: "PAYNET_BASIC_AUTH_PASSWORD sozlanmagan" }, 400);

      let phoneDigits = normalizeUzPhoneDigits(body?.phone);
      if (!phoneDigits) {
        const { data: myProfile } = await admin.from("profiles").select("phone").eq("user_id", userId).maybeSingle();
        phoneDigits = normalizeUzPhoneDigits(myProfile?.phone);
      }
      if (!phoneDigits) {
        const { data: anyProfile } = await admin
          .from("profiles")
          .select("phone")
          .not("phone", "is", null)
          .limit(20);
        for (const row of anyProfile ?? []) {
          const normalized = normalizeUzPhoneDigits(row.phone);
          if (normalized) {
            phoneDigits = normalized;
            break;
          }
        }
      }
      if (!phoneDigits) {
        return json({ ok: false, error: "Test uchun telefon raqami topilmadi. Telefon raqamini kiriting." }, 400);
      }

      const steps: StepResult[] = [];
      const testTxId = Math.floor(Date.now() / 1000) * 1000 + Math.floor(Math.random() * 900 + 100);
      const testAmountTiyin = 100_000; // 1 000 UZS
      let rpcSeq = 1;

      // 1. GetInformation (valid phone)
      const info = await callRpc(directUrl, {
        jsonrpc: "2.0",
        id: rpcSeq++,
        method: "GetInformation",
        params: { serviceId, fields: { phone: phoneDigits } },
      });
      steps.push({
        name: "GetInformation (mavjud hisob)",
        ok: info.status === 200 && info.data?.result?.status === "0" && info.data?.result?.fields?.phone === phoneDigits,
        httpStatus: info.status,
        detail: info.data?.result
          ? `Topildi: ${info.data.result.fields?.name || "—"}, balans: ${info.data.result.fields?.balance} so'm`
          : `Xato: ${info.data?.error?.code} ${info.data?.error?.message}`,
        response: info.data,
      });

      // 2. GetInformation (wrong serviceId -> 305)
      const wrongSvc = await callRpc(directUrl, {
        jsonrpc: "2.0",
        id: rpcSeq++,
        method: "GetInformation",
        params: { serviceId: 999999, fields: { phone: phoneDigits } },
      });
      steps.push({
        name: "GetInformation (noto'g'ri serviceId -> 305)",
        ok: wrongSvc.status === 200 && wrongSvc.data?.error?.code === 305,
        httpStatus: wrongSvc.status,
        detail: `Kod: ${wrongSvc.data?.error?.code} — ${wrongSvc.data?.error?.message}`,
      });

      // 3. GetInformation (invalid phone -> 401)
      const badPhone = await callRpc(directUrl, {
        jsonrpc: "2.0",
        id: rpcSeq++,
        method: "GetInformation",
        params: { serviceId, fields: { phone: "123" } },
      });
      steps.push({
        name: "GetInformation (noto'g'ri telefon -> 401)",
        ok: badPhone.status === 200 && badPhone.data?.error?.code === 401,
        httpStatus: badPhone.status,
        detail: `Kod: ${badPhone.data?.error?.code} — ${badPhone.data?.error?.message}`,
      });

      // 4. PerformTransaction (1 000 so'm = 100 000 tiyin)
      const perf = await callRpc(directUrl, {
        jsonrpc: "2.0",
        id: rpcSeq++,
        method: "PerformTransaction",
        params: {
          serviceId,
          transactionId: testTxId,
          amount: testAmountTiyin,
          fields: { phone: phoneDigits },
        },
      });
      const perfOk = perf.status === 200 && Number(perf.data?.result?.providerTrnId) > 0;
      steps.push({
        name: "PerformTransaction (+1 000 so'm)",
        ok: perfOk,
        httpStatus: perf.status,
        detail: perfOk
          ? `providerTrnId=${perf.data.result.providerTrnId}, txId=${testTxId}`
          : `Xato: ${perf.data?.error?.code} ${perf.data?.error?.message}`,
        response: perf.data,
      });

      // 5. PerformTransaction duplicate -> 201
      const dup = await callRpc(directUrl, {
        jsonrpc: "2.0",
        id: rpcSeq++,
        method: "PerformTransaction",
        params: {
          serviceId,
          transactionId: testTxId,
          amount: testAmountTiyin,
          fields: { phone: phoneDigits },
        },
      });
      steps.push({
        name: "PerformTransaction (takroriy -> 201)",
        ok: dup.status === 200 && dup.data?.error?.code === 201,
        httpStatus: dup.status,
        detail: `Kod: ${dup.data?.error?.code} — ${dup.data?.error?.message}`,
      });

      // 6. CheckTransaction (state=1)
      const chk1 = await callRpc(directUrl, {
        jsonrpc: "2.0",
        id: rpcSeq++,
        method: "CheckTransaction",
        params: { serviceId, transactionId: testTxId },
      });
      steps.push({
        name: "CheckTransaction (faol holat = 1)",
        ok: chk1.status === 200 && chk1.data?.result?.transactionState === 1,
        httpStatus: chk1.status,
        detail: chk1.data?.result
          ? `state=${chk1.data.result.transactionState}, providerTrnId=${chk1.data.result.providerTrnId}`
          : `Xato: ${chk1.data?.error?.code} ${chk1.data?.error?.message}`,
      });

      // 7. GetStatement (contains testTxId)
      const now = new Date();
      const stmt = await callRpc(directUrl, {
        jsonrpc: "2.0",
        id: rpcSeq++,
        method: "GetStatement",
        params: {
          serviceId,
          dateFrom: formatPaynetTimestamp(new Date(now.getTime() - 15 * 60 * 1000)),
          dateTo: formatPaynetTimestamp(new Date(now.getTime() + 15 * 60 * 1000)),
        },
      });
      const stmts = Array.isArray(stmt.data?.result?.statements) ? stmt.data.result.statements : [];
      const foundInStmt = stmts.some((s: any) => Number(s.transactionId) === testTxId && Number(s.amount) === testAmountTiyin);
      steps.push({
        name: "GetStatement (reestrda ko'rinishi)",
        ok: stmt.status === 200 && foundInStmt,
        httpStatus: stmt.status,
        detail: foundInStmt
          ? `Test tranzaksiya ${testTxId} reestrda topildi (jami ${stmts.length} ta)`
          : `Test tranzaksiya reestrda topilmadi (jami ${stmts.length} ta)`,
      });

      // 8. CancelTransaction (reverts +1 000 so'm back to original balance)
      const cancel = await callRpc(directUrl, {
        jsonrpc: "2.0",
        id: rpcSeq++,
        method: "CancelTransaction",
        params: { serviceId, transactionId: testTxId },
      });
      steps.push({
        name: "CancelTransaction (-1 000 so'm qaytarish)",
        ok: cancel.status === 200 && cancel.data?.result?.transactionState === 2,
        httpStatus: cancel.status,
        detail: cancel.data?.result
          ? `Bekor qilindi, state=${cancel.data.result.transactionState}`
          : `Xato: ${cancel.data?.error?.code} ${cancel.data?.error?.message}`,
      });

      // 9. CancelTransaction duplicate -> 202
      const cancelDup = await callRpc(directUrl, {
        jsonrpc: "2.0",
        id: rpcSeq++,
        method: "CancelTransaction",
        params: { serviceId, transactionId: testTxId },
      });
      steps.push({
        name: "CancelTransaction (qayta bekor -> 202)",
        ok: cancelDup.status === 200 && cancelDup.data?.error?.code === 202,
        httpStatus: cancelDup.status,
        detail: `Kod: ${cancelDup.data?.error?.code} — ${cancelDup.data?.error?.message}`,
      });

      // 10. CheckTransaction (state=2)
      const chk2 = await callRpc(directUrl, {
        jsonrpc: "2.0",
        id: rpcSeq++,
        method: "CheckTransaction",
        params: { serviceId, transactionId: testTxId },
      });
      steps.push({
        name: "CheckTransaction (bekor qilingan holat = 2)",
        ok: chk2.status === 200 && chk2.data?.result?.transactionState === 2,
        httpStatus: chk2.status,
        detail: chk2.data?.result
          ? `state=${chk2.data.result.transactionState}`
          : `Xato: ${chk2.data?.error?.code} ${chk2.data?.error?.message}`,
      });

      return json({
        ok: steps.every((s) => s.ok),
        phone: phoneDigits,
        transaction_id: testTxId,
        passed: steps.filter((s) => s.ok).length,
        total: steps.length,
        steps,
      });
    }

    // Interaktiv JSON-RPC 2.0 test so'rovi yuborish (bitta metod)
    if (action === "rpc") {
      if (!password) return json({ ok: false, error: "PAYNET_BASIC_AUTH_PASSWORD sozlanmagan" }, 400);

      const method = String(body?.method ?? "");
      const allowedMethods = [
        "GetInformation",
        "PerformTransaction",
        "CheckTransaction",
        "CancelTransaction",
        "GetStatement",
      ];
      if (!allowedMethods.includes(method)) {
        return json({ ok: false, error: `Noto'g'ri metod: ${method}` }, 400);
      }

      const target = String(body?.target ?? "proxy") === "direct" ? "direct" : "proxy";
      const targetUrl = target === "direct" ? directUrl : proxyUrl;
      const rpcId = Date.now();
      let params: Record<string, unknown> = { serviceId };
      let usedTxId: number | null = null;

      if (method === "GetInformation") {
        const phoneDigits = normalizeUzPhoneDigits(body?.phone);
        if (!phoneDigits) {
          return json({ ok: false, error: "Telefon raqamini +998XXXXXXXXX formatida kiriting" }, 400);
        }
        params = { serviceId, fields: { phone: phoneDigits } };
      } else if (method === "PerformTransaction") {
        const phoneDigits = normalizeUzPhoneDigits(body?.phone);
        if (!phoneDigits) {
          return json({ ok: false, error: "Telefon raqamini +998XXXXXXXXX formatida kiriting" }, 400);
        }
        const amountUzs = Number(body?.amount_uzs);
        if (!Number.isFinite(amountUzs) || amountUzs < 100 || amountUzs > 100_000_000) {
          return json({ ok: false, error: "Summa 100 dan 100 000 000 so'mgacha bo'lishi kerak" }, 400);
        }
        const parsedTx = body?.transaction_id ? parsePositiveInt(body.transaction_id) : null;
        usedTxId = parsedTx ?? (Math.floor(Date.now() / 1000) * 1000 + Math.floor(Math.random() * 900 + 100));
        params = {
          serviceId,
          transactionId: usedTxId,
          amount: Math.round(amountUzs * 100),
          fields: { phone: phoneDigits },
        };
      } else if (method === "CheckTransaction" || method === "CancelTransaction") {
        const parsedTx = parsePositiveInt(body?.transaction_id);
        if (!parsedTx) {
          return json({ ok: false, error: "Tranzaksiya ID (musbat butun son) kiriting" }, 400);
        }
        usedTxId = parsedTx;
        params = { serviceId, transactionId: parsedTx };
      } else if (method === "GetStatement") {
        const minutesBack = Math.min(Math.max(Number(body?.minutes_back ?? 1440) || 1440, 5), 43200);
        const now = new Date();
        params = {
          serviceId,
          dateFrom: formatPaynetTimestamp(new Date(now.getTime() - minutesBack * 60 * 1000)),
          dateTo: formatPaynetTimestamp(new Date(now.getTime() + 5 * 60 * 1000)),
        };
      }

      const rpcRequest = { jsonrpc: "2.0", id: rpcId, method, params };
      const res = await callRpc(targetUrl, rpcRequest);
      const rpcOk = res.status === 200 && Boolean(res.data?.result) && !res.data?.error;

      return json({
        ok: rpcOk,
        status: res.status,
        target,
        target_url: targetUrl,
        method,
        transaction_id: usedTxId,
        request: rpcRequest,
        response: res.data,
      });
    }

    return json({ error: "Noma'lum action" }, 400);
  } catch (err) {
    console.error("paynet-admin-diag error:", err instanceof Error ? err.message : String(err));
    return json({ error: err instanceof Error ? err.message : "Server xatolik" }, 500);
  }
});
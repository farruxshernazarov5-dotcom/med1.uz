import { resolvePackagePrice, safeReturnUrl } from "../_shared/payment-guard.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { checkoutUrl, CLICK_TEST_AMOUNT, CLICK_TEST_PURPOSE, clickEnv, miniAppReturnUrl, validateClickConfig } from "../_shared/click.ts";
import { requireSubscriptionContract } from "../_shared/subscription-contract.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabaseAuth = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace("Bearer ", "");
    const { data: claims, error: claimsErr } = await supabaseAuth.auth.getClaims(token);
    if (claimsErr || !claims?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claims.claims.sub as string;

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return new Response(JSON.stringify({ error: "So'rov formati noto'g'ri" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const rawAmount = Number(body?.amount);
    const purpose = String(body?.purpose || "ai_subscription");
    const reference_id = body?.reference_id ? String(body.reference_id) : null;
    const return_url = safeReturnUrl(body?.return_url);

    if (!rawAmount || rawAmount <= 0 || rawAmount > 100000000) {
      return new Response(JSON.stringify({ error: "Noto'g'ri summa" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!return_url) {
      return new Response(JSON.stringify({ error: "Qaytish manzili ruxsat etilmagan" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const channel = body?.channel === "miniapp" ? "miniapp" : "web";
    const click = clickEnv(channel);
    const configErrors = validateClickConfig(click).filter((issue) => issue.level === "error");
    if (configErrors.length > 0) {
      console.error("click-create-invoice configuration error", configErrors.map((issue) => issue.message));
      return new Response(JSON.stringify({ error: "Click konfiguratsiyasi to'liq emas" }), {
        status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const contractGate = await requireSubscriptionContract(admin, userId, purpose);
    if (!contractGate.allowed) {
      return new Response(JSON.stringify({ error: "Pullik obunadan oldin elektron shartnomani imzolash shart", code: "CONTRACT_REQUIRED", contract_slug: contractGate.slug }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // The Click test service is MiniApp-only, has one server-set price and is never tied to a package.
    const isClickTest = purpose === CLICK_TEST_PURPOSE;
    if (isClickTest && channel !== "miniapp") {
      return new Response(JSON.stringify({ error: "Sinov xizmati faqat Click MiniApp uchun" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const packageCode = !isClickTest && body?.package_code ? String(body.package_code) : null;
    const priced = isClickTest
      ? { ok: true as const, amount: CLICK_TEST_AMOUNT, packageId: null }
      : await resolvePackagePrice(admin, packageCode, rawAmount);
    if (!priced.ok) {
      return new Response(JSON.stringify({ error: priced.error }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    let amount = priced.amount;
    if (purpose === "doctor_appointment") {
      const { data: appt } = reference_id && /^[0-9a-f-]{36}$/i.test(reference_id)
        ? await admin.from("doctor_ext_appointments").select("patient_id, price, payment_status").eq("id", reference_id).maybeSingle()
        : { data: null };
      const apptPrice = Number(appt?.price);
      if (!appt || appt.patient_id !== userId || !(apptPrice > 0) || appt.payment_status === "paid") {
        return new Response(JSON.stringify({ error: "Qabul topilmadi yoki to'lab bo'lmaydi" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      amount = apptPrice;
    }
    const pkg = priced.packageId ? { id: priced.packageId } : null;

    const since = new Date(Date.now() - 30 * 60 * 1000).toISOString();
    const { data: reuse } = await admin
      .from("platform_payments")
      .select("id")
      .eq("user_id", userId)
      .eq("provider", "click")
      .eq("purpose", purpose)
      .eq("metadata->>click_channel", channel)
      .eq("amount", amount)
      .eq("status", "pending")
      .is("provider_transaction_id", null)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    let payment = reuse as { id: string } | null;
    if (!payment) {
      const { data: created, error: payErr } = await admin
        .from("platform_payments")
        .insert({
          user_id: userId,
          provider: "click",
          amount,
          purpose,
          reference_id,
          package_id: pkg?.id ?? null,
          status: "pending",
          metadata: {
            return_url,
            click_channel: channel,
            contract_id: body?.contract_id ? String(body.contract_id) : contractGate.contractId,
            package_code: packageCode,
            org_id: body?.org_id ? String(body.org_id) : undefined,
            org_type: body?.org_type ? String(body.org_type) : undefined,
            org_name: body?.org_name ? String(body.org_name) : undefined,
          },
        })
        .select("id")
        .single();
      if (payErr) throw payErr;
      payment = created;
    } else if (pkg?.id) {
      await admin.from("platform_payments").update({ package_id: pkg.id }).eq("id", payment.id);
    }
    if (!payment) throw new Error("payment_create_failed");

    // return_url ga payment_id qo'shamiz — success sahifasi polling qilishi uchun
    const returnWithId = (() => {
      try {
        const u = new URL(return_url);
        u.searchParams.set("payment_id", payment.id);
        u.searchParams.set("provider", "click");
        return u.toString();
      } catch {
        const sep = return_url.includes("?") ? "&" : "?";
        return `${return_url}${sep}payment_id=${payment.id}&provider=click`;
      }
    })();

    // Public identifiers only; the MiniApp ID is issued in Click One and is not a secret.
    const rawMid = (Deno.env.get("CLICK_MINIAPP_ID") ?? "").trim();
    const mid = /^[A-Za-z0-9_-]{1,64}$/.test(rawMid) ? rawMid : null;
    const entryUrl = (Deno.env.get("CLICK_MINIAPP_ENTRY_URL") ?? "").trim() || `${supabaseUrl}/functions/v1/click-miniapp-entry`;

    // MiniApp invoices carry the complete return link from the server, so paying does not depend on the browser handshake.
    const checkout_url = checkoutUrl({
      serviceId: click.serviceId,
      merchantId: click.merchantId,
      amount,
      transactionParam: payment.id,
      miniApp: channel === "miniapp",
      returnUrl: channel === "miniapp"
        ? miniAppReturnUrl({ entryUrl, path: new URL(return_url).pathname, paymentId: payment.id, mid })
        : returnWithId,
    });
    const miniapp = channel === "miniapp" ? { service_id: click.serviceId, mid } : undefined;

    return new Response(JSON.stringify({ ok: true, payment, checkout_url, amount, miniapp }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("click-create-invoice error:", err);
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : "Server xatolik" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

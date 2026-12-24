import { isTrustedCaller } from "../_shared/trusted-caller.ts";
/**
 * partner-track — logs HAMBI/UNITEL Web-View visits and conversions.
 *
 * Events:
 *  - visit:      record landing in partner_visits
 *  - conversion: record signup/subscription/payment in partner_conversions
 *                and auto-calculate revshare based on partner_sources.revshare_percent
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const hash = async (s: string) => {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const body = await req.json();
    const { event, source_slug } = body ?? {};
    if (!event || !source_slug) {
      return new Response(JSON.stringify({ error: "event and source_slug required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Validate partner exists & active
    const { data: partner } = await supabase
      .from("partner_sources")
      .select("slug,revshare_percent,is_active")
      .eq("slug", source_slug)
      .maybeSingle();

    if (!partner || !partner.is_active) {
      return new Response(JSON.stringify({ error: "unknown or inactive partner" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "0.0.0.0";
    const ip_hash = await hash(ip);

    if (event === "visit") {
      let visitUser: string | null = null;
      const vtok = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      if (vtok) {
        const { data: vu } = await supabase.auth.getUser(vtok).catch(() => ({ data: null } as any));
        visitUser = vu?.user?.id || null;
      }
      const { data, error } = await supabase
        .from("partner_visits")
        .insert({
          source_slug,
          session_id: body.session_id ?? null,
          user_id: visitUser,
          landing_path: body.landing_path ?? null,
          referrer: body.referrer ?? null,
          user_agent: body.user_agent ?? null,
          ip_hash,
          utm: body.utm ?? {},
        })
        .select("id")
        .single();

      if (error) throw error;
      return new Response(JSON.stringify({ ok: true, visit_id: data.id }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (event === "conversion") {
      // SECURITY: identity comes from the caller's session; only trusted server
      // callers (service role) may record monetary amounts or other users.
      const trusted = await isTrustedCaller(req);
      let callerId: string | null = null;
      const tok = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      if (tok) {
        const { data: u } = await supabase.auth.getUser(tok).catch(() => ({ data: null } as any));
        callerId = u?.user?.id || null;
      }
      if (!trusted && !callerId) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (!trusted) {
        body.user_id = callerId;
        body.amount = 0;
      }
      // Find latest visit by session for attribution
      let visit_id: string | null = null;
      if (body.session_id) {
        let vq = supabase
          .from("partner_visits")
          .select("id")
          .eq("source_slug", source_slug)
          .eq("session_id", String(body.session_id).slice(0, 128));
        // Untrusted callers may only attach a visit that is anonymous or their own.
        if (!trusted && callerId) vq = vq.or(`user_id.is.null,user_id.eq.${callerId}`);
        const { data: v } = await vq.order("created_at", { ascending: false }).limit(1).maybeSingle();
        visit_id = v?.id ?? null;
      }

      const amount = Number(body.amount ?? 0);
      const revshare_amount = +(amount * (Number(partner.revshare_percent ?? 0) / 100)).toFixed(2);

      const { data, error } = await supabase
        .from("partner_conversions")
        .insert({
          source_slug,
          visit_id,
          user_id: body.user_id ?? null,
          conversion_type: body.conversion_type ?? "signup",
          module: body.module ?? null,
          tier: body.tier ?? null,
          amount,
          currency: body.currency ?? "UZS",
          revshare_amount,
          status: amount > 0 ? "confirmed" : "pending",
          meta: body.meta ?? {},
        })
        .select("id")
        .single();

      if (error) throw error;
      return new Response(JSON.stringify({ ok: true, conversion_id: data.id, revshare_amount }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "unknown event" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String((e as Error).message ?? e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

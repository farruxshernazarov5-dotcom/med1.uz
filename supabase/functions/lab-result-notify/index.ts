import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const GATEWAY_URL = "https://connector-gateway.lovable.dev/telegram";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Require authenticated caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!;
    const authClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
    const { data: userData } = await authClient.auth.getUser();
    if (!userData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const TELEGRAM_API_KEY = Deno.env.get("TELEGRAM_API_KEY");
    if (!TELEGRAM_API_KEY) throw new Error("TELEGRAM_API_KEY is not configured");

    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { lab_result_id, patient_id, channels, email_data } = await req.json();

    if (!lab_result_id && !patient_id) {
      throw new Error("lab_result_id or patient_id is required");
    }
    // The reference must be a real record ID; free text is never forwarded to patients.
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (lab_result_id != null && (typeof lab_result_id !== "string" || !UUID_RE.test(lab_result_id))) {
      return new Response(JSON.stringify({ error: "Invalid lab_result_id" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    if (patient_id != null && (typeof patient_id !== "string" || !UUID_RE.test(patient_id))) {
      return new Response(JSON.stringify({ error: "Invalid patient_id" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // SECURITY: caller must be the patient themselves, OR an admin/clinic/diagnostics role.
    // Otherwise any authenticated user could spam fake "lab results ready" Telegram messages.
    const callerId = userData.user.id;
    if (patient_id && patient_id !== callerId) {
      const { data: rolesRows } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", callerId);
      const allowedRoles = new Set(["admin", "clinic", "diagnostics", "doctor"]);
      const roleSet = new Set((rolesRows || []).map((r: any) => r.role));
      let isAllowed = roleSet.has("admin");
      if (!isAllowed && [...roleSet].some((r) => allowedRoles.has(r as string))) {
        // Must have a real care relationship with this patient.
        const [{ data: myClinics }, { data: myDoctors }] = await Promise.all([
          supabase.from("registered_clinics").select("id").eq("owner_id", callerId),
          supabase.from("doctors").select("id").eq("user_id", callerId),
        ]);
        const cIds = (myClinics || []).map((c: any) => c.id);
        const dIds = (myDoctors || []).map((d: any) => d.id);
        const ors = [cIds.length ? `clinic_id.in.(${cIds.join(",")})` : "", dIds.length ? `doctor_id.in.(${dIds.join(",")})` : ""].filter(Boolean).join(",");
        if (ors) {
          const { data: appt } = await supabase.from("appointments").select("id")
            .eq("patient_id", patient_id).or(ors).limit(1);
          isAllowed = (appt || []).length > 0;
        }
      }
      if (!isAllowed) {
        return new Response(JSON.stringify({ error: "Forbidden" }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const activeChannels = channels || ["telegram", "email"];
    const results: Record<string, { success: boolean; error?: string }> = {};

    // === TELEGRAM via profiles (for patient dashboard users) ===
    if (activeChannels.includes("telegram") && patient_id) {
      try {
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name, phone, telegram_chat_id")
          .eq("user_id", patient_id)
          .maybeSingle();

        let chatId = profile?.telegram_chat_id;

        // Fallback: check telegram_otp by phone
        if (!chatId && profile?.phone) {
          const { data: otpRecord } = await supabase
            .from("telegram_otp")
            .select("chat_id")
            .eq("phone", profile.phone)
            .maybeSingle();
          chatId = otpRecord?.chat_id;
        }

        if (chatId) {
          const message = `🧾 <b>ANALIZ NATIJASI TAYYOR</b>\n\n` +
            `👤 <b>Bemor:</b> ${esc(profile?.full_name || "")}\n` +
            `📅 <b>Sana:</b> ${new Date().toISOString().slice(0, 10)}\n\n` +
            `🔗 <b>Natijani ko'rish:</b> https://med1-uz.lovable.app/dashboard\n\n` +
            `⚠️ <i>Bu xabar avtomatik yuborilgan.</i>`;

          const res = await fetch(`${GATEWAY_URL}/sendMessage`, {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${LOVABLE_API_KEY}`,
              "X-Connection-Api-Key": TELEGRAM_API_KEY,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ chat_id: chatId, text: message, parse_mode: "HTML" }),
          });
          const data = await res.json();
          results.telegram = { success: res.ok };
          if (!res.ok) results.telegram.error = JSON.stringify(data);
        } else {
          results.telegram = { success: false, error: "No telegram chat_id found" };
        }
      } catch (e) {
        results.telegram = { success: false, error: e instanceof Error ? e.message : String(e) };
      }
    }

    // === EMAIL via transactional email system ===
    // SECURITY: recipient is always the patient's own account email (server-resolved),
    // never a caller-supplied address.
    let patientEmail: string | null = null;
    let emailPatientName = "";
    if (activeChannels.includes("email") && email_data) {
      const targetId = patient_id || callerId;
      const { data: target } = await supabase.auth.admin.getUserById(targetId);
      const em = target?.user?.email || "";
      if (em && !em.endsWith("@phone.med1.uz")) patientEmail = em;
      const { data: p } = await supabase.from("profiles").select("full_name").eq("user_id", targetId).maybeSingle();
      emailPatientName = String(p?.full_name || "").slice(0, 120);
    }
    if (activeChannels.includes("email") && patientEmail) {
      try {
        const { error } = await supabase.functions.invoke("send-app-email", {
          body: {
            templateName: "lab-result-notification",
            recipientEmail: patientEmail,
            idempotencyKey: `lab-result-${lab_result_id}-${Date.now()}`,
            // SECURITY: never forward caller-supplied content; use server-resolved data only.
            templateData: {
              patientName: emailPatientName,
              date: new Date().toISOString().slice(0, 10),
            },
          },
        });
        if (error) throw error;
        results.email = { success: true };
      } catch (e) {
        results.email = { success: false, error: e instanceof Error ? e.message : String(e) };
      }
    }

    // Notify admin
    const ADMIN_CHAT_ID = Deno.env.get("TELEGRAM_ADMIN_CHAT_ID") || "1826388740";
    const adminMsg = `📊 <b>ANALIZ NATIJASI YUBORILDI</b>\n\n` +
      `🧪 <b>Analiz ID:</b> ${esc(lab_result_id)}\n` +
      `📡 <b>Kanallar:</b> ${activeChannels.join(", ")}\n` +
      `✅ <b>Natija:</b> ${JSON.stringify(results)}\n\n📅 ${new Date().toISOString().slice(0, 16).replace("T", " ")}`;

    await fetch(`${GATEWAY_URL}/sendMessage`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${LOVABLE_API_KEY}`,
        "X-Connection-Api-Key": TELEGRAM_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ chat_id: ADMIN_CHAT_ID, text: adminMsg, parse_mode: "HTML" }),
    });

    return new Response(JSON.stringify({ success: true, channels: results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Lab notify error:", e instanceof Error ? e.message : String(e));
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function esc(text: string): string {
  if (!text) return "—";
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

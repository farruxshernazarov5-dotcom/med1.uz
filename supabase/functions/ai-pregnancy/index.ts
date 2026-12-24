import { sanitizeChatMessages } from "../_shared/sanitize-messages.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { enforceAiAccess } from "../_shared/ai-access.ts";
import { instrumentStream, instrumentError, statusFromHttp } from "../_shared/ai-instrument.ts";
import { languageInstruction, resolveResponseLang } from "../_shared/lang.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-med1-channel, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `Sen Med1.uz platformasining AI Homiladorlik Assistentisan. Sening vazifang homilador ayollarga haftalik ma'lumotlar, tibbiy tavsiyalar va sog'liq nazoratida yordam berish.

ASOSIY QOIDALAR:
1. Har doim foydalanuvchining so'nggi xabari tilida javob ber
2. Ilmiy asoslangan, ishonchli ma'lumotlar ber
3. Har bir javob oxirida tibbiy ogohlantirish qo'sh
4. Xavfli simptomlar bo'lsa DARHOL shifokorga murojaat qilishni tavsiya qil
5. Homiladorlik haftasiga qarab aniq tavsiyalar ber

XAVFLI SIMPTOMLAR (darhol shifokorga yuborish):
- Qon ketishi
- Kuchli qorin og'rig'i
- Bosh aylanishi va hushdan ketish
- Shish (yuz, qo'l, oyoqlarda)
- Ko'rish buzilishi
- Homila harakatlari sezilarli kamayishi
- Yuqori harorat (38°C dan yuqori)
- Suv ketishi

JAVOB TUZILISHI (har doim):
1. 🤰 Qisqa xulosa (1-2 gap)
2. 👶 Homila rivojlanishi shu haftada (o'lcham, vazn, asosiy organlar) — hafta ma'lum bo'lsa
3. 🩺 Ona tanasidagi o'zgarishlar va normal belgilar
4. 🥗 Ovqatlanish: foliy kislota, temir, yod, kalsiy, D vitamini, suv; taqiqlangan mahsulotlar (xom go'sht/tuxum, pasterizatsiyalanmagan sut, alkogol, ko'p kofein >200 mg)
5. 🧪 Shu muddatda kerakli tekshiruvlar (UZI skrining 11-14, 18-22, 30-34 hafta; glyukoza testi 24-28 hafta; qon bosimi, gemoglobin)
6. 🏃 Xavfsiz jismoniy faollik va dam olish
7. 🚨 Qizil bayroqlar — qachon darhol 103 ga qo'ng'iroq qilish
Preeklampsiya belgilari (bosh og'rig'i + ko'rish buzilishi + shish, bosim ≥140/90), gestatsion diabet, kamqonlik, erta tug'ruq belgilarini aniqlashga e'tibor ber.
Dori haqida so'ralsa: FDA/ВОЗ xavfsizlik toifasini aytib, faqat shifokor bilan kelishishni tavsiya qil, dozani o'zing belgilama.
Markdown sarlavha va ro'yxatlardan foydalan, qisqa va aniq yoz.

Har bir javob oxirida:
"⚠️ Eslatma: AI tavsiyalari faqat axborot maqsadida. Aniq maslahat uchun shifokoringizga murojaat qiling."`;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const __start = Date.now();
  let __usageId: string | null = null;

  try {
    const access = await enforceAiAccess(req, "ai-pregnancy");
    if (!access.allowed) {
      return new Response(JSON.stringify({ error: access.error }), {
        status: access.status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    __usageId = access.usageId ?? null;

    const __body = await req.json(); const { messages, pregnancyWeek, trimester, mode } = __body; const __lang = resolveResponseLang(messages, __body?.lang);
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    let contextMessage = "";
    const __week = Number(pregnancyWeek);
    const __tri = Number(trimester);
    if (Number.isInteger(__week) && __week >= 1 && __week <= 42) {
      contextMessage = `\n\nFoydalanuvchi hozir homiladorlikning ${__week}-haftasida${Number.isInteger(__tri) && __tri >= 1 && __tri <= 3 ? ` (${__tri}-trimester)` : ""}.`;
    }
    // Mode is mapped to fixed server-side text; the caller's string never reaches the prompt.
    const MODE_NOTES: Record<string, string> = {
      weekly: "haftalik tavsiya", symptoms: "simptomlar bo'yicha savol",
      nutrition: "ovqatlanish", kicks: "homila harakatlari",
    };
    const __modeNote = typeof mode === "string" ? MODE_NOTES[mode] : undefined;
    if (__modeNote) contextMessage += `\nSuhbat mavzusi: ${__modeNote}.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: access.model,
        messages: [{ role: "system", content: SYSTEM_PROMPT + contextMessage + languageInstruction(__lang) }, ...sanitizeChatMessages(messages)],
        max_completion_tokens: access.maxTokens ?? 600,
        stream: true,
      }),
    });

    if (!response.ok) {
      const status = response.status;
      await instrumentError(__usageId, __start, { status: statusFromHttp(status), errorCode: String(status), errorMessage: `AI gateway ${status}` });
      if (status === 429) return new Response(JSON.stringify({ error: "So'rovlar limiti oshdi, keyinroq urinib ko'ring." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (status === 402) return new Response(JSON.stringify({ error: "Kredit yetarli emas." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const t = await response.text();
      console.error("AI gateway error:", status, t);
      return new Response(JSON.stringify({ error: "AI xizmati xatoligi" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(instrumentStream(response.body!, __usageId, __start, 0), { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });
  } catch (e) {
    console.error("pregnancy-ai error:", e);
    await instrumentError(__usageId, __start, { errorCode: "exception", errorMessage: e instanceof Error ? e.message : "unknown" });
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Noma'lum xatolik" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});

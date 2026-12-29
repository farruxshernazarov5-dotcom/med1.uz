import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { bleSupported } from "@/lib/vitals/wearables";
import { PnGate, PnLoading, PnPage, pnBtn } from "@/components/mobile/wellness/pn";
import { dayKey } from "@/lib/wellness/nutrition";
import type { Factor } from "@/lib/wellness/sportPlan";
import { useDiet, useHereWeather, useMedicalContext, useSportPlan, useWellnessActions, useWellnessLog } from "@/lib/wellness/wellnessData";

const DAY = ["DU", "SE", "CH", "PA", "JU", "SH", "YA"];
const FACTOR: Record<Factor["tone"], string> = { bad: "border-pn-sport/30 bg-pn-sport/10 [&>p:first-child]:text-pn-sugar", ok: "border-pn-ok/30 bg-pn-ok/10 [&>p:first-child]:text-pn-ok", cool: "border-pn-water/30 bg-pn-water/10 [&>p:first-child]:text-pn-fat", calm: "border-pn-protein/30 bg-pn-protein/10 [&>p:first-child]:text-pn-protein", gold: "border-pn-gold/30 bg-pn-gold/10 [&>p:first-child]:text-pn-gold" };
const DOT = { ok: "bg-pn-ok", warn: "bg-pn-gold", bad: "bg-pn-sport" };
const ZONES = ["bg-pn-fat", "bg-pn-ok", "bg-pn-gold", "bg-pn-sport-2", "bg-pn-sport"];

function Plan() {
  const weather = useHereWeather();
  const medical = useMedicalContext();
  const diet = useDiet();
  const log = useWellnessLog();
  const plan = useSportPlan(weather.data);
  const [picked, setPicked] = useState("walk");
  const actions = useWellnessActions();
  const [birth, setBirth] = useState<string | null>(null);
  if (medical.isLoading || diet.isLoading || weather.isLoading) return <PnLoading />;

  // Calendar week, Monday first, with today highlighted.
  const todayKey = dayKey(new Date());
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + i); return dayKey(d); });
  const saveBirth = async () => {
    if (!birth) return;
    try { await actions.setBirthDate(birth); setBirth(null); } catch { toast.error("Saqlanmadi. Qayta urinib ko‘ring."); }
  };
  const trained = new Set((log.data?.workouts ?? []).map((w) => dayKey(w.at)));
  const exercise = plan.exercises.find((e) => e.id === picked && e.tone === "ok") ?? plan.exercises[0];
  // Zone index on the five-step scale (50–60–70–80–90–100% of the maximum pulse).
  const zoneAt = plan.zone && plan.maxPulse ? Math.min(4, Math.max(0, Math.floor(((plan.zone.low + plan.zone.high) / 2 / plan.maxPulse - 0.5) / 0.1))) : null;

  return (
    <>
      <ol className="mt-1 grid grid-cols-7 gap-1.5 text-center text-xs font-semibold" aria-label="Hafta kunlari">
        {week.map((d, i) => <li key={d} aria-current={d === todayKey ? "date" : undefined} className={`relative rounded-full py-2 ${d === todayKey ? "pn-sport" : "text-pn-mute"}`}>{DAY[i]}{trained.has(d) && <span className="absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-pn-ok" aria-label="mashq qilingan" />}</li>)}
      </ol>

      <section className="pn-sport mt-4 rounded-[24px] p-5" aria-label="Bugungi reja">
        <p className="text-[13px] font-semibold opacity-90">Bugun uchun xavfsiz reja</p>
        <p className="mt-2 text-[44px] font-extrabold leading-none tracking-tight">{exercise.minutes ?? plan.minutes} daq</p>
        <p className="mt-1 text-[17px] font-semibold">{exercise.id === "walk" ? plan.title : exercise.name}</p>
      </section>

      <h2 className="mb-2.5 mt-6 px-1 text-xs font-semibold uppercase tracking-wider text-pn-mute">Hisobga olindi</h2>
      {weather.error && <p role="status" className="mb-2 rounded-2xl border border-pn-gold/40 bg-pn-gold/10 px-4 py-3 text-sm text-pn-gold">Ob-havo va havo sifati yuklanmadi — reja ularsiz tuzildi. Tashqariga chiqishdan oldin o‘zingiz tekshiring.</p>}
      <div className="grid grid-cols-2 gap-2.5">
        {plan.factors.map((f) => <div key={f.id} className={`rounded-[24px] border p-3.5 ${FACTOR[f.tone]}`}><p className="text-xs">{f.title}</p><p className={`font-bold ${f.value.length > 5 ? "text-[17px] leading-[30px]" : "text-2xl"}`}>{f.value}</p><p className="text-xs leading-snug text-pn-ink/70">{f.note}</p></div>)}
      </div>

      <section className="pn-glass mt-3 p-4" aria-label="Xavfsiz puls zonasi">
        <div className="flex items-baseline justify-between"><h2 className="text-[15px] font-semibold">Xavfsiz puls zonasi</h2><p className="text-[13px] font-semibold text-pn-ok">{plan.zone ? `${plan.zone.low}–${plan.zone.high}` : "—"}</p></div>
        {zoneAt != null && <div className="mt-4" aria-hidden>
          <div className="flex h-2.5 gap-1">{ZONES.map((c, i) => <div key={c} className={`flex-1 rounded-full ${c} ${i === zoneAt ? "ring-2 ring-pn-ink/80" : ""}`} />)}</div>
          <div className="mt-2 w-1/5 text-center text-[11px] font-semibold text-pn-ok" style={{ marginLeft: `${zoneAt * 20}%` }}>Sizning zonangiz</div>
        </div>}
        <p className="mt-2 text-xs text-pn-mute">{plan.zoneNote}</p>
        {!plan.zone && <button type="button" onClick={() => setBirth("")} className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-pn-food-2">Tug‘ilgan sanani kiritish →</button>}
      </section>

      <h2 className="mb-1 mt-6 px-1 text-xs font-semibold uppercase tracking-wider text-pn-mute">Tavsiya etilgan mashqlar</h2>
      <ul className="pn-glass px-4" role="radiogroup" aria-label="Mashqni tanlang">
        {plan.exercises.map((e) => (
          <li key={e.id} className="border-b border-pn-ink/10 last:border-0">
            <button type="button" role="radio" aria-checked={exercise.id === e.id} disabled={e.tone !== "ok"} onClick={() => setPicked(e.id)} className="flex min-h-14 w-full items-center gap-3 text-left">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${DOT[e.tone]} ${exercise.id === e.id ? "ring-4 ring-pn-ok/25" : ""}`} aria-hidden />
              <span className="flex-1"><span className={`block text-[15px] font-medium ${e.tone === "bad" ? "text-pn-mute" : ""}`}>{e.name}</span>{e.tone === "bad" && <span className="block text-xs text-pn-sugar">{e.badge}</span>}</span>
              {e.minutes && <span className="text-[13px] text-pn-mute">{e.minutes} daq</span>}
              {e.tone !== "bad" && <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${e.tone === "ok" ? "bg-pn-ok/15 text-pn-ok" : "bg-pn-gold/15 text-pn-gold"}`}>{e.badge}</span>}
            </button>
          </li>
        ))}
      </ul>

      <div className="pn-glass mt-3 flex min-h-14 items-center gap-3 px-4 py-2">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-pn-ok shadow-[0_0_10px_hsl(var(--pn-ok))]" aria-hidden />
        <p className="text-sm text-pn-ink/85">{bleSupported() ? "Puls: Bluetooth ko‘krak datchigi yoki soat, yoki qo‘lda kiritish" : "Puls: mashq vaqtida qo‘lda kiritasiz"}</p>
      </div>

      <Link to={`/sport/workout?ex=${exercise.id}`} className="mt-6 flex h-12 w-full items-center justify-center rounded-full bg-gradient-to-r from-pn-sport to-pn-sport-2 text-sm font-semibold shadow-[0_8px_24px_-10px_hsl(var(--pn-sport-2))] active:scale-[0.98]">Mashqni boshlash</Link>
      <p className="mt-3 text-center text-xs text-pn-mute">Ko‘krakda og‘riq, bosh aylanishi bo‘lsa — to‘xtang va <a href="tel:103" className="font-bold text-pn-sugar underline">103</a></p>
      <Dialog open={birth != null} onOpenChange={(v) => !v && setBirth(null)}>
        <DialogContent className="max-w-sm rounded-[24px] border-pn-ink/10 bg-pn-card text-pn-ink">
          <DialogTitle>Tug‘ilgan sana</DialogTitle>
          <DialogDescription className="text-pn-mute">Yoshingiz bo‘yicha maksimal va xavfsiz puls hisoblanadi. Sana profilingizda saqlanadi.</DialogDescription>
          <form onSubmit={(e) => { e.preventDefault(); void saveBirth(); }}>
            <label className="sr-only" htmlFor="birth-date">Tug‘ilgan sana</label>
            <input id="birth-date" type="date" required min="1925-01-01" max={`${new Date().getFullYear() - 14}-12-31`} value={birth ?? ""} onChange={(e) => setBirth(e.target.value)} className="h-14 w-full rounded-2xl border border-pn-ink/15 bg-pn-ink/5 px-4 text-lg font-semibold outline-none [color-scheme:dark]" />
            <button type="submit" disabled={!birth} className={`${pnBtn} mt-4 w-full bg-pn-food text-pn-ink`}>Saqlash</button>
          </form>
        </DialogContent>
      </Dialog>
      <p className="mt-2 px-2 text-center text-xs text-pn-mute">Reja tashxis emas. Surunkali kasallik yoki yangi dori bo‘lsa, yuklamani shifokor bilan kelishing.</p>
    </>
  );
}

export default function SportPlanPage() {
  return <PnPage title="Sport rejimi"><PnGate next="/sport"><Plan /></PnGate></PnPage>;
}

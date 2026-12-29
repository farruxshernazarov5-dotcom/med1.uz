import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Droplet, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { Disclaimer, NumberDialog, PnError, PnGate, PnLoading, PnPage } from "@/components/mobile/wellness/pn";
import { dayKey, fmt, lastDays, onDay, periodSummary, streakDays, sum, targetsFor, xeOf } from "@/lib/wellness/nutrition";
import { useBodyLog, useDiet, useHereWeather, useSportPlan, useWellnessActions, useWellnessLog } from "@/lib/wellness/wellnessData";

const DAY = ["Ya", "Du", "Se", "Ch", "Pa", "Ju", "Sh"];
const short = (day: string) => DAY[new Date(`${day}T12:00:00`).getDay()];
const dm = (day: string) => `${Number(day.slice(8))}.${day.slice(5, 7)}`;

function Results() {
  const { profile } = useAuth();
  const [params] = useSearchParams();
  const month = params.get("period") === "month";
  const log = useWellnessLog();
  const body = useBodyLog();
  const diet = useDiet();
  const weather = useHereWeather();
  const plan = useSportPlan(weather.data);
  const actions = useWellnessActions();
  const [dialog, setDialog] = useState<"" | "weight" | "glucose">("");
  const [sending, setSending] = useState(false);
  if (log.isLoading || body.isLoading || diet.isLoading) return <PnLoading />;
  if (log.error || body.error) return <PnError retry={() => { void log.refetch(); void body.refetch(); }} />;

  const days = lastDays(month ? 30 : 7);
  const t = targetsFor(diet.tableNo);
  const inRange = body.data!.filter((r) => r.log_date >= days[0]);
  const lastOn = (key: "weight_kg" | "glucose") => Object.fromEntries(inRange.filter((r) => r[key] != null).map((r) => [r.log_date, Number(r[key])])) as Record<string, number>;
  const weight = lastOn("weight_kg");
  const glucose = lastOn("glucose");
  const s = periodSummary(log.data!, t, days, glucose);
  const streak = streakDays(new Set([...log.data!.meals, ...log.data!.water].map((x) => dayKey(x.at))));
  const workouts = log.data!.workouts.filter((w) => dayKey(w.at) >= days[0]);

  // Weight line: only measured days are plotted, so gaps are never invented.
  const wPoints = days.filter((d) => weight[d] != null).map((d) => ({ d, v: weight[d] }));
  const wMin = Math.min(...wPoints.map((p) => p.v)), wMax = Math.max(...wPoints.map((p) => p.v));
  const xy = wPoints.map((p) => ({ ...p, x: 10 + (days.indexOf(p.d) / (days.length - 1)) * 300, y: wMax === wMin ? 50 : 14 + ((wMax - p.v) / (wMax - wMin)) * 72 }));
  // Glucose bars: one per day for a week, weekly averages for a month.
  const gBars = month
    ? Array.from({ length: 4 }, (_, i) => { const part = days.slice(2 + i * 7, 9 + i * 7).map((d) => glucose[d]).filter((v) => v > 0); return { label: `${i + 1}-hafta`, v: part.length ? part.reduce((a, b) => a + b, 0) / part.length : null, dish: "" }; })
    : days.map((d) => { const prev = new Date(`${d}T12:00:00`); prev.setDate(prev.getDate() - 1); const heavy = [...onDay(log.data!.meals, dayKey(prev))].sort((a, b) => b.carbs - a.carbs)[0]; return { label: short(d), v: glucose[d] ?? null, dish: heavy && xeOf(heavy.carbs) >= 4 ? heavy.name.split(",")[0].split(" ")[0] : "" }; });
  const gMax = Math.max(8, ...gBars.map((b) => b.v ?? 0));

  const send = async () => {
    setSending(true);
    try {
      const { shareWeeklyReport } = await import("@/lib/wellness/weeklyPdf");
      const how = await shareWeeklyReport({
        name: profile?.full_name || "Bemor", period: `${dm(days[0])} – ${dm(days[days.length - 1])}`,
        lines: [
          ["Parhez stoli", diet.tableNo ? `№${diet.tableNo} (${diet.plan?.status === "confirmed" ? `shifokor tasdiqlagan: ${diet.plan.doctor_name ?? ""}` : "shifokor tasdiqlamagan"})` : "tanlanmagan"],
          ["Parhezga rioya", s.percent == null ? "ma'lumot yo'q" : `${s.percent}% (${s.kept}/${s.logged} kun)`],
          ["Suv, kunlik o'rtacha", s.waterAvgMl == null ? "ma'lumot yo'q" : `${fmt(s.waterAvgMl)} ml`],
          ["Vazn", wPoints.length ? `${fmt(wPoints[0].v, 1)} → ${fmt(wPoints[wPoints.length - 1].v, 1)} kg` : "ma'lumot yo'q"],
          ["Mashqlar", workouts.length ? `${workouts.length} ta, jami ${Math.round(workouts.reduce((a, w) => a + w.durationSec, 0) / 60)} daqiqa` : "yo'q"],
          ["Xavfsiz puls zonasi", plan.zone ? `${plan.zone.low}–${plan.zone.high} (${plan.zoneNote})` : "hisoblanmagan"],
        ],
        days: days.filter((d) => onDay(log.data!.meals, d).length || weight[d] != null || glucose[d] != null || onDay(log.data!.water, d).length).map((d) => { const x = sum(onDay(log.data!.meals, d)); const has = onDay(log.data!.meals, d).length > 0; return [dm(d), has ? fmt(x.kcal) : "-", has ? fmt(xeOf(x.carbs), 1) : "-", has ? fmt(x.salt, 1) : "-", has ? fmt(x.sugar) : "-", has ? fmt(x.protein) : "-", fmt(onDay(log.data!.water, d).reduce((a, w) => a + w.ml, 0)), weight[d] != null ? fmt(weight[d], 1) : "-", glucose[d] != null ? fmt(glucose[d], 1) : "-"]; }),
        workouts: workouts.map((w) => [w.activity, dm(dayKey(w.at)), `${Math.round(w.durationSec / 60)} daq`, w.avgBpm ? String(w.avgBpm) : "-", w.maxBpm ? String(w.maxBpm) : "-", fmt(w.kcal)]),
      });
      toast.success(how === "shared" ? "Hisobot tayyor — shifokoringizni tanlab yuboring" : "PDF yuklab olindi — uni shifokoringizga yuboring");
    } catch { toast.error("PDF tayyorlanmadi. Qayta urinib ko‘ring."); }
    finally { setSending(false); }
  };

  return (
    <>
      <section className="pn-ai mt-3 rounded-[24px] p-5" aria-label="Med AI xulosa">
        <p className="text-[11px] font-semibold uppercase tracking-wider opacity-75">Med AI {month ? "oylik" : "haftalik"} xulosa</p>
        {s.percent == null ? <p className="mt-2 text-[15px] leading-snug">{s.text}</p> : <>
          <p className="mt-2 text-[56px] font-bold leading-none tracking-tight">{s.percent}%</p>
          <p className="mt-2 text-[15px] leading-snug">{s.text}</p>
        </>}
        <Link to="/nutrition/details" className="mt-3 inline-flex min-h-9 items-center text-sm font-semibold">Batafsil →</Link>
      </section>

      <section className="pn-glass mt-3 p-5" aria-label="Vazn">
        <div className="flex items-baseline justify-between"><h2 className="text-base font-semibold">Vazn</h2>{wPoints.length > 0 && <p className="text-sm">{wPoints.length > 1 && <span className="text-pn-mute">{fmt(wPoints[0].v, 1)} →</span>} <b className="text-lg">{fmt(wPoints[wPoints.length - 1].v, 1)} kg</b></p>}</div>
        {wPoints.length ? (
          <svg viewBox="0 0 320 100" className="mt-3 w-full overflow-visible text-pn-food-2" role="img" aria-label={`Vazn: ${wPoints.map((p) => `${dm(p.d)} — ${fmt(p.v, 1)} kg`).join(", ")}`}>
            {xy.length > 1 && <polyline points={xy.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" style={{ filter: "drop-shadow(0 0 6px currentColor)" }} />}
            {xy.map((p, i) => <circle key={p.d} cx={p.x} cy={p.y} r={i === xy.length - 1 ? 5.5 : 3.5} fill="currentColor" />)}
          </svg>
        ) : <p className="mt-3 text-sm text-pn-mute">Bu davrda vazn kiritilmagan. Haftada bir marta, ertalab o‘lchab kiriting.</p>}
        {!month && <div className="flex justify-between px-1 text-[11px] text-pn-mute" aria-hidden>{days.map((d) => <span key={d}>{short(d)}</span>)}</div>}
        <button type="button" onClick={() => setDialog("weight")} className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-2xl border border-pn-ink/15 bg-pn-ink/5 text-sm font-medium">+ Vazn kiritish</button>
      </section>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <Link to="/nutrition/diet-table" className="pn-glass block p-4">
          <span className="relative block h-16 w-16 rounded-full shadow-[0_0_20px_-4px_hsl(var(--pn-ok))]" style={{ background: `conic-gradient(hsl(var(--pn-ok)) 0 ${s.logged ? (s.kept / days.length) * 100 : 0}%, hsl(var(--pn-ink) / 0.1) 0)` }}><span className="absolute inset-[7px] grid place-items-center rounded-full bg-pn-card text-sm font-bold">{s.kept}/{days.length}</span></span>
          <span className="mt-3 block text-sm font-semibold">{diet.tableNo ? `Parhez stoli №${diet.tableNo}` : "Kunlik me’yor"}</span><span className="block text-xs text-pn-mute">kun bajarildi</span>
        </Link>
        <Link to="/nutrition#suv" className="pn-water block rounded-[24px] p-4">
          <Droplet className="h-7 w-7" strokeWidth={1.8} />
          <span className="mt-3 block text-[26px] font-bold leading-none">{s.waterAvgMl == null ? "—" : fmt(s.waterAvgMl / 1000, 1)} <span className="text-sm font-medium">l</span></span>
          <span className="mt-2 block text-sm font-semibold">Suv</span><span className="block text-xs opacity-75">kunlik o‘rtacha</span>
        </Link>
      </div>

      <section className="pn-glass mt-3 p-5" aria-label="Qand va ovqat">
        <div className="flex items-baseline justify-between"><h2 className="text-base font-semibold">Qand va ovqat</h2><span className="text-xs text-pn-mute">ertalab, mmol/l</span></div>
        {gBars.some((b) => b.v != null) ? (
          <div className="mt-4 flex h-32 items-end justify-between gap-2 text-center text-[10px]">
            {gBars.map((b, i) => { const high = (b.v ?? 0) > 7; return (
              <div key={i} className="flex flex-1 flex-col items-center gap-1">
                <span className={high ? "font-bold text-pn-sport" : ""}>{b.v != null ? fmt(b.v, 1) : ""}</span>
                <div className={`w-full rounded-t-lg bg-gradient-to-t ${b.v == null ? "from-pn-ink/5 to-pn-ink/5" : high ? "from-pn-sport to-pn-sport-2 shadow-[0_0_16px_-2px_hsl(var(--pn-sport))]" : "from-pn-water to-pn-food-2"}`} style={{ height: b.v == null ? 4 : Math.max(8, (b.v / gMax) * 90) }} />
                <span className={high && b.dish ? "font-semibold text-pn-sport" : "text-pn-mute"}>{high && b.dish ? b.dish : b.label}</span>
              </div>
            ); })}
          </div>
        ) : <p className="mt-3 text-sm text-pn-mute">Qand o‘lchovlari kiritilmagan. Ertalab och qoringa o‘lchab kiritsangiz, ovqat bilan bog‘liqligi shu yerda ko‘rinadi.</p>}
        {!month && gBars.some((b) => (b.v ?? 0) > 7 && b.dish) && <p className="mt-3 text-xs text-pn-mute">Yuqori kun ostida — oldingi kunning uglevodi eng ko‘p taomi.</p>}
        <button type="button" onClick={() => setDialog("glucose")} className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-2xl border border-pn-ink/15 bg-pn-ink/5 text-sm font-medium">+ Qand kiritish</button>
      </section>

      <section className="pn-sport mt-3 rounded-[24px] p-5" aria-label="Sport">
        <div className="flex items-center gap-3">
          {weather.data?.aqi != null && <div className="grid h-12 w-12 shrink-0 place-items-center rounded-[14px] bg-pn-ink/20 text-center leading-none"><div><p className="text-[9px] font-semibold">AQI</p><p className="text-base font-bold">{Math.round(weather.data.aqi)}</p></div></div>}
          <p className="text-sm leading-snug"><b>{plan.indoor ? "Bugun tashqarida yugurmang." : "Bugun tashqarida sayr mumkin."}</b> {plan.title}, {plan.minutes} daqiqa.{workouts.length > 0 && ` Bu davrda ${workouts.length} ta mashq.`}</p>
        </div>
        <div className="mt-4 rounded-2xl bg-pn-ink/15 p-3">
          <div className="flex items-baseline justify-between"><span className="text-xs opacity-85">Xavfsiz puls</span><b className="text-lg">{plan.zone ? `${plan.zone.low}–${plan.zone.high}` : "—"}</b></div>
          {plan.zone && plan.maxPulse ? <div className="relative mt-2 h-2 rounded-full bg-pn-ink/25" aria-hidden><div className="absolute h-2 rounded-full bg-pn-ink" style={{ left: `${((plan.zone.low / plan.maxPulse - 0.4) / 0.6) * 100}%`, width: `${((plan.zone.high - plan.zone.low) / plan.maxPulse / 0.6) * 100}%` }} /></div> : <p className="mt-1 text-xs opacity-85">{plan.zoneNote}</p>}
        </div>
        <Link to="/sport" className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-2xl bg-pn-ink text-sm font-semibold text-pn-sport">Mashqni boshlash</Link>
      </section>

      <div className="pn-gold-row mt-3 flex items-center gap-3 rounded-[24px] px-4 py-3">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-pn-gold text-sm font-bold text-pn-navy">{streak}</span>
        <p className="flex-1 text-sm font-medium">{streak ? `Seriya ${streak} kun` : "Seriya hali boshlanmagan"}</p>
        <span className="text-xs text-pn-gold">har kuni yozuv</span>
      </div>

      <button type="button" disabled={sending} onClick={send} className="mt-5 inline-flex h-14 w-full items-center justify-center gap-2 rounded-[20px] bg-gradient-to-r from-pn-water to-pn-ai text-[15px] font-semibold shadow-[0_10px_30px_-10px_hsl(var(--pn-ai))] disabled:opacity-60">
        {sending ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : <FileText className="h-[18px] w-[18px]" />}Shifokorga yuborish (PDF)
      </button>
      <Disclaimer>Xulosa kundalikdagi yozuvlardan hisoblanadi va tashxis emas.</Disclaimer>

      <NumberDialog open={dialog === "weight"} onOpenChange={(v) => !v && setDialog("")} title="Vazn kiritish" hint="Bugungi vazningiz, kilogrammda." unit="kg" min={25} max={300} onSave={(v) => actions.addBody({ weight_kg: v }).catch(() => { toast.error("Saqlanmadi. Qayta urinib ko‘ring."); throw new Error(); })} />
      <NumberDialog open={dialog === "glucose"} onOpenChange={(v) => !v && setDialog("")} title="Qand kiritish" hint="Ertalab och qoringa o‘lchangan qand, mmol/l." unit="mmol/l" min={1.5} max={35} onSave={(v) => actions.addBody({ glucose: v }).catch(() => { toast.error("Saqlanmadi. Qayta urinib ko‘ring."); throw new Error(); })} />
      <span className="sr-only" aria-live="polite">{month ? "Oylik ko‘rinish" : "Haftalik ko‘rinish"}</span>
    </>
  );
}

function PeriodSwitch() {
  const [params, setParams] = useSearchParams();
  const month = params.get("period") === "month";
  const pick = (m: boolean) => setParams((prev) => { const next = new URLSearchParams(prev); if (m) next.set("period", "month"); else next.delete("period"); return next; }, { replace: true });
  return (
    <div role="tablist" aria-label="Davr" className="flex shrink-0 rounded-full border border-pn-ink/10 bg-pn-ink/5 p-1 text-xs font-medium">
      {([["Hafta", false], ["Oy", true]] as const).map(([label, m]) => <button key={label} role="tab" aria-selected={month === m} onClick={() => pick(m)} className={`min-h-9 rounded-full px-3.5 ${month === m ? "bg-pn-ink text-pn-navy" : "text-pn-mute"}`}>{label}</button>)}
    </div>
  );
}

export default function WellnessResultsPage() {
  return <PnPage title="Natijalarim" fallback="/nutrition" right={<PeriodSwitch />}><PnGate next="/wellness/results"><Results /></PnGate></PnPage>;
}

import { Link } from "react-router-dom";
import { Camera, Droplet, Mic } from "lucide-react";
import { toast } from "sonner";
import { Bar, Disclaimer, PnError, PnGate, PnLoading, PnPage } from "@/components/mobile/wellness/pn";
import { MEAL_LABEL, MEAL_ORDER, dayKey, fmt, mealFit, onDay, sum, targetsFor, waterGoal, xeOf } from "@/lib/wellness/nutrition";
import { menuFor } from "@/lib/wellness/dietTable";
import { useDiet, useHereWeather, useWellnessActions, useWellnessLog } from "@/lib/wellness/wellnessData";

const TONE = { ok: ["bg-pn-ok", "text-pn-ok", "mos"], warn: ["bg-pn-xe", "text-pn-xe", "ehtiyot"], bad: ["bg-pn-sugar", "text-pn-sugar", "yuqori"] } as const;

function Details() {
  const log = useWellnessLog();
  const diet = useDiet();
  const weather = useHereWeather();
  const actions = useWellnessActions();
  if (log.isLoading || diet.isLoading) return <PnLoading />;
  if (log.error) return <PnError retry={() => void log.refetch()} />;

  const today = dayKey(new Date());
  const meals = onDay(log.data!.meals, today);
  const water = onDay(log.data!.water, today).reduce((a, w) => a + w.ml, 0);
  const total = sum(meals);
  const t = targetsFor(diet.tableNo);
  const goal = waterGoal(weather.data?.temp, diet.tableNo);
  const xe = xeOf(total.carbs);
  // Ring segments: where today's calories came from, scaled to the share of the daily limit already eaten.
  const parts = [["--pn-xe", Math.max(0, total.carbs - total.sugar) * 4], ["--pn-sugar", total.sugar * 4], ["--pn-protein", total.protein * 4], ["--pn-fat", total.fat * 9]] as const;
  const energy = parts.reduce((a, [, v]) => a + v, 0) || 1;
  const eaten = Math.min(100, (total.kcal / t.kcal) * 100);
  let from = 0;
  const stops = parts.map(([token, v]) => { const to = from + (v / energy) * eaten; const s = `hsl(var(${token})) ${from}% ${to}%`; from = to; return s; });
  const topXe = [...meals].sort((a, b) => b.carbs - a.carbs)[0];
  const reasons = (diet.plan?.reasons?.length ? diet.plan.reasons : diet.suggestion?.reasons ?? []).map((r) => r.label).slice(0, 2).join(" · ");
  const status = diet.plan?.status === "confirmed" ? `Shifokor tasdiqlagan ✓ ${diet.plan.doctor_name ?? ""}` : diet.plan?.status === "pending_doctor" ? "Shifokor tasdiqlashi kutilmoqda" : diet.plan?.source === "manual" ? "O‘zingiz tanlagansiz · shifokor tasdiqlamagan" : "AI tavsiyasi · shifokor tasdiqlamagan";

  return (
    <div className="mt-2 space-y-4">
      <Link to="/nutrition/diet-table" className="pn-food block rounded-3xl p-5 active:scale-[0.99]">
        <p className="text-xs font-semibold uppercase tracking-widest opacity-80">{diet.tableNo ? "Tahlilga mos parhez" : "Parhez stoli"}</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight">{diet.tableNo ? `Parhez stoli №${diet.tableNo}` : "Hali aniqlanmagan"}</h2>
        <p className="mt-1 text-sm opacity-90">{diet.tableNo ? (reasons ? `${reasons} asosida` : "Umumiy me’yorlar bo‘yicha") : "Tahlil natijalaringiz bo‘yicha aniqlash yoki o‘zingiz tanlash uchun bosing"}</p>
        {diet.tableNo && <span className="mt-4 inline-flex items-center rounded-full bg-pn-ink/20 px-3 py-1 text-xs font-semibold">{status}</span>}
      </Link>

      <div className="pn-glass flex flex-col items-center p-5">
        <div className="relative h-48 w-48 rounded-full shadow-[0_0_40px_hsl(var(--pn-food)/0.25)]" style={{ background: `conic-gradient(${stops.join(",")}, hsl(var(--pn-ink) / 0.08) ${eaten}% 100%)` }} role="img" aria-label={`${fmt(total.kcal)} kkal, me’yor ${fmt(t.kcal)} kkal`}>
          <div className="absolute inset-[14px] grid place-items-center rounded-full bg-pn-card text-center"><div><p className="text-4xl font-bold tracking-tight">{fmt(total.kcal)}</p><p className="text-sm text-pn-mute">/ {fmt(t.kcal)} kkal</p></div></div>
        </div>
        {!meals.length && <p className="mt-4 text-center text-sm text-pn-mute">Bugun hali ovqat kiritilmagan.</p>}
      </div>

      <div className="pn-glass space-y-4 p-5">
        <Bar big label="Non birligi XE" value={xe} max={t.xe} text={<><b>{fmt(xe, 1)}</b> <span className="font-normal text-pn-mute">/ {t.xe}</span></>} color="bg-pn-xe" track="bg-pn-ink/10" note={topXe && xeOf(topXe.carbs) >= 1 ? <span className="text-pn-xe">{MEAL_LABEL[topXe.meal]}da {fmt(xeOf(topXe.carbs), 1)} XE</span> : undefined} />
        <Bar big label="Tuz" value={total.salt} max={t.salt} text={<><b>{fmt(total.salt, 1)}</b> <span className="font-normal text-pn-mute">/ {t.salt} g</span></>} color="bg-pn-ok" track="bg-pn-ink/10" />
        <Bar big label="Oqsil" value={total.protein} max={t.protein} text={<><b>{fmt(total.protein)}</b> <span className="font-normal text-pn-mute">/ {t.protein} g</span></>} color="bg-pn-protein" track="bg-pn-ink/10" />
        <Bar big label="Qand" value={total.sugar} max={t.sugar} text={<><b>{fmt(total.sugar)}</b> <span className="font-normal text-pn-mute">/ {t.sugar} g</span></>} color="bg-pn-sugar" track="bg-pn-ink/10" />
        <Bar big label="Yog‘" value={total.fat} max={t.fat} text={<><b>{fmt(total.fat)}</b> <span className="font-normal text-pn-mute">/ {t.fat} g</span></>} color="bg-pn-fat" track="bg-pn-ink/10" />
      </div>

      <div className="flex items-baseline justify-between px-1 pt-2"><h2 className="text-sm font-semibold uppercase tracking-wide">Ovqatlar</h2><span className="text-xs font-medium text-pn-food-2">Bugun</span></div>
      <ol className="relative space-y-3 pl-6 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-pn-ink/10">
        {MEAL_ORDER.flatMap((type) => {
          const list = meals.filter((m) => m.meal === type);
          if (!list.length) return [(
            <li key={type} className="relative rounded-3xl border border-dashed border-pn-ink/20 p-4">
              <span className="absolute -left-[22px] top-5 h-3 w-3 rounded-full border border-pn-ink/40 bg-pn-navy" aria-hidden />
              <div className="flex items-center justify-between"><p className="text-xs text-pn-mute">{MEAL_LABEL[type]}</p><Link to={`/nutrition/add?meal=${type}`} className="-my-2 flex min-h-11 items-center text-sm font-semibold text-pn-food-2">+ Qo‘shish</Link></div>
              <p className="mt-3 rounded-2xl bg-pn-protein/15 px-3 py-2.5 text-sm"><span className="font-semibold text-pn-protein">AI ✦</span> {menuFor(diet.tableNo)[type]}</p>
            </li>
          )];
          return list.map((m) => {
            const fit = mealFit(m, t, m.meal, diet.tableNo);
            const [dot, text, word] = TONE[fit.tone];
            return (
              <li key={m.id} className={`relative rounded-3xl bg-pn-card p-4 ${fit.tone !== "ok" ? "ring-1 ring-pn-xe/40" : ""}`}>
                <span className={`absolute -left-[22px] top-5 h-3 w-3 rounded-full ${dot}`} aria-hidden />
                <div className="flex justify-between gap-3"><div className="min-w-0"><p className="text-xs text-pn-mute">{MEAL_LABEL[type]}</p><p className="font-semibold">{m.name}</p></div><p className="shrink-0 font-semibold">{fmt(m.kcal)} kkal</p></div>
                <p className={`mt-1 text-xs ${text}`}>XE {fmt(xeOf(m.carbs), 1)} · {fit.key && fit.key !== "xe" ? fit.label.toLowerCase() : word}</p>
              </li>
            );
          });
        })}
      </ol>

      <section className="pn-water rounded-3xl p-5" aria-label="Suv">
        <div className="flex items-baseline justify-between"><p className="font-semibold">Suv</p><p><span className="text-3xl font-bold">{fmt(water / 1000, 2)}</span><span className="opacity-75"> / {fmt(goal.goal / 1000, 2)} L</span></p></div>
        <div className="mt-4 grid grid-cols-10 gap-1.5" aria-hidden>{Array.from({ length: 10 }, (_, i) => <Droplet key={i} className={`h-6 w-full fill-current ${water >= ((i + 1) * goal.goal) / 10 ? "" : "opacity-30"}`} />)}</div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {goal.note && <p className="inline-flex rounded-full bg-pn-ink/20 px-3 py-1 text-xs font-semibold">{goal.note.replace(/^Bugun /, "").replace(" oshirildi", "")}</p>}
          <button type="button" onClick={() => actions.addWater(250).catch(() => toast.error("Suv yozilmadi. Qayta urinib ko‘ring."))} className="ml-auto h-11 rounded-full border border-pn-ink/30 bg-pn-ink/20 px-4 text-sm font-semibold active:scale-95">+250 ml</button>
        </div>
      </section>
      <Disclaimer>Qiymatlar taxminiy va tashxis emas.</Disclaimer>

      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-20 mx-auto flex max-w-md justify-end px-4 lg:bottom-6">
        <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-pn-fat p-1.5 text-pn-deep shadow-[0_8px_24px_-6px_hsl(var(--pn-fat)/0.6)]">
          <Link to="/nutrition/add?mode=photo" aria-label="Ovqatni suratga olib qo‘shish" className="grid h-11 w-11 place-items-center rounded-full"><Camera className="h-[22px] w-[22px]" /></Link>
          <span className="h-6 w-px bg-pn-deep/30" aria-hidden />
          <Link to="/nutrition/add?mode=voice" aria-label="Ovqatni ovoz bilan qo‘shish" className="grid h-11 w-11 place-items-center rounded-full"><Mic className="h-[22px] w-[22px]" /></Link>
        </div>
      </div>
    </div>
  );
}

export default function NutritionDetailsPage() {
  return <PnPage title="Batafsil" fallback="/nutrition"><PnGate next="/nutrition/details"><Details /></PnGate></PnPage>;
}

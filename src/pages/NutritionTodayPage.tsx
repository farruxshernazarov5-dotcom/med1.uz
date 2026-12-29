import { useState } from "react";
import { Link } from "react-router-dom";
import { Camera, Check, Mic, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Bar, Disclaimer, PnError, PnGate, PnLoading, PnPage, pnBtn, pnGhost, useHashScroll } from "@/components/mobile/wellness/pn";
import { MEAL_LABEL, MEAL_ORDER, dayAdvice, dayKey, fmt, mealByHour, mealFit, onDay, sum, targetsFor, waterGoal, xeOf, type Meal } from "@/lib/wellness/nutrition";
import { DIET_TABLES } from "@/lib/wellness/dietTable";
import { useDiet, useHereWeather, useWellnessActions, useWellnessLog } from "@/lib/wellness/wellnessData";

const time = (iso: string) => new Date(iso).toLocaleTimeString("uz", { hour: "2-digit", minute: "2-digit", hour12: false });
const DOT = { ok: "bg-pn-ok shadow-[0_0_8px_hsl(var(--pn-ok))]", warn: "bg-pn-xe shadow-[0_0_8px_hsl(var(--pn-xe))]", bad: "bg-pn-sugar shadow-[0_0_8px_hsl(var(--pn-sugar))]" };

function Today() {
  const log = useWellnessLog();
  const diet = useDiet();
  const weather = useHereWeather();
  const actions = useWellnessActions();
  const [asking, setAsking] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useHashScroll(!log.isLoading && !diet.isLoading && !log.error);
  if (log.isLoading || diet.isLoading) return <PnLoading />;
  if (log.error) return <PnError retry={() => void log.refetch()} />;

  const today = dayKey(new Date());
  const hour = new Date().getHours();
  const meals = onDay(log.data!.meals, today);
  const waterEntries = onDay(log.data!.water, today);
  const water = waterEntries.reduce((a, w) => a + w.ml, 0);
  const total = sum(meals);
  const t = targetsFor(diet.tableNo);
  const goal = waterGoal(weather.data?.temp, diet.tableNo);
  const advice = dayAdvice(meals, t, hour, diet.tableNo);
  const run = async (job: () => Promise<void>, fail: string) => { setBusy(true); try { await job(); } catch { toast.error(fail); } finally { setBusy(false); } };
  const kcalShare = Math.min(100, (total.kcal / t.kcal) * 100);

  return (
    <>
      <div className="mt-2 flex flex-wrap gap-2">
        <Link to="/nutrition/diet-table" className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-pn-ink/15 bg-pn-ink/10 px-3 text-xs font-medium">
          {diet.plan?.status === "confirmed" ? <Check className="h-3.5 w-3.5 text-pn-ok" strokeWidth={3} /> : <span className="h-1.5 w-1.5 rounded-full bg-pn-gold" />}
          {diet.tableNo ? `Parhez stoli №${diet.tableNo} · ${DIET_TABLES[diet.tableNo].condition}` : "Parhez stolini aniqlash"}
        </Link>
        {diet.conditions.filter((c) => c !== diet.tableNo).map((c) => <span key={c} className="inline-flex min-h-9 items-center rounded-full border border-pn-ink/15 bg-pn-ink/10 px-3 text-xs font-medium">{DIET_TABLES[c].condition}</span>)}
      </div>

      <Link to="/nutrition/details" aria-label="Bugungi ko‘rsatkichlar batafsil" className="pn-food mt-4 flex items-center gap-4 rounded-[24px] p-4 active:scale-[0.99]">
        <span className="grid h-[124px] w-[124px] shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(hsl(var(--pn-ink)) 0 ${kcalShare}%, hsl(var(--pn-ink) / 0.2) ${kcalShare}% 100%)` }}>
          <span className="grid h-[102px] w-[102px] place-items-center rounded-full bg-pn-food-deep text-center"><span><span className="block text-2xl font-bold leading-none tracking-tight">{fmt(total.kcal)}</span><span className="mt-1 block text-xs opacity-70">/ {fmt(t.kcal)} kkal</span></span></span>
        </span>
        <span className="block flex-1 space-y-3">
          <Bar label="Non birligi (XE)" value={xeOf(total.carbs)} max={t.xe} text={`${fmt(xeOf(total.carbs), 1)}/${t.xe}`} color="bg-pn-xe" track="bg-pn-deep/40" />
          <Bar label="Tuz" value={total.salt} max={t.salt} text={`${fmt(total.salt, 1)}/${t.salt} g`} color="bg-pn-ok" track="bg-pn-deep/40" />
          <Bar label="Qand" value={total.sugar} max={t.sugar} text={`${fmt(total.sugar)}/${t.sugar} g`} color="bg-pn-sugar" track="bg-pn-deep/40" />
        </span>
      </Link>

      <section className="mt-3 rounded-[24px] border border-pn-ink/15 bg-pn-ink/[0.06] p-4 shadow-[0_0_36px_-8px_hsl(var(--pn-ai)/0.7)]" aria-labelledby="ai-advice">
        <h2 id="ai-advice" className="text-xs font-semibold uppercase tracking-wide text-pn-protein">Med AI maslahati</h2>
        <p className="mt-1.5 text-[15px] leading-snug">{advice.text}</p>
        <Link to="/nutrition/diet-table#menyu" className={`${pnBtn} mt-3 bg-pn-ai text-pn-ink`}>{advice.nextMeal ? `${MEAL_LABEL[advice.nextMeal].split(" ")[0]} menyu` : "Bugungi menyu"}</Link>
      </section>

      <div className="flex items-baseline justify-between px-1 pb-2 pt-5"><h2 className="text-sm font-semibold uppercase tracking-wide">Ovqatlar</h2><span className="text-xs font-medium text-pn-mute">Bugun</span></div>
      <ul className="rounded-[24px] border border-pn-ink/10 bg-pn-ink/5 px-4 py-1">
        {MEAL_ORDER.flatMap((type) => {
          const list = meals.filter((m) => m.meal === type);
          if (!list.length) return [(
            <li key={type} className="relative flex min-h-12 items-center justify-between border-b border-pn-ink/10 py-3 pl-6 last:border-0">
              <span className="absolute left-0 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full border border-pn-ink/30" aria-hidden />
              <b className="text-sm">{MEAL_LABEL[type]}</b>
              <Link to={`/nutrition/add?meal=${type}`} className="-my-2 flex min-h-11 items-center text-sm font-medium text-pn-food-2">+ Qo‘shish</Link>
            </li>
          )];
          return list.map((m: Meal) => {
            const fit = mealFit(m, t, m.meal, diet.tableNo);
            return (
              <li key={m.id} className="relative border-b border-pn-ink/10 py-3 pl-6 last:border-0">
                <span className={`absolute left-0 top-4 h-2.5 w-2.5 rounded-full ${DOT[fit.tone]}`} aria-hidden />
                <div className="flex justify-between gap-2 text-sm"><b>{MEAL_LABEL[type]} <span className="font-normal text-pn-mute">{time(m.at)}</span></b><b className="shrink-0">{fmt(m.kcal)} kkal</b></div>
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 text-sm text-pn-mute">{m.name}</p>
                  <span className="flex shrink-0 items-center gap-1">
                    {fit.key && <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${fit.tone === "bad" ? "bg-pn-sugar/15 text-pn-sugar" : "bg-pn-xe/15 text-pn-xe"}`}>{fit.label}</span>}
                    {asking === m.id
                      ? <><button type="button" disabled={busy} onClick={() => run(async () => { await actions.remove(m.id); setAsking(null); }, "O‘chirilmadi. Qayta urinib ko‘ring.")} className="min-h-9 rounded-full bg-pn-sugar/20 px-3 text-xs font-semibold text-pn-sugar">O‘chirish</button><button type="button" onClick={() => setAsking(null)} className="min-h-9 px-2 text-xs text-pn-mute">Yo‘q</button></>
                      : <button type="button" aria-label={`${m.name} yozuvini o‘chirish`} onClick={() => setAsking(m.id)} className="grid h-9 w-9 place-items-center rounded-full text-pn-mute"><Trash2 className="h-4 w-4" /></button>}
                  </span>
                </div>
              </li>
            );
          });
        })}
      </ul>

      <section id="suv" className="mt-3 flex scroll-mt-20 gap-4 rounded-[24px] p-4 pn-water" aria-label="Suv">
        <div className="relative h-[120px] w-16 shrink-0 overflow-hidden rounded-2xl bg-pn-ink/10" aria-hidden><div className="pn-wave absolute inset-x-0 bottom-0" style={{ height: `${Math.min(100, (water / goal.goal) * 100)}%` }} /></div>
        <div className="min-w-0 flex-1">
          <p className="text-2xl font-bold tracking-tight">{fmt(water)} <span className="text-sm font-normal opacity-70">/ {fmt(goal.goal)} ml</span></p>
          <p className="mt-1 text-xs opacity-80">{goal.note ?? (water >= goal.goal ? "Bugungi me’yor bajarildi" : `Yana ${fmt(goal.goal - water)} ml qoldi`)}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {[250, 500].map((ml) => <button key={ml} type="button" disabled={busy} onClick={() => run(() => actions.addWater(ml), "Suv yozilmadi. Internetni tekshirib, qayta urinib ko‘ring.")} className="h-11 rounded-full border border-pn-ink/25 bg-pn-ink/10 px-4 text-sm font-semibold active:scale-95 disabled:opacity-50">+{ml} ml</button>)}
          </div>
          {waterEntries.length > 0 && <button type="button" disabled={busy} onClick={() => run(() => actions.remove(waterEntries[waterEntries.length - 1].id), "Bekor qilinmadi. Qayta urinib ko‘ring.")} className="mt-1 min-h-9 text-xs underline opacity-80">Oxirgi {waterEntries[waterEntries.length - 1].ml} ml ni bekor qilish</button>}
        </div>
      </section>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <Link to="/wellness/results" className={pnGhost}>Haftalik natija</Link>
        <Link to="/sport" className={pnGhost}>Sport rejimi</Link>
      </div>
      <Disclaimer>Qiymatlar taxminiy va tashxis emas.</Disclaimer>

      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-20 flex justify-center px-4 lg:bottom-6">
        <Link to={`/nutrition/add?meal=${advice.nextMeal ?? mealByHour(hour)}`} className="pointer-events-auto flex h-14 items-center gap-3 rounded-full bg-gradient-to-r from-pn-food to-pn-food-2 pl-5 pr-6 text-[15px] font-semibold text-pn-ink shadow-[0_10px_30px_-6px_hsl(var(--pn-food)/0.7)] active:scale-95">
          <Camera className="h-5 w-5" /><Mic className="h-[18px] w-[18px]" />Ovqat qo‘shish
        </Link>
      </div>
    </>
  );
}

export default function NutritionTodayPage() {
  return <PnPage title="Ovqat va suv"><PnGate next="/nutrition"><Today /></PnGate></PnPage>;
}

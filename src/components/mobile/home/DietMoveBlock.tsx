import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Play } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { hapticTap } from "@/lib/nativeApp";
import type { HealthWeather } from "@/lib/healthWeather";
import { Bar, Ring } from "@/components/mobile/wellness/pn";
import { MEAL_LABEL, dayAdvice, dayKey, fmt, onDay, streakDays, sum, targetsFor, waterGoal, xeOf } from "@/lib/wellness/nutrition";
import { menuFor } from "@/lib/wellness/dietTable";
import { useDiet, useSportPlan, useWellnessActions, useWellnessLog } from "@/lib/wellness/wellnessData";

/** Home block "Parhez va harakat": today's food, water and safe activity, each opening its own page. */
export default function DietMoveBlock({ weather }: { weather: HealthWeather | null }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const log = useWellnessLog();
  const diet = useDiet();
  const plan = useSportPlan(weather);
  const actions = useWellnessActions();
  const today = dayKey(new Date());
  const meals = onDay(log.data?.meals ?? [], today);
  const total = sum(meals);
  const t = targetsFor(diet.tableNo);
  const water = onDay(log.data?.water ?? [], today).reduce((a, w) => a + w.ml, 0);
  const goal = waterGoal(weather?.temp, diet.tableNo).goal;
  const next = dayAdvice(meals, t, new Date().getHours(), diet.tableNo).nextMeal;
  const streak = streakDays(new Set([...(log.data?.meals ?? []), ...(log.data?.water ?? [])].map((x) => dayKey(x.at))));
  const drink = async () => {
    void hapticTap();
    if (!user) { navigate("/nutrition"); return; }
    try { await actions.addWater(250); } catch { toast.error("Suv yozilmadi. Internetni tekshirib, qayta urinib ko‘ring."); }
  };

  return (
    <section className="px-4" aria-labelledby="diet-move-title">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="diet-move-title" className="text-lg font-bold">Parhez va harakat</h2>
        <Link to="/nutrition/diet-table" className="inline-flex h-9 shrink-0 items-center rounded-full border border-border bg-card px-3 text-xs font-semibold">{diet.tableNo ? `Stol №${diet.tableNo}` : "Parhez stoli"}</Link>
      </div>

      <Link to="/nutrition" aria-label="Ovqat va suv: bugungi kundalik" className="pn-food relative block overflow-hidden rounded-[24px] p-4 active:scale-[0.99]">
        <span className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-pn-ink/10" aria-hidden />
        <span className="relative flex items-center gap-4">
          <Ring value={total.kcal} max={t.kcal}><span className="text-[19px] font-bold leading-none">{fmt(total.kcal)}</span><span className="mt-1 text-[11px] opacity-75">/ {fmt(t.kcal)} kkal</span></Ring>
          <span className="block flex-1 space-y-2.5">
            <Bar label="XE" value={xeOf(total.carbs)} max={t.xe} text={`${fmt(xeOf(total.carbs), 1)}/${t.xe}`} />
            <Bar label="Tuz" value={total.salt} max={t.salt} text={`${fmt(total.salt, 1)}/${t.salt} g`} />
            <Bar label="Oqsil" value={total.protein} max={t.protein} text={`${fmt(total.protein)}/${t.protein} g`} />
          </span>
        </span>
        <span className="relative mt-4 flex items-center justify-between gap-3 rounded-[14px] border border-pn-ink/20 bg-pn-ink/15 px-3.5 py-3 text-sm">
          <span className="min-w-0">{!user ? "Kundalikni boshlash uchun hisobga kiring" : next ? <>{MEAL_LABEL[next]}: <b>{menuFor(diet.tableNo)[next].split(",")[0].toLowerCase()}</b> tavsiya</> : "Bugungi ovqatlar kiritildi — batafsil ko‘rish"}</span>
          <ArrowRight className="h-[18px] w-[18px] shrink-0" />
        </span>
      </Link>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="pn-water relative h-[176px] overflow-hidden rounded-[24px] p-4">
          <svg className="absolute inset-x-0 bottom-0 w-full transition-all duration-700" style={{ height: `${Math.max(18, Math.min(100, (water / goal) * 100))}%` }} viewBox="0 0 160 80" preserveAspectRatio="none" aria-hidden>
            <path d="M0 12 C30 0 50 24 80 12 S130 0 160 12 V80 H0Z" fill="currentColor" fillOpacity=".18" /><path d="M0 22 C35 12 55 32 90 20 S140 14 160 22 V80 H0Z" fill="currentColor" fillOpacity=".14" />
          </svg>
          <Link to="/nutrition#suv" aria-label="Suv: batafsil" className="absolute inset-0" />
          <div className="pointer-events-none relative">
            <p className="text-xs font-medium opacity-80">Suv</p>
            <p className="mt-2 text-[22px] font-bold leading-none">{fmt(water / 1000, 2)}<span className="text-sm font-medium opacity-75"> / {fmt(goal / 1000, 2)} L</span></p>
          </div>
          <button type="button" onClick={drink} aria-label="250 ml suv qo‘shish" className="absolute bottom-4 left-4 inline-flex h-11 items-center rounded-full border border-pn-ink/30 bg-pn-ink/20 px-4 text-sm font-semibold active:scale-95">+250 ml</button>
        </div>
        <Link to="/sport" aria-label="Sport rejimi" className="pn-sport relative block h-[176px] overflow-hidden rounded-[24px] p-4 active:scale-[0.98]">
          <p className="text-xs font-medium opacity-80">Sport</p>
          <p className="mt-2 text-sm font-bold leading-snug">{plan.headline}</p>
          <span className="absolute inset-x-4 bottom-4 flex items-center justify-between">
            <span className="text-sm font-semibold">{plan.minutes} daq yurish</span>
            <span className="grid h-11 w-11 place-items-center rounded-full bg-pn-ink text-pn-sport"><Play className="h-4 w-4 fill-current" /></span>
          </span>
        </Link>
      </div>

      <Link to="/wellness/results" className="pn-gold-row mt-3 flex items-center gap-2.5 rounded-full px-4 py-2.5 text-sm">
        <span className="h-2 w-2 rounded-full bg-pn-gold shadow-[0_0_10px_hsl(var(--pn-gold))]" aria-hidden />
        <span>{streak > 0 ? `Seriya ${streak} kun` : "Bugun birinchi yozuvni kiriting"}</span>
        <span className="ml-auto flex items-center gap-1 font-semibold text-pn-xe">Natijalarim <ArrowRight className="h-4 w-4" /></span>
      </Link>
    </section>
  );
}

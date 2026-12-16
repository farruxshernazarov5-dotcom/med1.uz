import { nightsFromRecords } from "@/lib/vitals/sleepScore";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { paymentGuides } from "@/data/paymentGuides";
import { newsItems } from "@/data/news";
import { HEALTH_TESTS } from "@/lib/healthTests";
import {
  Sparkles, Bell, BookOpen, Bot, Droplets, Navigation, Phone, Check, ChevronDown, ChevronRight, ClipboardCheck, Crosshair, FlaskConical,
  ArrowUpRight, Footprints, HeartPulse, Hospital, LayoutGrid, Loader2, MapPin, Megaphone, Moon, Pill, Plus, Stethoscope, Thermometer, Users, Zap,
} from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { uzbekistanRegions } from "@/data/uzbekistanRegions";
import { loadHomeLocation, saveHomeLocation, nearestRegion, regionCenter, shortLabel, type HomeLocation } from "@/lib/homeLocation";
import { fetchHealthWeather, aqiLevel, kpLevel, emptyHealthWeather, type HealthWeather } from "@/lib/healthWeather";
import { wellnessScore, scoreLabel } from "@/lib/healthScore";
import { HealthScoreGauge } from "./HealthScoreGauge";
import { HealthMetricsGrid, type HomeVitals } from "./HealthMetricsGrid";
import { HealthWeatherAdviceList } from "./HealthWeatherAdviceList";
import { HealthWeatherExperience, type WeatherMetric } from "./HealthWeatherExperience";
import { fetchTopAds, type AdCampaign } from "@/lib/med1Top";
import { listReminders, type PendingReminder } from "@/lib/nativeHealth";
import { fetchPatientVisits, type PatientVisit } from "@/lib/patientRecords";
import { hapticTap } from "@/lib/nativeApp";
import c1 from "@/assets/mobile-features/classifieds-1.webp";
import c2 from "@/assets/mobile-features/classifieds-2.webp";
import c3 from "@/assets/mobile-features/classifieds-3.webp";
import logoImg from "@/assets/logo.webp";
import LazySection from "@/components/perf/LazySection";
import SymptomQuickPicker from "./SymptomQuickPicker";

const HomeReelsCarousel = lazy(() => import("./HomeReelsCarousel"));
const ReferralGiftBanner = lazy(() => import("./ReferralGiftBanner"));

const STEP_GOAL = 8000;
const TONE = { good: "bg-medical-green/15 text-medical-green", warn: "bg-medical-orange/15 text-medical-orange", bad: "bg-destructive/15 text-destructive" };
const today = () => new Date().toISOString().slice(0, 10);

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Xayrli tun" : h < 12 ? "Xayrli tong" : h < 18 ? "Xayrli kun" : "Xayrli kech";
}

/* ---------------- Location ---------------- */
function useHomeLocation() {
  const [loc, setLoc] = useState<HomeLocation>(loadHomeLocation);
  useEffect(() => {
    const on = (e: Event) => setLoc((e as CustomEvent<HomeLocation>).detail);
    window.addEventListener("medall:location", on);
    return () => window.removeEventListener("medall:location", on);
  }, []);
  return loc;
}

function LocationSheet({ open, onOpenChange, current }: { open: boolean; onOpenChange: (v: boolean) => void; current: HomeLocation }) {
  const [region, setRegion] = useState(current.region);
  const [gps, setGps] = useState<"idle" | "busy" | "denied">("idle");
  const districts = uzbekistanRegions.find((r) => r.name === region)?.districts ?? [];
  const pick = (district?: string) => {
    const [lat, lng] = regionCenter(region);
    saveHomeLocation({ region, district, lat, lng });
    onOpenChange(false);
  };
  const useGps = () => {
    if (!navigator.geolocation) return setGps("denied");
    setGps("busy");
    navigator.geolocation.getCurrentPosition(
      (p) => { saveHomeLocation({ region: nearestRegion(p.coords.latitude, p.coords.longitude), lat: p.coords.latitude, lng: p.coords.longitude, gps: true }); setGps("idle"); onOpenChange(false); },
      () => setGps("denied"),
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 },
    );
  };
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto rounded-t-3xl pb-24">
        <SheetHeader><SheetTitle>Joylashuvni tanlang</SheetTitle><SheetDescription>E’lonlar, ob-havo va yaqin klinikalar shu hudud bo‘yicha ko‘rsatiladi.</SheetDescription></SheetHeader>
        <Button onClick={useGps} disabled={gps === "busy"} className="mt-4 w-full justify-start gap-2" variant="secondary">
          {gps === "busy" ? <Loader2 className="animate-spin" /> : <Crosshair />} Hozirgi joylashuvim
        </Button>
        {gps === "denied" && <p className="mt-2 text-xs text-destructive">Joylashuvga ruxsat berilmadi. Hududni qo‘lda tanlang.</p>}
        <p className="mt-5 text-xs font-semibold uppercase text-muted-foreground">Viloyat</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {uzbekistanRegions.map((r) => (
            <button key={r.name} onClick={() => setRegion(r.name)} className={`rounded-full border px-3 py-1.5 text-sm ${r.name === region ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>
              {r.name.replace(/ (shahri|viloyati|Respublikasi)$/, "")}
            </button>
          ))}
        </div>
        <p className="mt-5 text-xs font-semibold uppercase text-muted-foreground">Shahar / tuman</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button onClick={() => pick()} className="rounded-xl border border-border bg-card p-3 text-left text-sm font-semibold">Butun hudud</button>
          {districts.map((d) => <button key={d.name} onClick={() => pick(d.name)} className="rounded-xl border border-border bg-card p-3 text-left text-sm">{d.name}</button>)}
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ---------------- Health score ---------------- */
type Vitals = HomeVitals;
function useVitals(userId?: string) {
  const [v, setV] = useState<Vitals | null>(null);
  useEffect(() => {
    if (!userId) { setV({}); return; }
    let on = true;
    const since = new Date(Date.now() - 7 * 864e5).toISOString();
    // Sleep is read on its own: frequent pulse/SpO₂ rows would otherwise push last night out of the limit.
    const base = () => supabase.from("health_records").select("record_type,recorded_at,value").eq("user_id", userId).gte("recorded_at", since).order("recorded_at", { ascending: false });
    Promise.all([
      base().in("record_type", ["vital_pulse", "activity_steps", "vital_spo2", "vital_bp", "blood_pressure", "vital_hrv", "activity_calories"]).limit(200),
      base().eq("record_type", "sleep_session").limit(30),
    ]).then(([{ data }, { data: sleepRows }]) => {
        if (!on) return;
        const out: Vitals = {};
        const night = nightsFromRecords(sleepRows ?? [])[0];
        if (night) { out.sleepScore = night.score; out.sleepHours = Math.round((night.asleepMin / 60) * 10) / 10; }
        for (const r of data ?? []) {
          const val = r.value as Record<string, number>;
          if (r.record_type === "vital_pulse" && out.pulse == null) out.pulse = Number(val.pulse);
          if (r.record_type === "vital_pulse" && out.hrv == null && Number(val.rmssd) > 0) out.hrv = Number(val.rmssd);
          if (r.record_type === "vital_spo2" && out.spo2 == null) out.spo2 = Number(val.spo2);
          if (["vital_bp", "blood_pressure"].includes(r.record_type) && out.bloodPressure == null && Number(val.systolic) > 0 && Number(val.diastolic) > 0) out.bloodPressure = `${Math.round(Number(val.systolic))}/${Math.round(Number(val.diastolic))}`;
          if (r.record_type === "vital_hrv" && out.hrv == null) out.hrv = Number(val.rmssd ?? val.hrv);
          if (r.record_type === "activity_calories" && out.calories == null && r.recorded_at.slice(0, 10) === today()) out.calories = Number(val.calories);
          if (r.record_type === "activity_steps" && out.steps == null && r.recorded_at.slice(0, 10) === today()) out.steps = Number(val.steps);
        }
        setV(out);
      });
    return () => { on = false; };
  }, [userId]);
  return v;
}

function ScoreCard({ vitals, signedIn }: { vitals: Vitals | null; signedIn: boolean }) {
  const score = vitals ? wellnessScore(vitals) : null;
  const [why, setWhy] = useState(false);
  if (!vitals) return <div className="h-56 animate-pulse rounded-[2rem] bg-muted" />;
  return (
    <section className="relative w-full overflow-hidden rounded-[2rem] bg-hero-gradient px-4 pb-3 pt-3 text-primary-foreground shadow-hero">
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent/25 blur-3xl" />
      <div className="pointer-events-none absolute -left-20 bottom-0 h-40 w-40 rounded-full bg-secondary/20 blur-3xl" />
      <div className="relative text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-foreground/60">Salomatlik darajasi</p>
        <HealthScoreGauge score={score} />
        <p className="-mt-2 text-base font-bold">{score != null ? scoreLabel(score) : "Ma’lumot hali yo‘q"}</p>
        {score != null ? <button onClick={() => setWhy((w) => !w)} className="mt-1 text-sm font-medium text-primary-foreground/75 underline decoration-primary-foreground/30 underline-offset-4">Nimadan tuzilgan?</button>
          : <Link to={signedIn ? "/ai-vital-signs" : "/auth?next=/"} className="mt-1 inline-block rounded-full bg-primary-foreground px-3 py-1.5 text-xs font-semibold text-primary">{signedIn ? "O‘lchov qo‘shish" : "Kirib, kuzatishni boshlash"}</Link>}
      </div>
      {why && <p className="relative mt-3 rounded-2xl border border-primary-foreground/15 bg-primary-foreground/10 p-3 text-xs leading-relaxed text-primary-foreground/75">Ball so‘nggi 7 kundagi uyqu (7–9 soat ideal), tinch puls (55–85) va bugungi qadamlar (8 000 maqsad) o‘rtachasidan hisoblanadi. Bu tashxis emas — o‘zingizni kuzatish uchun yo‘l-yo‘riq.</p>}
      <div className="relative mt-2 grid grid-cols-3 gap-2 text-xs">
        {[
          [Moon, "Uyqu", vitals.sleepHours != null ? `${Math.floor(vitals.sleepHours)}s ${Math.round((vitals.sleepHours % 1) * 60)}d` : "—"],
          [HeartPulse, "Puls", vitals.pulse != null ? String(Math.round(vitals.pulse)) : "—"],
          [Footprints, "Qadam", vitals.steps != null ? vitals.steps.toLocaleString("uz") : "—"],
        ].map(([Icon, label, value]) => {
          const I = Icon as typeof Moon;
          return <div key={label as string} className="rounded-2xl border border-primary-foreground/10 bg-primary-foreground/10 px-2 py-1.5"><p className="flex items-center gap-1 text-[11px] text-primary-foreground/60"><I className="h-3 w-3" />{label as string}</p><p className="mt-1 font-semibold">{value as string}</p></div>;
        })}
      </div>
      <Link to="/ai-vital-signs" className="relative mt-2 flex items-center gap-2 rounded-2xl border border-primary-foreground/15 bg-primary-foreground/10 p-2.5">
        <HeartPulse className="h-5 w-5 shrink-0" /><span className="flex-1 text-left"><span className="block text-xs font-bold">Bir daqiqa o‘zingiz uchun · Vital AI</span><span className="block text-[10px] text-primary-foreground/70">Kamera o‘lchovi 20–25 soniya · AI tahlili alohida</span></span><ChevronRight className="h-4 w-4 shrink-0" />
      </Link>
    </section>
  );
}

/* ---------------- Classifieds carousel ---------------- */
type Slide = { id: string; kind: "top" | "organic" | "news" | "partner"; title: string; sub: string; img: string; to: string; external?: boolean };
function useSlides(region: string) {
  const [slides, setSlides] = useState<Slide[] | null>(null);
  useEffect(() => {
    let on = true;
    const city = region.split(" ")[0];
    Promise.allSettled([
      fetchTopAds({ region, limit: 4, order: "rank" }),
      supabase.from("mobile_classifieds").select("id,category,title,region,destination_url").eq("status", "approved").ilike("region", `%${city}%`).order("created_at", { ascending: false }).limit(6),
    ]).then(([top, org]) => {
      if (!on) return;
      const ads: AdCampaign[] = top.status === "fulfilled" ? top.value : [];
      const rows = org.status === "fulfilled" ? (org.value.data ?? []) : [];
      const t: Slide[] = ads.map((a) => ({ id: `t${a.id}`, kind: "top", title: a.title, sub: [a.brand_name, a.region].filter(Boolean).join(" · "), img: a.logo_url || c1,
        to: a.entity_type === "clinic" && a.entity_id ? `/clinics/${a.entity_id}` : a.website_url || "/med1-top", external: !(a.entity_type === "clinic" && a.entity_id) && !!a.website_url }));
      const o: Slide[] = rows.map((r) => ({ id: `o${r.id}`, kind: "organic", title: r.title, sub: `${r.category === "medical" ? "Tibbiy" : "Biznes"} · ${r.region}`,
        img: r.category === "medical" ? c1 : r.category === "jobs" ? c2 : c3, to: `/mobile-classifieds?tab=${r.category === "medical" ? "medical" : "business"}` }));
      // TOP first, then interleave: paid slides are always labelled "Reklama".
      const mixed: Slide[] = [];
      for (let i = 0; i < Math.max(t.length, o.length); i++) { if (t[i]) mixed.push(t[i]); if (o[i]) mixed.push(o[i]); }
      const news: Slide[] = [...newsItems].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3)
        .map((n) => ({ id: `n${n.id}`, kind: "news", title: n.title, sub: n.date, img: n.image, to: `/news/${n.id}` }));
      const partners: Slide[] = paymentGuides.filter((g) => g.brand !== "anor").map((g) => ({
        id: `partner-${g.slug}`, kind: "partner", title: g.name === "Click" ? "Click to‘lovlar" : g.name,
        sub: `${g.category} · Qo‘llanma`, img: g.image, to: `/payment-guides/${g.slug}`,
      }));
      setSlides([...partners, ...mixed.slice(0, 8), ...news]);
    });
    return () => { on = false; };
  }, [region]);
  return slides;
}

const FILTERS = [["all", "Hammasi"], ["top", "TOP reklama"], ["organic", "E’lonlar"], ["news", "Yangiliklar"], ["partner", "Hamkorlar"]] as const;
function ClassifiedsCarousel({ region }: { region: string }) {
  const all = useSlides(region);
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("all");
  const slides = all && (filter === "all" ? all : all.filter((s) => s.kind === filter));
  const ref = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  useEffect(() => { setIdx(0); ref.current?.scrollTo({ left: 0 }); }, [filter]);
  const paused = useRef(false);
  useEffect(() => {
    if (!slides?.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      const el = ref.current; if (!el || paused.current) return;
      const next = (idx + 1) % slides.length;
      el.scrollTo({ left: (el.children[next] as HTMLElement)?.offsetLeft - 16, behavior: "smooth" });
    }, 4500);
    return () => clearInterval(t);
  }, [slides, idx]);
  const onScroll = () => { const el = ref.current; if (el) setIdx(Math.round(el.scrollLeft / ((el.children[0] as HTMLElement)?.offsetWidth + 12 || 1))); };

  return (
    <section>
      <div className="mb-2 flex items-center justify-between px-4"><h2 className="text-lg font-bold">E’lonlar doskasi</h2><Link to="/mobile-classifieds" className="flex items-center text-sm font-semibold text-primary">Barchasi <ChevronRight className="h-4 w-4" /></Link></div>
      <div className="mb-3 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
        {FILTERS.map(([id, label]) => <button key={id} onClick={() => setFilter(id)} className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${filter === id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>{label}</button>)}
      </div>
      {slides === null ? <div className="mx-4 h-44 animate-pulse rounded-3xl bg-muted" /> : !slides.length ? (
        <Link to="/mobile-classifieds" className="mx-4 flex items-center gap-3 rounded-3xl border border-dashed border-primary/40 bg-primary/5 p-5">
          <Megaphone className="h-8 w-8 text-primary" /><span className="flex-1"><span className="block font-bold">{filter === "all" ? "Bu hududda hali e’lon yo‘q" : "Bu bo‘limda hozircha bo‘sh"}</span><span className="text-sm text-muted-foreground">Birinchi bo‘lib e’lon bering — xizmatingizni yaqin bemorlar ko‘radi.</span></span><Plus className="text-primary" />
        </Link>
      ) : (
        <>
          <div ref={ref} onScroll={onScroll} onTouchStart={() => (paused.current = true)} onTouchEnd={() => setTimeout(() => (paused.current = false), 3000)}
            className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {slides.map((s, i) => {
              const body = (
                <div className={`relative h-44 overflow-hidden rounded-3xl transition-transform duration-500 ${i === idx ? "scale-100" : "scale-[0.96]"}`}>
                  <img src={s.img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-foreground/85 via-foreground/30 to-transparent" />
                  <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold ${s.kind === "top" ? "bg-background text-primary" : "bg-primary text-primary-foreground"}`}>{s.kind === "top" ? "Reklama · TOP" : s.kind === "partner" ? "Reklama · Hamkor" : s.kind === "news" ? "Yangilik" : "E’lon"}</span>
                  <div className="absolute inset-x-3 bottom-3 flex items-end gap-2 text-background">
                    <div className="min-w-0 flex-1"><p className="line-clamp-2 font-bold leading-tight">{s.title}</p><p className="truncate text-xs opacity-80">{s.sub}</p></div>
                    <span className="shrink-0 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground">Batafsil</span>
                  </div>
                </div>
              );
              return <div key={s.id} className="w-[86%] shrink-0 snap-start">{s.external ? <a href={s.to} target="_blank" rel="nofollow noopener noreferrer">{body}</a> : <Link to={s.to}>{body}</Link>}</div>;
            })}
          </div>
          <div className="mt-2 flex items-center justify-between px-4">
            <div className="flex gap-1.5">{slides.map((s, i) => <span key={s.id} className={`h-1.5 rounded-full transition-all ${i === idx ? "w-6 bg-primary" : "w-1.5 bg-muted-foreground/30"}`} />)}</div>
            <Button asChild size="sm" variant="outline" className="rounded-full"><Link to="/mobile-classifieds?tab=mine"><Plus />E’lon berish</Link></Button>
          </div>
        </>
      )}
    </section>
  );
}

/* ---------------- Menus ---------------- */
function Menus({ loc }: { loc: HomeLocation }) {
  const r = encodeURIComponent(loc.region);
  const items = [
    { icon: Users, label: "Shifokorlar", desc: "Mutaxassis va qabul", to: `/doctors?region=${r}`, tone: "border-secondary/20 bg-gradient-to-br from-secondary/15 to-secondary/5 text-secondary" },
    { icon: Hospital, label: "Klinikalar", desc: "Yaqin tibbiy markaz", to: `/clinics?region=${r}`, tone: "border-accent/20 bg-gradient-to-br from-accent/15 to-accent/5 text-accent" },
    { icon: Pill, label: "Dorixona", desc: "Dori va dorixonalar", to: `/pharmacies?region=${r}`, tone: "border-medical-green/20 bg-gradient-to-br from-medical-green/15 to-medical-green/5 text-medical-green" },
    { icon: FlaskConical, label: "Tahlillar", desc: "LIS va diagnostika", to: `/diagnostics?region=${r}`, tone: "border-medical-orange/20 bg-gradient-to-br from-medical-orange/15 to-medical-orange/5 text-medical-orange" },
    { icon: ClipboardCheck, label: "Testlar", desc: "Validatsiyalangan savol", to: "/mobile-health-tests", tone: "border-medical-purple/20 bg-gradient-to-br from-medical-purple/15 to-medical-purple/5 text-medical-purple" },
    { icon: HeartPulse, label: "Tibbiy karta", desc: "Hujjat va natijalar", to: "/mobile-profile?section=documents", tone: "border-destructive/20 bg-gradient-to-br from-destructive/15 to-destructive/5 text-destructive" },
    { icon: BookOpen, label: "Ensiklopediya", desc: "Ishonchli ma’lumot", to: "/medicine", tone: "border-primary/20 bg-gradient-to-br from-primary/15 to-primary/5 text-primary" },
    { icon: LayoutGrid, label: "Barchasi", desc: "Barcha xizmatlar", to: "/mobile-services", tone: "border-secondary/20 bg-gradient-to-br from-secondary/20 via-accent/10 to-medical-green/10 text-secondary" },
  ];
  return (
    <section className="px-4">
      <div className="mb-3 flex items-end justify-between"><div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Med ALL markazi</p><h2 className="mt-0.5 text-xl font-bold">Menyular</h2></div><Link to="/mobile-services" className="text-sm font-semibold text-primary">Barchasi</Link></div>
      <div className="grid grid-cols-2 gap-3">
        {items.map(({ icon: I, label, desc, to, tone }) => (
          <Link key={label} to={to} onClick={() => void hapticTap()} className={`group relative min-h-[126px] overflow-hidden rounded-3xl border p-4 shadow-sm transition-transform active:scale-[0.97] ${tone}`}>
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-card/80 shadow-sm"><I className="h-5 w-5" /></span>
            <ArrowUpRight className="absolute right-4 top-4 h-4 w-4 opacity-50 transition-transform group-active:translate-x-0.5" />
            <span className="mt-3 block font-bold text-foreground">{label}</span>
            <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{desc}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ---------------- Today's plan + 7-day streak ---------------- */
const dayKey = (d: Date) => `medall_plan_done_${d.toISOString().slice(0, 10)}`;
function readDone(d: Date): string[] { try { return JSON.parse(localStorage.getItem(dayKey(d)) || "[]"); } catch { return []; } }

function TodayPlan({ steps }: { steps?: number }) {
  const [meds, setMeds] = useState<PendingReminder[]>([]);
  const [done, setDone] = useState<string[]>(() => readDone(new Date()));
  useEffect(() => { void listReminders().then((r) => setMeds(r.filter((x) => x.kind === "med" && x.time).sort((a, b) => a.time!.localeCompare(b.time!)).slice(0, 3))); }, []);
  const toggle = (id: string) => { void hapticTap(); setDone((d) => { const n = d.includes(id) ? d.filter((x) => x !== id) : [...d, id]; try { localStorage.setItem(dayKey(new Date()), JSON.stringify(n)); } catch { /* */ } return n; }); };
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.now() - (6 - i) * 864e5); return i === 6 ? done.length > 0 : readDone(d).length > 0; });
  let streak = 0; for (let i = 6; i >= 0; i--) { if (week[i]) streak++; else if (i < 6) break; }
  const items = [
    { id: "pulse", label: "Puls o‘lchash", right: "", to: "/ai-vital-signs" },
    ...meds.map((m) => ({ id: `m${m.id}`, label: `${m.title.replace(/^💊\s*/, "")}`, right: m.time!, to: "" })),
    { id: "steps", label: `${STEP_GOAL.toLocaleString("uz")} qadam`, right: steps != null ? steps.toLocaleString("uz") : "—", to: "" },
    { id: "water", label: "2 l suv", right: "", to: "" },
  ];
  return (
    <section className="px-4">
      <div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-bold">Bugungi reja</h2>{streak > 1 && <span className="text-sm font-semibold text-primary">🔥 {streak} kun ketma-ket</span>}</div>
      <div className="overflow-hidden rounded-3xl border border-secondary/20 bg-gradient-to-br from-secondary/10 via-card to-accent/10 shadow-sm">
        <div className="space-y-2 p-2">
          {items.map((it) => {
            const checked = it.id === "steps" ? steps != null && steps >= STEP_GOAL : done.includes(it.id);
            return (
              <div key={it.id} className={`flex items-center gap-3 rounded-2xl border px-3 py-3 ${it.id === "pulse" ? "border-destructive/15 bg-destructive/5" : it.id === "steps" ? "border-medical-green/15 bg-medical-green/10" : it.id === "water" ? "border-secondary/15 bg-secondary/10" : "border-accent/15 bg-accent/10"}`}>
                <button aria-label={`${it.label} bajarildi`} onClick={() => it.id !== "steps" && toggle(it.id)} className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${checked ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{checked && <Check className="h-3.5 w-3.5" />}</button>
                {it.to && !checked ? <Link to={it.to} className="flex-1 text-sm text-primary">{it.label} →</Link> : <span className={`flex-1 text-sm ${checked ? "text-muted-foreground line-through" : ""}`}>{it.label}</span>}
                <span className="text-sm text-muted-foreground">{it.id === "water" ? <Droplets className="h-4 w-4 text-primary" /> : it.right}</span>
              </div>
            );
          })}
        </div>
        <div className="flex gap-1.5 px-4 pb-4 pt-1">{week.map((w, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${w ? "bg-primary" : "bg-primary/15"}`} />)}</div>
        {!meds.length && <div className="px-4 pb-3"><Link to="/mobile-appointments?panel=reminders" className="text-xs text-primary">+ Dori eslatmasini qo‘shish</Link></div>}
      </div>
    </section>
  );
}

/* ---------------- Next appointment ---------------- */
function NextVisit({ userId }: { userId?: string }) {
  const [v, setV] = useState<PatientVisit | null>(null);
  useEffect(() => {
    if (!userId) return;
    void fetchPatientVisits(userId).then((r) => setV(r.visits.filter((x) => x.date >= today() && !/cancel/i.test(x.status ?? "")).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0] ?? null));
  }, [userId]);
  if (!v) return null;
  const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
  const when = `${v.date === today() ? "Bugun" : v.date === tomorrow ? "Ertaga" : v.date}${v.time ? ` ${v.time.slice(0, 5)}` : ""}`;
  return (
    <section className="mx-4 flex items-center gap-3 rounded-3xl bg-primary/10 p-3">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><Stethoscope /></span>
      <Link to="/mobile-appointments" className="min-w-0 flex-1"><p className="text-sm font-semibold text-primary">{when}</p><p className="truncate text-sm">{v.title}{v.subtitle ? `, ${v.subtitle}` : ""}</p></Link>
      {v.address && <Button asChild size="sm"><a href={`https://yandex.uz/maps/?text=${encodeURIComponent(v.address)}`} target="_blank" rel="noopener noreferrer"><Navigation />Yo‘l</a></Button>}
    </section>
  );
}

/* ---------------- Health weather ---------------- */
function WeatherRow({ w, show }: { w: HealthWeather | null; show: (metric: WeatherMetric) => void }) {
  if (!w) return <div className="mx-4 h-14 animate-pulse rounded-2xl bg-muted" />;
  const aq = w.aqi != null ? aqiLevel(w.aqi) : null;
  const chip = "min-w-0 rounded-2xl border border-border bg-card px-3 py-2 text-left leading-tight shadow-sm transition-transform active:scale-95";
  return (
    <section className="space-y-2 px-4">
      <div className="grid w-full grid-cols-3 gap-2" aria-label="Sog‘liq ob-havosi">
        <button onClick={() => show("aqi")} className={`${chip} ${aq ? TONE[aq.tone] : ""}`}><span className="block text-[10px] opacity-80">Havo {w.aqi ?? "—"}</span><b className="text-xs">{aq?.label ?? "—"}</b></button>
        <button onClick={() => show("weather")} className={chip}><span className="block text-[10px] text-muted-foreground">UV</span><b>{w.uv != null ? w.uv.toFixed(1) : "—"}</b></button>
        <button onClick={() => show("forecast")} className={`${chip} text-primary`}><span className="block text-[10px] opacity-70">Prognoz</span><b className="text-xs">10 kun →</b></button>
      </div>
      <HealthWeatherAdviceList weather={w} onSelect={show} />
    </section>
  );
}

/* ---------------- Today's test ---------------- */
function TodayTest() {
  const t = HEALTH_TESTS[new Date().getDate() % HEALTH_TESTS.length];
  const cats = [["Ruhiy", "/mobile-health-tests?test=phq9"], ["Xavotir", "/mobile-health-tests?test=gad7"], ["Diabet", "/mobile-health-tests?test=findrisc"], ["Yurak", "/ai-health-risk"]];
  return (
    <section className="space-y-3 px-4">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-4">
        <Sparkles className="absolute right-4 top-4 h-6 w-6 text-primary/30" />
        <p className="text-xs font-bold uppercase tracking-wider text-primary">Bugungi test</p>
        <p className="mt-1 text-lg font-bold">{t.title}</p>
        <p className="text-sm text-muted-foreground">~{t.minutes} daqiqa · {t.questions.length} savol</p>
        <Button asChild className="mt-3 w-full"><Link to={`/mobile-health-tests?test=${t.id}`}>Boshlash</Link></Button>
      </div>
      <div className="flex gap-2 overflow-x-auto [scrollbar-width:none]">{cats.map(([l, to]) => <Link key={l} to={to} className="shrink-0 rounded-full border border-border bg-card px-4 py-1.5 text-sm">{l}</Link>)}</div>
    </section>
  );
}

/* ---------------- Family ---------------- */
function Family({ userId }: { userId?: string }) {
  const [rows, setRows] = useState<{ id: string; full_name: string; relationship: string }[] | null>(null);
  useEffect(() => {
    if (!userId) { setRows([]); return; }
    void supabase.from("family_members").select("id,full_name,relationship").eq("user_id", userId).limit(4).then(({ data }) => setRows(data ?? []));
  }, [userId]);
  if (rows === null) return null;
  return (
    <section className="mx-4 rounded-3xl border border-border bg-card p-4">
      <div className="mb-2 flex items-center justify-between"><h2 className="font-bold">Oilam</h2><Link to="/mobile-profile?section=family" className="text-sm text-primary">{rows.length ? "Barchasi" : "+ Qo‘shish"}</Link></div>
      {rows.length ? rows.map((r) => (
        <Link key={r.id} to="/mobile-profile?section=family" className="flex items-center gap-3 py-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">{r.full_name.charAt(0)}</span>
          <span className="flex-1"><span className="block text-sm font-semibold">{r.full_name}</span><span className="text-xs text-muted-foreground">{r.relationship}</span></span><ChevronRight className="h-4 w-4 text-muted-foreground" />
        </Link>
      )) : <p className="text-sm text-muted-foreground">Ota-ona va farzandlaringiz salomatligini bir joyda kuzating.</p>}
    </section>
  );
}

/* ---------------- Quick actions ---------------- */
function QuickActions() {
  const go = useNavigate();
  const items = [
    [HeartPulse, "Puls o‘lchash", "/ai-vital-signs"], [Bot, "Med AI", "/ai-orchestrator"], [Stethoscope, "Shifokor topish", "/doctors"],
    [ClipboardCheck, "Testlar", "/mobile-health-tests"], [Pill, "Dorixona", "/pharmacies"], [Phone, "Tez yordam 103", "tel:103"],
  ] as const;
  const tones = [
    "border-destructive/20 from-destructive/15 to-destructive/5 text-destructive",
    "border-accent/20 from-accent/20 to-accent/5 text-accent",
    "border-secondary/20 from-secondary/20 to-secondary/5 text-secondary",
    "border-medical-orange/20 from-medical-orange/20 to-medical-orange/5 text-medical-orange",
    "border-medical-green/20 from-medical-green/20 to-medical-green/5 text-medical-green",
    "border-destructive/30 from-destructive/20 to-destructive/5 text-destructive",
  ];
  return (
    <section className="px-4">
      <h2 className="mb-3 text-lg font-bold">Tezkor amallar</h2>
      <div className="grid grid-cols-3 gap-2">
        {items.map(([I, l, to], i) => (
          <button key={l} onClick={() => { void hapticTap(); if (to.startsWith("tel:")) window.location.href = to; else go(to); }}
            className={`flex min-h-[100px] flex-col items-center justify-center gap-2 rounded-2xl border p-3 text-center text-[13px] leading-snug font-medium active:scale-95 ${tones[i]} bg-gradient-to-br shadow-sm`}>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-card/80 shadow-sm"><I className="h-5 w-5" /></span>{l}
          </button>
        ))}
      </div>
    </section>
  );
}

/* ---------------- Page ---------------- */
export default function MobileNativeHome() {
  const { user, profile } = useAuth();
  const loc = useHomeLocation();
  const [locOpen, setLocOpen] = useState(false);
  const [weather, setWeather] = useState<HealthWeather | null>(null);
  const [weatherOpen, setWeatherOpen] = useState(false);
  const [weatherMetric, setWeatherMetric] = useState<WeatherMetric>("weather");
  useEffect(() => { let on = true; setWeather(null); fetchHealthWeather(loc.lat, loc.lng).then((w) => on && setWeather(w)).catch(() => on && setWeather(emptyHealthWeather())); return () => { on = false; }; }, [loc.lat, loc.lng]);
  const showWeather = (metric: WeatherMetric) => { void hapticTap(); setWeatherMetric(metric); setWeatherOpen(true); };
  const kp = weather?.kp != null ? kpLevel(weather.kp) : null;
  const vitals = useVitals(user?.id);
  const firstName = useMemo(() => (profile?.full_name || "").trim().split(/\s+/)[0], [profile?.full_name]);
  return (
    <div className="w-full min-w-0 space-y-5 bg-gradient-to-b from-secondary/5 via-background to-background pb-6">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 px-4 pb-3 app-safe-top backdrop-blur-xl">
        <div className="flex items-center gap-2 pt-2">
          <Link to="/" className="flex items-center gap-2">
            <img src={logoImg} alt="Med1.uz logotipi" className="h-8 w-8 rounded-xl object-contain" />
            <span className="font-heading text-lg font-bold text-foreground">
              Med1<span className="text-gradient">.uz</span>
            </span>
          </Link>
          <span className="flex-1" />
          <Link to="/mobile-appointments?panel=notifications" aria-label="Bildirishnomalar" className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card"><Bell className="h-5 w-5" /></Link>
        </div>
        <h1 className="mt-2 text-2xl font-bold">{greeting()}{firstName ? `, ${firstName}` : ""}</h1>
        <div className="mt-2 flex min-w-0 items-center gap-1.5" aria-label="Joylashuv va ob-havo">
          <button onClick={() => setLocOpen(true)} aria-label="Joylashuvni tanlash" className="flex min-w-0 flex-1 items-center gap-1 text-sm text-muted-foreground active:opacity-70">
            {loc.gps ? <Crosshair className="h-4 w-4 shrink-0 text-primary" /> : <MapPin className="h-4 w-4 shrink-0 text-primary" />}<span className="truncate">{shortLabel(loc)}{loc.gps ? " · GPS" : ""}</span><ChevronDown className="h-3.5 w-3.5 shrink-0" />
          </button>
          <button onClick={() => showWeather("weather")} aria-label="Harorat va ob-havo" className="flex shrink-0 items-center gap-1 rounded-full border border-secondary/20 bg-secondary/10 px-2 py-2 text-xs font-bold text-secondary active:scale-95"><Thermometer className="h-3.5 w-3.5" />{weather?.temp != null ? `${weather.temp > 0 ? "+" : ""}${Math.round(weather.temp)}°C` : "—°C"}</button>
          <button onClick={() => showWeather("kp")} aria-label="Kp magnit maydoni" className={`flex shrink-0 items-center gap-1 rounded-full border border-border px-2 py-2 text-xs font-bold active:scale-95 ${kp ? TONE[kp.tone] : "bg-muted text-muted-foreground"}`}><Zap className="h-3.5 w-3.5" />Kp {weather?.kp?.toFixed(1) ?? "—"}</button>
        </div>
      </header>
      <ScoreCard vitals={vitals} signedIn={!!user} />
      {vitals && <HealthMetricsGrid vitals={vitals} />}
      <WeatherRow w={weather} show={showWeather} />
      <SymptomQuickPicker />
      <TodayPlan steps={vitals?.steps} />
      <NextVisit userId={user?.id} />
      <ClassifiedsCarousel region={loc.region} />
      <TodayTest />
      <Family userId={user?.id} />
      <QuickActions />
      <Menus loc={loc} />
      <LazySection minHeight={280}><Suspense fallback={<div className="mx-4 h-48 rounded-3xl bg-muted" />}><HomeReelsCarousel /></Suspense></LazySection>
      <LazySection minHeight={200}><Suspense fallback={<div className="mx-4 h-40 rounded-3xl bg-muted" />}><ReferralGiftBanner /></Suspense></LazySection>
      <LocationSheet open={locOpen} onOpenChange={setLocOpen} current={loc} />
      <HealthWeatherExperience open={weatherOpen} onOpenChange={setWeatherOpen} weather={weather ?? emptyHealthWeather()} location={loc} initialMetric={weatherMetric} />
    </div>
  );
}

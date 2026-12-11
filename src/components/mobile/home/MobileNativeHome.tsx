import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell, BookOpen, BriefcaseBusiness, Check, ChevronDown, ChevronRight, ClipboardCheck, Crosshair, FlaskConical,
  Footprints, HeartPulse, Hospital, LayoutGrid, Loader2, MapPin, Megaphone, Moon, Pill, Plus, Stethoscope, Users,
} from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { uzbekistanRegions } from "@/data/uzbekistanRegions";
import { loadHomeLocation, saveHomeLocation, nearestRegion, regionCenter, shortLabel, type HomeLocation } from "@/lib/homeLocation";
import { fetchHealthWeather, aqiLevel, kpLevel, type HealthWeather } from "@/lib/healthWeather";
import { wellnessScore, scoreLabel } from "@/lib/healthScore";
import { fetchTopAds, type AdCampaign } from "@/lib/med1Top";
import { listReminders, type PendingReminder } from "@/lib/nativeHealth";
import { fetchPatientVisits, type PatientVisit } from "@/lib/patientRecords";
import { hapticTap } from "@/lib/nativeApp";
import c1 from "@/assets/mobile-features/classifieds-1.webp";
import c2 from "@/assets/mobile-features/classifieds-2.webp";
import c3 from "@/assets/mobile-features/classifieds-3.webp";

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
type Vitals = { sleepHours?: number; pulse?: number; steps?: number };
function useVitals(userId?: string) {
  const [v, setV] = useState<Vitals | null>(null);
  useEffect(() => {
    if (!userId) { setV({}); return; }
    let on = true;
    const since = new Date(Date.now() - 7 * 864e5).toISOString();
    supabase.from("health_records").select("record_type,recorded_at,value").eq("user_id", userId)
      .in("record_type", ["sleep_session", "vital_pulse", "activity_steps"]).gte("recorded_at", since)
      .order("recorded_at", { ascending: false }).limit(60)
      .then(({ data }) => {
        if (!on) return;
        const out: Vitals = {};
        for (const r of data ?? []) {
          const val = r.value as Record<string, number>;
          if (r.record_type === "sleep_session" && out.sleepHours == null) out.sleepHours = Number(val.hours);
          if (r.record_type === "vital_pulse" && out.pulse == null) out.pulse = Number(val.pulse);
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
  const R = 34, C = 2 * Math.PI * R;
  if (!vitals) return <div className="h-40 animate-pulse rounded-3xl bg-muted" />;
  return (
    <section className="relative overflow-hidden rounded-3xl border border-border bg-card p-4 shadow-sm">
      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-primary/10 blur-2xl" />
      <div className="flex items-center gap-4">
        <svg viewBox="0 0 80 80" className="h-24 w-24 shrink-0 -rotate-90">
          <circle cx="40" cy="40" r={R} className="fill-none stroke-primary/15" strokeWidth="8" />
          <circle cx="40" cy="40" r={R} className="fill-none stroke-primary transition-[stroke-dashoffset] duration-1000" strokeWidth="8" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - (score ?? 0) / 100)} />
          <text x="40" y="44" transform="rotate(90 40 40)" textAnchor="middle" className="fill-foreground text-[20px] font-bold">{score ?? "—"}</text>
        </svg>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Salomatlik darajasi</p>
          {score != null ? <p className="text-2xl font-bold text-primary">{scoreLabel(score)}</p>
            : <><p className="font-semibold">Ma’lumot hali yo‘q</p><Link to={signedIn ? "/ai-vital-signs" : "/auth?next=/"} className="text-sm text-primary">{signedIn ? "O‘lchov qo‘shish yoki Health Connect’ni ulash →" : "Kirib, ko‘rsatkichlarni kuzating →"}</Link></>}
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
        {[
          [Moon, "Uyqu", vitals.sleepHours != null ? `${Math.floor(vitals.sleepHours)}s ${Math.round((vitals.sleepHours % 1) * 60)}d` : "—"],
          [HeartPulse, "Puls", vitals.pulse != null ? String(Math.round(vitals.pulse)) : "—"],
          [Footprints, "Qadam", vitals.steps != null ? vitals.steps.toLocaleString("uz") : "—"],
        ].map(([Icon, label, value]) => {
          const I = Icon as typeof Moon;
          return <div key={label as string} className="rounded-xl bg-muted/60 px-2 py-2"><p className="flex items-center gap-1 text-[11px] text-muted-foreground"><I className="h-3 w-3" />{label as string}</p><p className="font-semibold">{value as string}</p></div>;
        })}
      </div>
    </section>
  );
}

/* ---------------- Classifieds carousel ---------------- */
type Slide = { id: string; kind: "top" | "organic"; title: string; sub: string; img: string; to: string; external?: boolean };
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
      setSlides(mixed.slice(0, 8));
    });
    return () => { on = false; };
  }, [region]);
  return slides;
}

function ClassifiedsCarousel({ region }: { region: string }) {
  const slides = useSlides(region);
  const ref = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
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
      <div className="mb-2 flex items-center justify-between px-4"><h2 className="text-lg font-bold">E’lonlar</h2><Link to="/mobile-classifieds" className="flex items-center text-sm font-semibold text-primary">Barchasi <ChevronRight className="h-4 w-4" /></Link></div>
      {slides === null ? <div className="mx-4 h-44 animate-pulse rounded-3xl bg-muted" /> : !slides.length ? (
        <Link to="/mobile-classifieds" className="mx-4 flex items-center gap-3 rounded-3xl border border-dashed border-primary/40 bg-primary/5 p-5">
          <Megaphone className="h-8 w-8 text-primary" /><span className="flex-1"><span className="block font-bold">Bu hududda hali e’lon yo‘q</span><span className="text-sm text-muted-foreground">Birinchi bo‘lib e’lon bering — xizmatingizni yaqin bemorlar ko‘radi.</span></span><Plus className="text-primary" />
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
                  <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold ${s.kind === "top" ? "bg-background text-primary" : "bg-primary text-primary-foreground"}`}>{s.kind === "top" ? "TOP · Reklama" : "E’lon"}</span>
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

/* ---------------- Today's plan ---------------- */
function TodayPlan({ userId, steps }: { userId?: string; steps?: number }) {
  const [meds, setMeds] = useState<PendingReminder[]>([]);
  const [visits, setVisits] = useState<PatientVisit[]>([]);
  const doneKey = `medall_plan_done_${today()}`;
  const [done, setDone] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(doneKey) || "[]"); } catch { return []; } });
  useEffect(() => { void listReminders().then((r) => setMeds(r.filter((x) => x.kind === "med" && x.time).sort((a, b) => a.time!.localeCompare(b.time!)).slice(0, 4))); }, []);
  useEffect(() => { if (userId) void fetchPatientVisits(userId).then((r) => setVisits(r.visits.filter((v) => v.date === today()))); }, [userId]);
  const toggle = (id: string) => { void hapticTap(); setDone((d) => { const n = d.includes(id) ? d.filter((x) => x !== id) : [...d, id]; try { localStorage.setItem(doneKey, JSON.stringify(n)); } catch { /* */ } return n; }); };
  const items = [
    ...meds.map((m) => ({ id: `m${m.id}`, label: m.title.replace(/^💊\s*/, ""), right: m.time!, icon: Pill, accent: false })),
    ...visits.map((v) => ({ id: `v${v.id}`, label: `Qabul: ${v.title}`, right: v.time?.slice(0, 5) ?? "Bugun", icon: Stethoscope, accent: true })),
    { id: "steps", label: `${STEP_GOAL.toLocaleString("uz")} qadam`, right: steps != null ? steps.toLocaleString("uz") : "—", icon: Footprints, accent: false },
  ];
  const stepsDone = steps != null && steps >= STEP_GOAL;
  return (
    <section className="px-4">
      <h2 className="mb-2 text-lg font-bold">Bugungi reja</h2>
      <div className="divide-y divide-border rounded-3xl border border-border bg-card">
        {items.map((it) => {
          const checked = it.id === "steps" ? stepsDone : done.includes(it.id);
          return (
            <button key={it.id} onClick={() => it.id !== "steps" && toggle(it.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${checked ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{checked && <Check className="h-3.5 w-3.5" />}</span>
              <span className={`flex-1 text-sm ${checked ? "text-muted-foreground line-through" : ""}`}>{it.label}</span>
              <span className={`text-sm ${it.accent ? "font-semibold text-primary" : "text-muted-foreground"}`}>{it.right}</span>
            </button>
          );
        })}
        {!meds.length && !visits.length && (
          <div className="flex gap-2 px-4 py-3"><Button asChild size="sm" variant="secondary"><Link to="/mobile-appointments?panel=reminders"><Pill />Dori eslatmasi</Link></Button><Button asChild size="sm" variant="secondary"><Link to="/doctors"><Stethoscope />Qabulga yozilish</Link></Button></div>
        )}
      </div>
    </section>
  );
}

/* ---------------- Health weather ---------------- */
function WeatherRow({ loc }: { loc: HomeLocation }) {
  const [w, setW] = useState<HealthWeather | null>(null);
  useEffect(() => { let on = true; setW(null); fetchHealthWeather(loc.lat, loc.lng).then((r) => on && setW(r)).catch(() => on && setW({})); return () => { on = false; }; }, [loc.lat, loc.lng]);
  if (!w) return <div className="mx-4 h-14 animate-pulse rounded-2xl bg-muted" />;
  const kp = w.kp != null ? kpLevel(w.kp) : null;
  const aq = w.aqi != null ? aqiLevel(w.aqi) : null;
  return (
    <section className="mx-4 flex items-center justify-between gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-sm">
      <span className="font-semibold">{w.temp != null ? `${Math.round(w.temp)}°` : "—"}</span>
      <span className={`rounded-full px-2 py-0.5 ${aq ? TONE[aq.tone] : ""}`}>AQI <b>{w.aqi ?? "—"}</b></span>
      <span className={`rounded-full px-2 py-0.5 ${kp ? TONE[kp.tone] : ""}`}>Kp <b>{w.kp ?? "—"}</b>{kp && kp.tone !== "good" ? ` ${kp.label}` : ""}</span>
      <span>UV <b>{w.uv != null ? Math.round(w.uv) : "—"}</b></span>
    </section>
  );
}

/* ---------------- Menus ---------------- */
function Menus({ loc }: { loc: HomeLocation }) {
  const r = encodeURIComponent(loc.region);
  const items = [
    [Users, "Shifokorlar", `/doctors?region=${r}`], [Hospital, "Klinikalar", `/clinics?region=${r}`], [Pill, "Dorixona", `/pharmacies?region=${r}`],
    [FlaskConical, "Tahlillar", `/diagnostics?region=${r}`], [ClipboardCheck, "Testlar", "/mobile-health-tests"], [HeartPulse, "Tibbiy karta", "/mobile-profile?section=documents"],
    [BookOpen, "Ensiklopediya", "/medicine"], [LayoutGrid, "Barchasi", "/mobile-services"],
  ] as const;
  return (
    <section className="px-4">
      <h2 className="mb-3 text-lg font-bold">Menyular</h2>
      <div className="grid grid-cols-4 gap-y-4">
        {items.map(([I, label, to], i) => (
          <Link key={label} to={to} onClick={() => void hapticTap()} className="flex flex-col items-center gap-1.5 text-center">
            <span className={`flex h-14 w-14 items-center justify-center rounded-2xl ${i === 7 ? "border border-border bg-card" : "bg-primary/10"} text-primary transition-transform active:scale-90`}><I className="h-6 w-6" /></span>
            <span className="text-[11px] leading-tight">{label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ---------------- Tests & family teasers ---------------- */
function Teasers() {
  return (
    <section className="grid grid-cols-2 gap-3 px-4">
      <Link to="/mobile-health-tests" className="rounded-3xl bg-gradient-to-br from-primary to-primary/70 p-4 text-primary-foreground">
        <ClipboardCheck className="h-6 w-6" /><p className="mt-3 font-bold">Salomatlik testlari</p><p className="text-xs opacity-85">PHQ-9 · GAD-7 · FINDRISC</p>
      </Link>
      <Link to="/mobile-profile?section=family" className="rounded-3xl border border-border bg-card p-4">
        <Users className="h-6 w-6 text-primary" /><p className="mt-3 font-bold">Oila salomatligi</p><p className="text-xs text-muted-foreground">Yaqinlaringiz ko‘rsatkichlari</p>
      </Link>
    </section>
  );
}

/* ---------------- Page ---------------- */
export default function MobileNativeHome() {
  const { user, profile } = useAuth();
  const loc = useHomeLocation();
  const [locOpen, setLocOpen] = useState(false);
  const vitals = useVitals(user?.id);
  const firstName = useMemo(() => (profile?.full_name || "").trim().split(/\s+/)[0], [profile?.full_name]);
  return (
    <div className="space-y-6 pb-6">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 px-4 pb-3 app-safe-top backdrop-blur-xl">
        <div className="flex items-center gap-2 pt-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Plus className="h-5 w-5" strokeWidth={3} /></span>
          <span className="font-extrabold tracking-wide">MED ALL</span>
          <span className="mx-1 h-5 w-px bg-border" /><span className="flex-1 font-semibold">Bosh sahifa</span>
          <Link to="/mobile-appointments?panel=notifications" aria-label="Bildirishnomalar" className="rounded-full p-2"><Bell className="h-5 w-5" /></Link>
        </div>
        <div className="mt-3 flex gap-2">
          <button onClick={() => { void hapticTap(); window.dispatchEvent(new Event("medall:open-business")); }} className="flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-md active:scale-95">
            <BriefcaseBusiness className="h-4 w-4" /> Med ALL Business
          </button>
          <button onClick={() => setLocOpen(true)} className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-border bg-card px-3 py-2.5 text-sm active:scale-95">
            {loc.gps ? <Crosshair className="h-4 w-4 shrink-0 text-primary" /> : <MapPin className="h-4 w-4 shrink-0 text-primary" />}
            <span className="flex-1 truncate text-left">{loc.gps ? `${shortLabel(loc)} · GPS` : shortLabel(loc)}</span><ChevronDown className="h-4 w-4 shrink-0" />
          </button>
        </div>
      </header>
      <p className="px-4 text-base text-muted-foreground">{greeting()}{firstName ? <>, <b className="text-foreground">{firstName}</b></> : null}</p>
      <div className="px-4"><ScoreCard vitals={vitals} signedIn={!!user} /></div>
      <ClassifiedsCarousel region={loc.region} />
      <TodayPlan userId={user?.id} steps={vitals?.steps} />
      <WeatherRow loc={loc} />
      <Menus loc={loc} />
      <Teasers />
      <LocationSheet open={locOpen} onOpenChange={setLocOpen} current={loc} />
    </div>
  );
}

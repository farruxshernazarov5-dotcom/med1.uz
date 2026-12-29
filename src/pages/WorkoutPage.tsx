import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Bluetooth, Heart, Loader2, Pause, Play, TriangleAlert, X } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { bleSupported, connectBleHeartRate } from "@/lib/vitals/wearables";
import { goBackSafe } from "@/lib/safeBack";
import { NumberDialog, PnGate, PnLoading, pnBtn, pnGhost } from "@/components/mobile/wellness/pn";
import { fmt } from "@/lib/wellness/nutrition";
import { estimateKcal, pulseState } from "@/lib/wellness/sportPlan";
import { latestOf, useBodyLog, useDiet, useHereWeather, useMedicalContext, useSportPlan, useWellnessActions } from "@/lib/wellness/wellnessData";

const clock = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
const glass = "border border-pn-ink/10 bg-pn-ink/[0.06] backdrop-blur-md";
const TONE = { idle: "text-pn-mute", low: "text-pn-fat", ok: "text-pn-ok", near: "text-pn-xe", high: "text-pn-sugar" };

function Session() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const weather = useHereWeather();
  const medical = useMedicalContext();
  const diet = useDiet();
  const body = useBodyLog();
  const plan = useSportPlan(weather.data);
  const actions = useWellnessActions();
  const exercise = plan.exercises.find((e) => e.id === params.get("ex") && e.tone === "ok") ?? plan.exercises[0];
  const planned = (exercise.minutes ?? plan.minutes) * 60;

  // Elapsed time is derived from clock timestamps, so a locked screen or a backgrounded app does not lose time.
  const [startedAt] = useState(() => Date.now());
  const [paused, setPaused] = useState<number | null>(null);
  const pausedTotal = useRef(0);
  const pausedRef = useRef(false);
  pausedRef.current = paused != null;
  const [now, setNow] = useState(Date.now());
  const [bpm, setBpm] = useState<number | null>(null);
  const beats = useRef<number[]>([]);
  const [sensor, setSensor] = useState<"off" | "busy" | "on">("off");
  const stopSensor = useRef<() => void>();
  const [dialog, setDialog] = useState<"" | "pulse" | "leave" | "bad">("");
  const [saving, setSaving] = useState(false);
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), 500); return () => window.clearInterval(id); }, []);
  useEffect(() => {
    let lock: { release: () => Promise<void> } | undefined;
    void (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen").then((l) => { lock = l; }).catch(() => undefined);
    return () => { void lock?.release(); stopSensor.current?.(); };
  }, []);
  if (medical.isLoading || diet.isLoading) return <PnLoading />;

  const elapsed = Math.max(0, ((paused ?? now) - startedAt - pausedTotal.current) / 1000);
  const record = (value: number) => { setBpm(value); if (!pausedRef.current) beats.current.push(value); };
  const state = pulseState(bpm, plan.zone);
  const weight = latestOf(body.data, "weight_kg")?.weight_kg;
  const kcal = estimateKcal(exercise.met, elapsed, weight);
  const avg = beats.current.length ? Math.round(beats.current.reduce((a, b) => a + b, 0) / beats.current.length) : null;
  const max = beats.current.length ? Math.max(...beats.current) : null;
  const toggle = () => { if (paused == null) setPaused(Date.now()); else { pausedTotal.current += Date.now() - paused; setPaused(null); } };
  const connect = async () => {
    setSensor("busy");
    try { const dev = await connectBleHeartRate((value) => record(value), () => setSensor("off")); stopSensor.current = () => (dev as { disconnect?: () => void } | undefined)?.disconnect?.(); setSensor("on"); }
    catch { setSensor("off"); toast.error("Puls datchigi ulanmadi. Bluetooth yoqilganini tekshiring yoki pulsni qo‘lda kiriting."); }
  };
  const finish = async () => {
    if (elapsed < 60) { goBackSafe(navigate, "/sport"); return; }
    setSaving(true);
    try {
      await actions.saveWorkout({ activity: exercise.name, plannedMin: Math.round(planned / 60), durationSec: Math.round(elapsed), kcal, avgBpm: avg, maxBpm: max, zoneLow: plan.zone?.low ?? null, zoneHigh: plan.zone?.high ?? null, indoor: plan.indoor });
      toast.success("Mashq kundalikka yozildi");
      navigate("/wellness/results", { replace: true });
    } catch { toast.error("Saqlanmadi. Internetni tekshirib, «Tugatish»ni qayta bosing — vaqt yo‘qolmadi."); setSaving(false); }
  };
  const C = 2 * Math.PI * 86;
  // Pulse scale: grey below the zone, green zone, amber and red above it.
  const span = plan.zone ? { from: plan.zone.low - 10, to: plan.zone.high + 25 } : null;
  const marker = bpm && span ? Math.min(98, Math.max(0, ((bpm - span.from) / (span.to - span.from)) * 100)) : null;

  return (
    <div className="mx-auto w-full max-w-md px-5 pb-28 pt-2 app-safe-top">
      <header className="flex min-h-11 items-center justify-between gap-3 pt-2">
        <div><h1 className="text-[17px] font-semibold tracking-tight">{exercise.name}</h1><p className={`flex items-center gap-1.5 text-xs ${paused == null ? "text-pn-ok" : "text-pn-xe"}`}><span className={`h-2 w-2 rounded-full ${paused == null ? "animate-pulse bg-pn-ok" : "bg-pn-xe"}`} />{paused == null ? "Jonli" : "Pauza"}</p></div>
        <button type="button" aria-label="Yopish" onClick={() => (elapsed < 60 ? goBackSafe(navigate, "/sport") : setDialog("leave"))} className={`grid h-11 w-11 place-items-center rounded-full ${glass}`}><X className="h-[18px] w-[18px]" /></button>
      </header>

      <div className="relative mx-auto mt-4 h-[236px] w-[236px]" role="timer" aria-label={`O‘tgan vaqt ${clock(elapsed)}, reja ${clock(planned)}`}>
        <div className="absolute inset-6 rounded-full shadow-[0_0_70px_hsl(var(--pn-sport-2)/0.35)]" aria-hidden />
        <svg viewBox="0 0 200 200" className="absolute inset-0 -rotate-90" aria-hidden>
          <defs><linearGradient id="workout-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="hsl(var(--pn-sport))" /><stop offset="1" stopColor="hsl(var(--pn-xe))" /></linearGradient></defs>
          <circle cx="100" cy="100" r="86" fill="none" stroke="hsl(var(--pn-ink) / 0.08)" strokeWidth="12" />
          <circle cx="100" cy="100" r="86" fill="none" stroke="url(#workout-ring)" strokeWidth="12" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, elapsed / planned))} />
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center"><div><p className="text-[52px] font-semibold leading-none tracking-tight tabular-nums">{clock(elapsed)}</p><p className="mt-2 text-sm tabular-nums text-pn-mute">/ {clock(planned)}</p></div></div>
      </div>
      {elapsed >= planned && <p role="status" className="mt-3 text-center text-sm font-semibold text-pn-ok">Reja bajarildi — tugatishingiz mumkin</p>}

      <section className={`mt-6 rounded-2xl p-4 ${glass}`} aria-label="Puls">
        <div className="flex items-baseline justify-between">
          <p className="text-[40px] font-semibold leading-none tabular-nums">{bpm ?? "—"}<span className="ml-1.5 text-base font-medium text-pn-mute">bpm</span></p>
          <Heart className={`h-[22px] w-[22px] text-pn-sport ${bpm && paused == null ? "animate-pulse" : ""}`} />
        </div>
        {span && <>
          <div className="relative mt-4 flex h-2 gap-1" aria-hidden>
            <span className="rounded-full bg-pn-ink/15" style={{ flex: 10 }} /><span className="rounded-full bg-pn-ok" style={{ flex: plan.zone!.high - plan.zone!.low }} /><span className="rounded-full bg-pn-xe" style={{ flex: 10 }} /><span className="rounded-full bg-pn-sport" style={{ flex: 15 }} />
            {marker != null && <span className="absolute -top-1 h-4 w-4 rounded-full border-2 border-pn-ok bg-pn-ink transition-all" style={{ left: `${marker}%` }} />}
          </div>
          <div className="mt-2 flex justify-between text-[11px] tabular-nums text-pn-mute" aria-hidden><span>{plan.zone!.low}</span><span>{plan.zone!.high}</span><span>{plan.zone!.high + 20}</span></div>
        </>}
        <p className={`mt-2 text-sm font-medium ${TONE[state.tone]}`} aria-live="polite">{state.tone === "ok" || state.tone === "low" || state.tone === "idle" ? state.text : plan.zone ? `Zona: ${plan.zone.low}–${plan.zone.high}` : ""}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => setDialog("pulse")} className={`${pnGhost} !min-h-10 !px-4 !text-xs`}>Pulsni kiritish</button>
          {bleSupported() && sensor !== "on" && <button type="button" disabled={sensor === "busy"} onClick={connect} className={`${pnGhost} !min-h-10 !px-4 !text-xs`}>{sensor === "busy" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bluetooth className="h-3.5 w-3.5" />}Datchikni ulash</button>}
          {sensor === "on" && <span className="inline-flex min-h-10 items-center gap-1.5 text-xs text-pn-ok"><Bluetooth className="h-3.5 w-3.5" />Datchik ulangan</span>}
        </div>
      </section>

      {(state.tone === "near" || state.tone === "high") && (
        <div role="alert" className={`mt-3 flex items-center gap-3 rounded-2xl border px-4 py-3 ${state.tone === "high" ? "border-pn-sport/50 bg-pn-sport/15 text-pn-sugar" : "border-pn-xe/40 bg-pn-xe/15 text-pn-xe"}`}><TriangleAlert className="h-5 w-5 shrink-0" /><p className="text-sm">{state.text}</p></div>
      )}

      <dl className="mt-3 grid grid-cols-3 gap-2">
        {[["Kaloriya", fmt(kcal), "kkal"], ["O‘rtacha puls", avg ? String(avg) : "—", ""], ["Maks. puls", max ? String(max) : "—", ""]].map(([label, value, unit]) => (
          <div key={label} className={`rounded-2xl p-3 ${glass}`}><dt className="text-[11px] text-pn-mute">{label}</dt><dd className="mt-1 text-lg font-semibold tabular-nums">{value}{unit && <span className="ml-1 text-xs font-normal">{unit}</span>}</dd></div>
        ))}
      </dl>

      <div className="mt-5 flex gap-3">
        <button type="button" onClick={toggle} className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pn-sport to-pn-sport-2 text-base font-semibold shadow-[0_8px_24px_-10px_hsl(var(--pn-sport-2)/0.6)] active:scale-[0.98]">{paused == null ? <><Pause className="h-[18px] w-[18px] fill-current" />Pauza</> : <><Play className="h-[18px] w-[18px] fill-current" />Davom etish</>}</button>
        <button type="button" disabled={saving} onClick={finish} className={`h-14 rounded-2xl px-5 text-sm font-medium ${glass}`}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Tugatish"}</button>
      </div>
      <button type="button" onClick={() => { if (paused == null) setPaused(Date.now()); setDialog("bad"); }} className="mt-3 min-h-11 w-full text-center text-sm font-semibold text-pn-sugar underline">O‘zimni yomon his qilyapman</button>
      <p className="mt-2 text-center text-xs text-pn-mute">{elapsed < 60 ? "1 daqiqadan qisqa mashq kundalikka yozilmaydi" : "Tugagach natija kundalikka va shifokor hisobotiga yoziladi"}. Kaloriya taxminiy.</p>

      <NumberDialog open={dialog === "pulse"} onOpenChange={(v) => !v && setDialog("")} title="Pulsni kiriting" hint="Bilak yoki bo‘yinda 15 soniya sanab, 4 ga ko‘paytiring." unit="bpm" min={35} max={230} step={1} onSave={(v) => record(Math.round(v))} />
      <Dialog open={dialog === "leave"} onOpenChange={(v) => !v && setDialog("")}>
        <DialogContent className="max-w-sm rounded-[24px] border-pn-ink/10 bg-pn-card text-pn-ink">
          <DialogTitle>Mashqdan chiqasizmi?</DialogTitle>
          <DialogDescription className="text-pn-mute">{clock(elapsed)} mashq qildingiz. Saqlasangiz, kundalik va hisobotga yoziladi.</DialogDescription>
          <div className="grid gap-2"><button type="button" disabled={saving} onClick={finish} className={`${pnBtn} bg-pn-food text-pn-ink`}>Saqlab chiqish</button><button type="button" onClick={() => goBackSafe(navigate, "/sport")} className={pnGhost}>Saqlamasdan chiqish</button></div>
        </DialogContent>
      </Dialog>
      <Dialog open={dialog === "bad"} onOpenChange={(v) => !v && setDialog("")}>
        <DialogContent className="max-w-sm rounded-[24px] border-pn-sport/40 bg-pn-card text-pn-ink">
          <DialogTitle>Mashq to‘xtatildi</DialogTitle>
          <DialogDescription className="text-pn-ink/80">O‘tiring va sekin nafas oling. Ko‘krakda og‘riq, nafas qisishi, bosh aylanishi yoki hushdan ketish hissi 5 daqiqada o‘tmasa — darhol tez yordam chaqiring.</DialogDescription>
          <div className="grid gap-2"><a href="tel:103" className={`${pnBtn} bg-pn-sport text-pn-ink`}>103 ga qo‘ng‘iroq qilish</a><button type="button" disabled={saving} onClick={finish} className={pnGhost}>Mashqni tugatish</button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function WorkoutPage() {
  return <div className="pn-page !bg-pn-deep"><PnGate next="/sport"><Session /></PnGate></div>;
}

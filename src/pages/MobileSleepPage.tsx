import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowUpRight, BedDouble, Moon, Sparkles, TriangleAlert } from "lucide-react";
import { SleepAutoCard } from "@/components/mobile/SleepAutoCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { goBackSafe } from "@/lib/safeBack";
import { HealthScoreGauge } from "@/components/mobile/home/HealthScoreGauge";
import { formatSleep, needsSleepAttention, nightsFromRecords, sleepAdvice, sleepBand, sleepWeekSummary, type SleepNight, type SleepPartKey } from "@/lib/vitals/sleepScore";

const PART_LABEL: Record<SleepPartKey, string> = {
  duration: "Davomiylik",
  efficiency: "Samaradorlik",
  stages: "Uyqu fazalari",
  recovery: "Tungi tiklanish",
  quality: "O‘z bahoyingiz",
};
const TONE = { good: "bg-medical-green", ok: "bg-secondary", warn: "bg-medical-orange", bad: "bg-destructive" };
const DAYS = ["Ya", "Du", "Se", "Ch", "Pa", "Ju", "Sh"];
const QUALITY = ["Juda yomon", "Yomon", "O‘rtacha", "Yaxshi", "A’lo"];

const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function partDetail(n: SleepNight, key: SleepPartKey) {
  if (key === "duration") return formatSleep(n.asleepMin);
  if (key === "efficiency") return `${Math.round((n.asleepMin / (n.inBedMin ?? n.asleepMin)) * 100)}%`;
  if (key === "stages") return `Chuqur ${Math.round(((n.deepMin ?? 0) / n.asleepMin) * 100)}% · REM ${Math.round(((n.remMin ?? 0) / n.asleepMin) * 100)}%`;
  if (key === "recovery") return `${n.nightPulse} / ${n.dayPulse} bpm`;
  return QUALITY[(n.quality ?? 3) - 1];
}

function Week({ nights, selected, onSelect }: { nights: SleepNight[]; selected?: string; onSelect: (date: string) => void }) {
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });
  return (
    <section className="rounded-3xl border border-border bg-card p-4" aria-labelledby="sleep-week">
      <h2 id="sleep-week" className="font-bold">So‘nggi 7 kecha</h2>
      <p className="text-xs text-muted-foreground">Kechani bosing — yuqorida uning tafsiloti ochiladi.</p>
      <div className="mt-4 grid grid-cols-7 gap-2">
        {days.map((d) => {
          const n = nights.find((x) => x.date === dateKey(d));
          return (
            <button key={dateKey(d)} type="button" disabled={!n} aria-pressed={!!n && n.date === selected} aria-label={n ? `${d.getDate()}-kun, indeks ${n.score}` : `${d.getDate()}-kun, ma’lumot yo‘q`} onClick={() => n && onSelect(n.date)}
              className={`flex flex-col items-center gap-1 rounded-xl p-1 text-center ${n && n.date === selected ? "bg-primary/10 ring-1 ring-primary" : ""}`}>
              <span className="text-[11px] font-semibold">{n ? n.score : "—"}</span>
              <div className="flex h-24 w-full items-end overflow-hidden rounded-xl bg-muted">
                {n && <div className={`w-full rounded-xl ${TONE[sleepBand(n.score).tone]}`} style={{ height: `${Math.max(8, n.score)}%` }} />}
              </div>
              <span className="text-[11px] text-muted-foreground">{DAYS[d.getDay()]}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function Summary({ nights }: { nights: SleepNight[] }) {
  const s = sleepWeekSummary(nights);
  if (!s) return null;
  const cell = (label: string, value: string, note?: string) => (
    <div className="rounded-2xl bg-muted p-3"><p className="text-[11px] text-muted-foreground">{label}</p><p className="mt-0.5 text-lg font-bold">{value}</p>{note && <p className="text-[11px] text-muted-foreground">{note}</p>}</div>
  );
  return (
    <section className="rounded-3xl border border-border bg-card p-4" aria-labelledby="sleep-summary" data-testid="sleep-summary">
      <h2 id="sleep-summary" className="font-bold">Haftalik xulosa</h2>
      <p className="text-xs text-muted-foreground">Faqat yozilgan {s.nights} ta kecha bo‘yicha; ma’lumotsiz kechalar hisobga olinmaydi.</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {cell("O‘rtacha indeks", `${s.avgScore}/100`, s.trend == null ? sleepBand(s.avgScore).label : s.trend === 0 ? "O‘tgan hafta bilan bir xil" : `O‘tgan haftadan ${s.trend > 0 ? "+" : "−"}${Math.abs(s.trend)}`)}
        {cell("O‘rtacha uyqu", formatSleep(s.avgMin), "Maqsad: 7–9 soat")}
        {cell("Uyqu qarzi", s.debtMin ? formatSleep(s.debtMin) : "Yo‘q", "7 soatga yetmagan vaqt")}
        {cell("Yotish tartibi", s.bedtimeSpreadMin == null ? "—" : s.bedtimeSpreadMin <= 30 ? "Barqaror" : s.bedtimeSpreadMin <= 60 ? "O‘rtacha" : "Notekis", s.bedtimeSpreadMin == null ? "Kamida 3 kecha kerak" : `Farq ±${s.bedtimeSpreadMin} daqiqa`)}
      </div>
      {s.bedtimeSpreadMin != null && s.bedtimeSpreadMin > 60 && <p className="mt-3 text-xs text-muted-foreground">Yotish vaqti kundan kunga bir soatdan ko‘p farq qilmoqda. Har kuni bir xil vaqtda yotish indeksni eng tez ko‘taradi.</p>}
    </section>
  );
}

function ManualEntry({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [bed, setBed] = useState("23:00");
  const [wake, setWake] = useState("07:00");
  const [quality, setQuality] = useState(4);
  const [error, setError] = useState("");
  const save = useMutation({
    mutationFn: async () => {
      const [bh, bm] = bed.split(":").map(Number), [wh, wm] = wake.split(":").map(Number);
      const end = new Date(); end.setHours(wh, wm, 0, 0);
      if (end.getTime() > Date.now()) end.setDate(end.getDate() - 1);
      const start = new Date(end); start.setHours(bh, bm, 0, 0);
      if (start >= end) start.setDate(start.getDate() - 1);
      const asleepMin = Math.round((end.getTime() - start.getTime()) / 60000);
      if (asleepMin < 60 || asleepMin > 16 * 60) throw new Error("Yotish va uyg‘onish vaqtini tekshiring.");
      const { error: e } = await supabase.from("health_records").insert({
        user_id: userId, record_type: "sleep_session", recorded_at: start.toISOString(),
        value: { hours: Math.round((asleepMin / 60) * 10) / 10, asleepMin, start: start.toISOString(), end: end.toISOString(), quality, source: "manual" },
      } as never);
      if (e) throw new Error("Saqlab bo‘lmadi. Qayta urinib ko‘ring.");
    },
    onSuccess: () => { setError(""); void qc.invalidateQueries({ queryKey: ["sleep-nights"] }); },
    onError: (e: Error) => setError(e.message),
  });
  return (
    <section className="rounded-3xl border border-border bg-card p-4" aria-labelledby="sleep-manual">
      <h2 id="sleep-manual" className="flex items-center gap-2 font-bold"><BedDouble className="h-5 w-5 text-medical-purple" />Kechagi uyquni qo‘lda kiritish</h2>
      <p className="mt-1 text-xs text-muted-foreground">Smart soat bo‘lmasa: indeks davomiylik va o‘z bahoyingizdan hisoblanadi.</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="text-sm font-medium">Yotdim<input type="time" value={bed} onChange={(e) => setBed(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-input bg-background px-3" /></label>
        <label className="text-sm font-medium">Uyg‘ondim<input type="time" value={wake} onChange={(e) => setWake(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-input bg-background px-3" /></label>
      </div>
      <p className="mt-3 text-sm font-medium">Qanday dam oldingiz?</p>
      <div className="mt-1 grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Uyqu sifati">
        {QUALITY.map((label, i) => (
          <button key={label} type="button" role="radio" aria-checked={quality === i + 1} aria-label={label} onClick={() => setQuality(i + 1)}
            className={`h-11 rounded-xl border text-sm font-bold ${quality === i + 1 ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}>{i + 1}</button>
        ))}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{QUALITY[quality - 1]}</p>
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
      <Button className="mt-3 h-11 w-full" disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? "Saqlanmoqda…" : "Saqlash va indeksni hisoblash"}</Button>
    </section>
  );
}

export default function MobileSleepPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const nightsQuery = useQuery({
    queryKey: ["sleep-nights", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const since = new Date(Date.now() - 14 * 864e5).toISOString();
      const { data, error } = await supabase.from("health_records").select("recorded_at,value").eq("user_id", user!.id)
        .eq("record_type", "sleep_session").gte("recorded_at", since).order("recorded_at", { ascending: false }).limit(60);
      if (error) throw error;
      return nightsFromRecords(data ?? []);
    },
  });
  const nights = nightsQuery.data ?? [];
  const [picked, setPicked] = useState<string>();
  const last = nights.find((n) => n.date === picked) ?? nights[0];
  const band = last ? sleepBand(last.score) : null;

  return (
    <main className="mx-auto min-h-screen max-w-lg bg-background pb-28">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-border bg-background/95 px-2 py-2 backdrop-blur app-safe-top">
        <Button variant="ghost" size="icon" onClick={() => goBackSafe(navigate)} aria-label="Orqaga"><ArrowLeft /></Button>
        <div><p className="text-xs text-primary">Salomatlik markazi</p><h1 className="text-lg font-bold">Uyqu indeksi</h1></div>
      </header>

      <div className="space-y-4 p-4">
        {!user ? (
          <section className="rounded-3xl border border-border bg-card p-6 text-center">
            <Moon className="mx-auto h-10 w-10 text-medical-purple" />
            <p className="mt-3 font-bold">Uyqu indeksini kuzatish uchun hisobga kiring</p>
            <Button asChild className="mt-4"><Link to="/auth?next=/sleep">Kirish</Link></Button>
          </section>
        ) : nightsQuery.isLoading ? (
          <div className="h-64 animate-pulse rounded-[2rem] bg-muted" />
        ) : nightsQuery.isError ? (
          <section role="alert" className="rounded-3xl border border-destructive/40 bg-destructive/5 p-4 text-sm">
            Uyqu ma’lumotlarini yuklab bo‘lmadi. <button className="font-bold underline" onClick={() => void nightsQuery.refetch()}>Qayta urinish</button>
          </section>
        ) : (
          <>
            <section className="relative overflow-hidden rounded-[2rem] bg-hero-gradient px-4 pb-4 pt-3 text-center text-primary-foreground shadow-hero">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-foreground/60">{last ? `${last === nights[0] ? "Oxirgi kecha" : "Tanlangan kecha"} · ${last.date.slice(8)}.${last.date.slice(5, 7)}` : "Uyqu indeksi"}</p>
              <HealthScoreGauge score={last?.score ?? null} />
              <p className="-mt-2 text-base font-bold" data-testid="sleep-band">{last && band ? `${band.label} · ${formatSleep(last.asleepMin)}` : "Hali uyqu ma’lumoti yo‘q"}</p>
              <p className="mt-1 text-xs text-primary-foreground/70">{last ? (last.source === "manual" ? "Qo‘lda kiritilgan" : "Soatdan avtomatik olingan") : "Soatni ulang yoki pastda kechagi uyquni kiriting"}</p>
            </section>

            <SleepAutoCard userId={user.id} hasAuto={nights.some((n) => n.source && n.source !== "manual")} />

            {needsSleepAttention(nights) && (
              <section role="alert" className="flex gap-3 rounded-3xl border border-medical-orange/40 bg-medical-orange/10 p-4 text-sm">
                <TriangleAlert className="h-5 w-5 shrink-0 text-medical-orange" />
                <p><b>Ikki kecha ketma-ket indeks 65 dan past.</b> Bugun 22:30 gacha yoting, kechqurun kofein va ekrandan saqlaning. Holat bir hafta davom etsa, shifokor bilan maslahatlashing.</p>
              </section>
            )}

            {last && (
              <section className="rounded-3xl border border-border bg-card p-4" aria-labelledby="sleep-parts">
                <h2 id="sleep-parts" className="font-bold">Indeks nimadan tuzilgan</h2>
                <ul className="mt-3 space-y-3">
                  {last.parts.map((p) => (
                    <li key={p.key}>
                      <div className="flex items-baseline justify-between gap-2 text-sm"><span className="font-semibold">{PART_LABEL[p.key]}</span><span className="text-xs text-muted-foreground">{partDetail(last, p.key)} · {Math.round(p.points)}/{p.max}</span></div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(p.points / p.max) * 100}%` }} /></div>
                    </li>
                  ))}
                </ul>
                {(last.deepMin || last.remMin || last.lightMin) ? (
                  <div className="mt-4">
                    <div className="flex h-3 overflow-hidden rounded-full bg-muted" role="img" aria-label="Uyqu fazalari ulushi">
                      <span className="bg-primary" style={{ flexGrow: last.deepMin ?? 0 }} /><span className="bg-medical-purple" style={{ flexGrow: last.remMin ?? 0 }} /><span className="bg-secondary" style={{ flexGrow: last.lightMin ?? 0 }} /><span className="bg-medical-orange" style={{ flexGrow: last.awakeMin ?? 0 }} />
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">Chuqur {formatSleep(last.deepMin ?? 0)} · REM {formatSleep(last.remMin ?? 0)} · Yengil {formatSleep(last.lightMin ?? 0)} · Uyg‘oq {formatSleep(last.awakeMin ?? 0)}</p>
                  </div>
                ) : <p className="mt-3 text-xs text-muted-foreground">Fazalar va tungi puls faqat smart soat ma’lumoti bo‘lganda hisobga olinadi.</p>}
              </section>
            )}

            {last && (
              <section className="rounded-3xl border border-border bg-card p-4" aria-labelledby="sleep-advice">
                <h2 id="sleep-advice" className="font-bold">Tavsiyalar</h2>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">{sleepAdvice(last).map((a) => <li key={a}>{a}</li>)}</ul>
                <p className="mt-3 text-xs text-muted-foreground">Indeks tashxis emas — o‘zingizni kuzatish uchun yo‘l-yo‘riq.</p>
              </section>
            )}

            <Summary nights={nights} />

            <Week nights={nights} selected={last?.date} onSelect={setPicked} />

            <ManualEntry userId={user.id} />

            {last && (
              <Link to="/ai-orchestrator" state={{ homeSymptomDraft: `So‘nggi kechadagi uyqu indeksim ${last.score}/100 (${formatSleep(last.asleepMin)}). So‘nggi 7 kecha: ${nights.slice(0, 7).map((n) => n.score).join(", ")}. Uyqumni yaxshilash bo‘yicha tavsiya bering. Yetishmayotgan ma’lumotlarni o‘ylab topmang.` }} className="flex items-center gap-3 rounded-3xl border border-accent/20 bg-gradient-to-r from-accent/15 to-secondary/10 p-4 active:scale-[0.98]">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent"><Sparkles className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1"><span className="block font-bold">Med AI dan uyqu tahlili</span><span className="block text-xs text-muted-foreground">Tayyor so‘rovni tekshirib, o‘zingiz yuborasiz</span></span>
                <ArrowUpRight className="h-5 w-5 shrink-0 text-accent" />
              </Link>
            )}
          </>
        )}
      </div>
    </main>
  );
}

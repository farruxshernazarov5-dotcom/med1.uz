import { Link } from "react-router-dom";
import { sleepBand } from "@/lib/vitals/sleepScore";
import { Activity, ArrowUpRight, Droplets, Flame, Footprints, Gauge, HeartPulse, Moon, Sparkles } from "lucide-react";

export type HomeVitals = {
  sleepHours?: number;
  /** Sleep index 0–100 of the latest night. */
  sleepScore?: number;
  pulse?: number;
  steps?: number;
  spo2?: number;
  bloodPressure?: string;
  hrv?: number;
  calories?: number;
};

const trackingPath = "/mobile-profile?section=health&detail=tracking";

/** Real measurements and working destinations only — no locked demo metrics. */
export function HealthMetricsGrid({ vitals }: { vitals: HomeVitals }) {
  const items = [
    { icon: Moon, label: "Uyqu indeksi", value: vitals.sleepScore != null ? `${vitals.sleepScore} ball · ${sleepBand(vitals.sleepScore).label}${vitals.sleepHours != null ? ` · ${vitals.sleepHours.toFixed(1)} s` : ""}` : "Aniqlash", to: "/sleep", tone: "text-medical-purple bg-medical-purple/10" },
    { icon: HeartPulse, label: "Puls", value: vitals.pulse != null ? `${Math.round(vitals.pulse)} bpm` : "Kamera bilan", to: "/ai-vital-signs", tone: "text-destructive bg-destructive/10" },
    { icon: Footprints, label: "Qadamlar", value: vitals.steps != null ? vitals.steps.toLocaleString("uz") : "Health Connect", to: trackingPath, tone: "text-secondary bg-secondary/10" },
    { icon: Droplets, label: "Kislorod SpO₂", value: vitals.spo2 != null ? `${Math.round(vitals.spo2)}%` : "O‘lchash", to: "/ai-vital-signs", tone: "text-medical-green bg-medical-green/10" },
    { icon: Gauge, label: "Qon bosimi", value: vitals.bloodPressure ?? "Qo‘shish", to: "/ai-vital-signs", tone: "text-primary bg-primary/10" },
    { icon: Activity, label: "HRV / Stress", value: vitals.hrv != null ? `${Math.round(vitals.hrv)} ms` : "Vital AI", to: "/ai-vital-signs", tone: "text-accent bg-accent/10" },
    { icon: Flame, label: "Kaloriya", value: vitals.calories != null ? `${Math.round(vitals.calories)} kkal` : "Health Connect", to: trackingPath, tone: "text-medical-orange bg-medical-orange/10" },
  ];
  return (
    <section className="px-4" aria-labelledby="health-center-title">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Haqiqiy ko‘rsatkichlar</p><h2 id="health-center-title" className="mt-0.5 text-xl font-bold">Salomatlik markazi</h2></div>
        <Link to={trackingPath} className="shrink-0 text-sm font-semibold text-primary">Monitoring</Link>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {items.map(({ icon: Icon, label, value, to, tone }) => (
          <Link key={label} to={to} className="group relative min-w-0 rounded-3xl border border-border bg-card p-4 shadow-sm transition-transform active:scale-[0.97]">
            <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${tone}`}><Icon className="h-5 w-5" /></span>
            <ArrowUpRight className="absolute right-4 top-4 h-4 w-4 text-muted-foreground" />
            <span className="mt-3 block text-sm font-semibold">{label}</span>
            <span className="mt-0.5 block truncate text-xs text-muted-foreground">{value}</span>
          </Link>
        ))}
      </div>
      <Link to="/ai-orchestrator" state={{ homeSymptomDraft: "So‘nggi 7 kundagi uyqu, puls, qadamlar, SpO2, qon bosimi va faollik ko‘rsatkichlarim asosida umumiy holatimni tahlil qiling. Yetishmayotgan ma’lumotlarni o‘ylab topmang." }} className="mt-3 flex items-center gap-3 rounded-3xl border border-accent/20 bg-gradient-to-r from-accent/15 to-secondary/10 p-4 active:scale-[0.98]">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent"><Sparkles className="h-5 w-5" /></span>
        <span className="min-w-0 flex-1"><span className="block font-bold">Med AI dan haftalik xulosa</span><span className="block text-xs text-muted-foreground">Mavjud ko‘rsatkichlaringizni tekshirib, so‘rovni o‘zingiz yuborasiz</span></span>
        <ArrowUpRight className="h-5 w-5 shrink-0 text-accent" />
      </Link>
    </section>
  );
}

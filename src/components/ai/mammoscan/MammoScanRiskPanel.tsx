import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Compass,
  Layers,
  Ruler,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  normalizeMammoRiskDistribution,
  type AcrDensity,
  type MammoRadiomicsMetrics,
  type MammoScanTelemetry,
} from "@/lib/mammoScanVision";

interface MammoScanRiskPanelProps {
  riskLevel: "normal" | "attention" | "critical";
  summary: string;
  telemetry?: MammoScanTelemetry;
  metrics?: MammoRadiomicsMetrics | null;
}

const BIRADS_DESCRIPTIONS: Record<string, string> = {
  "0": "To'liq emas — qo'shimcha proyeksiya yoki UTT zarur",
  "1": "Normal — patologik o'zgarish aniqlanmadi",
  "2": "Yaxshi sifatli (benign) topilma",
  "3": "Ehtimol yaxshi sifatli — 6 oylik nazorat tavsiya etiladi",
  "4A": "Past malignlik shubhasi — biopsiya ko'rib chiqiladi",
  "4B": "O'rtacha malignlik shubhasi — biopsiya tavsiya etiladi",
  "4C": "Yuqori malignlik shubhasi — shoshilinch biopsiya zarur",
  "5": "Malignlik ehtimoli juda yuqori — onkomammolog ko'rigi shart",
  "6": "Biopsiya bilan tasdiqlangan jarayon",
};

const ACR_LABELS: Record<AcrDensity, string> = {
  A: "ACR A · Yog'li to'qima (<25%)",
  B: "ACR B · Tarqoq fibroglandulyar (25–50%)",
  C: "ACR C · Geterogen zich (50–75%)",
  D: "ACR D · Juda zich to'qima (>75%)",
};

const CALC_LABELS: Record<string, string> = {
  none: "Aniqlanmadi",
  benign: "Yaxshi sifatli kalsifikatlar",
  suspicious: "Shubhali mikrokalsifikatlar",
  clustered: "Guruhlangan (klasterli) mikrokalsifikat",
};

const MARGIN_LABELS: Record<string, string> = {
  none: "Tugun aniqlanmadi",
  circumscribed: "Aniq tekis chegara",
  obscured: "Yashirin / to'silgan",
  microlobulated: "Mikrolobulyar",
  indistinct: "Noaniq chegara",
  spiculated: "Spikulyar (nurli) chegara",
};

const SYMMETRY_LABELS: Record<string, string> = {
  symmetric: "Simmetrik",
  asymmetric: "Asimmetriya mavjud",
  focal_asymmetry: "Fokal asimmetriya",
  unknown: "Bir tomonlama / baholanmadi",
};

export default function MammoScanRiskPanel({
  riskLevel,
  summary,
  telemetry,
  metrics,
}: MammoScanRiskPanelProps) {
  const dist = normalizeMammoRiskDistribution(telemetry?.riskDistribution, riskLevel);
  const primaryPct =
    riskLevel === "critical"
      ? dist.highRisk
      : riskLevel === "attention"
      ? Math.max(dist.highRisk, dist.benignOrLowRisk)
      : dist.normal;

  const riskMeta =
    riskLevel === "critical"
      ? {
          label: "Yuqori xavf / Shoshilinch mammolog",
          accent: "text-rose-400",
          stroke: "#f43f5e",
          pill: "bg-rose-500/15 text-rose-300 border-rose-500/40",
          Icon: ShieldAlert,
        }
      : riskLevel === "attention"
      ? {
          label: "O'rtacha xavf / Qo'shimcha tekshiruv",
          accent: "text-amber-400",
          stroke: "#f59e0b",
          pill: "bg-amber-500/15 text-amber-300 border-amber-500/40",
          Icon: AlertTriangle,
        }
      : {
          label: "Past xavf / Skrining norma",
          accent: "text-emerald-400",
          stroke: "#10b981",
          pill: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
          Icon: CheckCircle2,
        };

  const RiskIcon = riskMeta.Icon;
  const birads = telemetry?.biradsCategory || (riskLevel === "critical" ? "4B" : riskLevel === "attention" ? "3" : "1");
  const acrDensity: AcrDensity = telemetry?.acrDensity || metrics?.estimatedAcrDensity || "B";
  const arcRadius = 46;
  const arcLength = Math.PI * arcRadius;
  const dashOffset = arcLength * (1 - Math.max(0, Math.min(100, primaryPct)) / 100);

  return (
    <div className="space-y-3 text-slate-100">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-4 shadow-lg">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <RiskIcon className={`w-4 h-4 ${riskMeta.accent} flex-shrink-0`} />
            <h3 className="text-sm font-semibold text-slate-100">
              BI-RADS va AI onkomammologiya bahosi
            </h3>
          </div>
          <Badge variant="outline" className={`text-[10px] font-semibold ${riskMeta.pill}`}>
            {riskMeta.label}
          </Badge>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 mb-3 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md bg-pink-500/20 border border-pink-500/40 px-2 py-0.5 text-xs font-bold text-pink-200">
              BI-RADS {birads}
            </span>
            <span className="inline-flex items-center rounded-md bg-cyan-500/15 border border-cyan-500/35 px-2 py-0.5 text-[11px] font-medium text-cyan-200">
              {ACR_LABELS[acrDensity]}
            </span>
          </div>
          <div className="text-xs font-semibold text-pink-300">
            {telemetry?.primaryCategory || BIRADS_DESCRIPTIONS[birads] || "Mammografiya AI skrining bahosi"}
          </div>
          <p className="text-xs text-slate-300 leading-relaxed line-clamp-4">{summary}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-3 items-center">
          <div className="flex flex-col items-center justify-center">
            <svg viewBox="0 0 120 72" className="w-28 h-16 overflow-visible">
              <path d="M 14 62 A 46 46 0 0 1 106 62" fill="none" stroke="#1e293b" strokeWidth="9" strokeLinecap="round" />
              <path
                d="M 14 62 A 46 46 0 0 1 106 62"
                fill="none"
                stroke={riskMeta.stroke}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={arcLength}
                strokeDashoffset={dashOffset}
                className="transition-all duration-700"
              />
              <text x="60" y="54" textAnchor="middle" className="fill-slate-100 text-[18px] font-bold">
                {Math.round(primaryPct)}%
              </text>
            </svg>
            <span className="text-[10px] text-slate-400 text-center -mt-1">
              {riskLevel === "normal" ? "Normal ehtimoli" : "AI skrining indeksi"}
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Xavfli shubha (BI-RADS 4–5)</span>
                <span className="font-mono font-semibold text-rose-400">{dist.highRisk}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full rounded-full bg-rose-500 transition-all" style={{ width: `${dist.highRisk}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Yaxshi sifatli / Kuzatuv (2–3)</span>
                <span className="font-mono font-semibold text-amber-400">{dist.benignOrLowRisk}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: `${dist.benignOrLowRisk}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Normal (BI-RADS 1)</span>
                <span className="font-mono font-semibold text-emerald-400">{dist.normal}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${dist.normal}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-4 shadow-lg">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-pink-400" />
            <h3 className="text-sm font-semibold text-slate-100">
              Mammografiya radiomika biomarkerlari
            </h3>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            FOV {metrics?.fovMm ?? 240}mm · FFDM
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
              <span>O'choq maydoni</span>
              <Layers className="w-3.5 h-3.5 text-pink-400" />
            </div>
            <div className="text-base font-bold font-mono text-slate-100">
              {metrics ? `${metrics.lesionAreaCm2} cm²` : "—"}
            </div>
            <div className="text-[10px] text-slate-400">
              {metrics ? `${metrics.lesionPixels} px · taxminiy` : "Tasvir kutilmoqda"}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
              <span>Ekvivalent diametr</span>
              <Ruler className="w-3.5 h-3.5 text-violet-400" />
            </div>
            <div className="text-base font-bold font-mono text-slate-100">
              {metrics ? `${metrics.equivalentDiameterMm} mm` : "—"}
            </div>
            <div className="text-[10px] text-slate-400">240mm detektor kalibratsiyasi</div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
              <span>Mikrokalsifikatlar</span>
              <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            </div>
            <div className="text-xs font-semibold text-sky-300 leading-snug">
              {CALC_LABELS[telemetry?.microcalcifications ?? "none"]}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {metrics ? `Filtr nuqtalari: ${metrics.microcalcHotspots}` : "Yuqori chastotali filtr"}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
              <span>Kvadrant / Joylashuv</span>
              <Compass className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-xs font-semibold text-pink-200 leading-snug">
              {telemetry?.quadrant || "Umumiy skrin"}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {SYMMETRY_LABELS[telemetry?.symmetryStatus ?? "unknown"]}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
            <div className="text-[11px] text-slate-400 mb-1">Fibroglandulyar zichlik</div>
            <div className="text-base font-bold font-mono text-slate-100">
              {metrics ? `${metrics.densityPercent}%` : "—"}
            </div>
            <div className="text-[10px] text-cyan-300">ACR {acrDensity} toifasi</div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
            <div className="text-[11px] text-slate-400 mb-1">Chegara / Spikulyatsiya</div>
            <div className="text-xs font-semibold text-slate-100 leading-snug">
              {MARGIN_LABELS[telemetry?.massMargins ?? "none"]}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {metrics ? `Solidity: ${metrics.solidity} · Doira: ${metrics.circularity}` : "Morfometriya"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
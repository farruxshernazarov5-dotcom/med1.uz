import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  HeartPulse,
  ShieldAlert,
  Wind,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  evaluateCardiothoracicRatio,
  normalizePulmoRiskDistribution,
  type PulmoRadiomicsMetrics,
  type PulmoScanTelemetry,
  type PulmoZoneSeverity,
} from "@/lib/pulmoScanVision";

interface PulmoScanRiskPanelProps {
  riskLevel: "normal" | "attention" | "critical";
  summary: string;
  telemetry?: PulmoScanTelemetry;
  metrics?: PulmoRadiomicsMetrics | null;
}

const PARENCHYMA_LABELS: Record<string, string> = {
  normal: "O'zgarishsiz (tiniq)",
  infiltrate: "Infiltrativ o'zgarish",
  consolidation: "Konsolidatsiya (zichlashuv)",
  ggo: "Muzli shisha (GGO)",
  fibrosis: "Fibroz / chandiq o'zgarish",
  emphysema: "Emfizema / giperaeratsiya",
  nodule: "Tugun / nodul shubhasi",
  mixed: "Aralash parenximal o'zgarish",
};

const PLEURA_LABELS: Record<string, string> = {
  normal: "Bo'shliq erkin, burchaklar o'tkir",
  effusion: "Plevral suyuqlik (gidrotoraks)",
  pneumothorax: "Pnevmotoraks shubhasi",
  thickening: "Plevral qalinlashuv / chandiqlanish",
  hydropneumothorax: "Gidropnevmotoraks shubhasi",
};

const MEDIASTINUM_LABELS: Record<string, string> = {
  normal: "O'rta chiziqda, kengaymagan",
  widened: "Mediastinum kengaygan",
  shifted_left: "Chapga siljigan",
  shifted_right: "O'ngga siljigan",
  lymphadenopathy: "Limfa tugunlari kattalashuvi shubhasi",
};

const HILUM_LABELS: Record<string, string> = {
  normal: "Tuzilmasi saqlangan",
  peribronchial_thickening: "Peribronxial qalinlashuv",
  bronchiectasis: "Bronxoektaz belgilari",
  hilar_enlargement: "Hilus kengayishi",
};

const ZONE_STYLE: Record<PulmoZoneSeverity, { label: string; cls: string }> = {
  normal: { label: "Me'yorda", cls: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" },
  mild: { label: "Yengil", cls: "border-amber-500/35 bg-amber-500/10 text-amber-300" },
  moderate: { label: "O'rtacha", cls: "border-orange-500/40 bg-orange-500/15 text-orange-300" },
  severe: { label: "Jiddiy", cls: "border-rose-500/45 bg-rose-500/15 text-rose-300" },
};

const EXPOSURE_LABEL: Record<PulmoRadiomicsMetrics["exposureQuality"], string> = {
  good: "Yaxshi ekspozitsiya",
  underexposed: "Yorug'lik past (yumshoq)",
  overexposed: "Haddan tashqari yorug'",
};

export default function PulmoScanRiskPanel({
  riskLevel,
  summary,
  telemetry,
  metrics,
}: PulmoScanRiskPanelProps) {
  const dist = normalizePulmoRiskDistribution(telemetry?.riskDistribution, riskLevel);
  const ctr = evaluateCardiothoracicRatio(telemetry?.cardiothoracicRatioPct, telemetry?.viewProjection ?? "PA");

  const riskMeta =
    riskLevel === "critical"
      ? { label: "Shoshilinch pulmonolog / radiolog ko'rigi", pill: "bg-rose-500/15 text-rose-300 border-rose-500/40", Icon: ShieldAlert }
      : riskLevel === "attention"
      ? { label: "Kuzatuv va aniqlashtirish tavsiya etiladi", pill: "bg-amber-500/15 text-amber-300 border-amber-500/40", Icon: AlertTriangle }
      : { label: "O'tkir patologik belgi aniqlanmadi", pill: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40", Icon: CheckCircle2 };

  const zones = telemetry?.zones ?? {
    rightUpper: "normal",
    rightMiddle: "normal",
    rightLower: "normal",
    leftUpper: "normal",
    leftMiddle: "normal",
    leftLower: "normal",
  };

  const zoneCards: { key: keyof typeof zones; name: string }[] = [
    { key: "rightUpper", name: "O'ng yuqori" },
    { key: "leftUpper", name: "Chap yuqori" },
    { key: "rightMiddle", name: "O'ng o'rta" },
    { key: "leftMiddle", name: "Chap o'rta" },
    { key: "rightLower", name: "O'ng pastki" },
    { key: "leftLower", name: "Chap pastki" },
  ];

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950 text-slate-100 p-4 space-y-4 shadow-xl min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Wind className="w-4 h-4 text-sky-400" />
          <h2 className="text-sm font-semibold text-white">PulmoScan AI · Xavf va To'qima Paneli</h2>
        </div>
        {telemetry?.lungRadsCategory && telemetry.lungRadsCategory !== "N/A" && (
          <Badge variant="outline" className="border-sky-500/40 bg-sky-500/10 text-sky-300 text-xs">
            Lung-RADS {telemetry.lungRadsCategory}
          </Badge>
        )}
      </div>

      <div className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${riskMeta.pill}`}>
        <riskMeta.Icon className="w-4 h-4 shrink-0" />
        <span>{telemetry?.primaryCategory || riskMeta.label}</span>
      </div>

      {/* Risk distribution */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-[11px] text-slate-400">
          <span>Ehtimollik taqsimoti</span>
          {telemetry?.aiConfidence ? <span>Ishonch: {telemetry.aiConfidence}%</span> : null}
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden flex">
          <div style={{ width: `${dist.highRisk}%` }} className="bg-rose-500" />
          <div style={{ width: `${dist.moderateOrInflammatory}%` }} className="bg-amber-400" />
          <div style={{ width: `${dist.normal}%` }} className="bg-emerald-500" />
        </div>
        <div className="grid grid-cols-3 gap-1 text-[10px] text-slate-300">
          <span>Yuqori: {dist.highRisk}%</span>
          <span className="text-center">Yallig'lanish: {dist.moderateOrInflammatory}%</span>
          <span className="text-right">Normal: {dist.normal}%</span>
        </div>
      </div>

      {/* 6 Lung Zones Grid */}
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-slate-300">6 ta o'pka zonasi bo'yicha holat</p>
        <div className="grid grid-cols-2 gap-1.5">
          {zoneCards.map((z) => {
            const st = ZONE_STYLE[zones[z.key]] ?? ZONE_STYLE.normal;
            return (
              <div key={z.key} className={`rounded-lg border px-2.5 py-1.5 flex items-center justify-between text-xs ${st.cls}`}>
                <span className="font-medium">{z.name}</span>
                <span className="text-[11px] opacity-90">{st.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tissue, Cavity/Pleura, Heart/Mediastinum, Chest Wall */}
      <div className="grid gap-2 text-xs">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 space-y-1">
          <p className="text-[11px] text-slate-400">O'pka to'qimasi (Parenxima)</p>
          <p className="font-medium text-slate-100">
            {PARENCHYMA_LABELS[telemetry?.parenchymaStatus ?? "normal"] ?? telemetry?.parenchymaStatus ?? "Ko'rib chiqildi"}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 space-y-1">
          <p className="text-[11px] text-slate-400">Plevra bo'shlig'i va kaverna (Bo'shliq)</p>
          <p className="font-medium text-slate-100">
            {PLEURA_LABELS[telemetry?.pleuralSpaceStatus ?? "normal"] ?? telemetry?.pleuralSpaceStatus ?? "Erkin"}
          </p>
          {telemetry?.cavityPresent && (
            <p className="text-[11px] text-rose-300">
              Bo'shliq/kaverna belgisi: {telemetry.cavityDescription || "Aniqlashtirish zarur"}
            </p>
          )}
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <HeartPulse className="w-3.5 h-3.5 text-sky-400" />
            <span>Mediastinum, bronx va yurak (CTR)</span>
          </div>
          <p className="font-medium text-slate-100">
            {MEDIASTINUM_LABELS[telemetry?.mediastinumStatus ?? "normal"] ?? telemetry?.mediastinumStatus} ·{" "}
            {HILUM_LABELS[telemetry?.hilumBronchiStatus ?? "normal"] ?? telemetry?.hilumBronchiStatus}
          </p>
          <p className={`text-[11px] ${ctr.status === "attention" ? "text-amber-300" : "text-slate-300"}`}>
            CTR: {ctr.label}
          </p>
        </div>
        {telemetry?.chestWallDiaphragm && (
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 space-y-1">
            <p className="text-[11px] text-slate-400">Ko'krak devori, qovurg'alar va diafragma</p>
            <p className="font-medium text-slate-100">{telemetry.chestWallDiaphragm}</p>
          </div>
        )}
      </div>

      {/* On-device visual metrics */}
      {metrics && (
        <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-2.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Activity className="w-3.5 h-3.5 text-sky-400" />
            <span>Tasvir texnik ko'rsatkichlari (qurilmada)</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-[11px]">
            <div>
              <span className="text-slate-400 block">O'ng / Chap</span>
              <span className="font-mono text-slate-200">{metrics.rightFieldDensity}% / {metrics.leftFieldDensity}%</span>
            </div>
            <div>
              <span className="text-slate-400 block">Asimmetriya</span>
              <span className="font-mono text-slate-200">{metrics.asymmetryPct}%</span>
            </div>
            <div>
              <span className="text-slate-400 block">Ekspozitsiya</span>
              <span className="text-slate-200">{EXPOSURE_LABEL[metrics.exposureQuality]}</span>
            </div>
          </div>
        </div>
      )}

      {summary && (
        <p className="text-xs leading-relaxed text-slate-300 border-t border-slate-800 pt-3">
          {summary}
        </p>
      )}
    </div>
  );
}
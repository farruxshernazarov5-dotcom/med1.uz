import { useState, type MouseEvent } from "react";
import {
  Crosshair,
  Flame,
  Layers,
  RotateCcw,
  Ruler,
  ScanLine,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  calculateMammoRulerMm,
  DEFAULT_MAMMO_FOV_MM,
  type MammoPipelineStageKey,
  type MammoRoi,
  type MammoScanTelemetry,
  type MammoVisionPipelineResult,
} from "@/lib/mammoScanVision";

type ViewerLayer = "diagnostic" | "heatmap" | "microcalc" | "contours" | "raw";

interface MammoScanViewerProps {
  imageSrc: string;
  pipeline: MammoVisionPipelineResult | null;
  telemetry?: MammoScanTelemetry;
  projectionLabel?: string;
}

const LAYER_TABS: { id: ViewerLayer; label: string }[] = [
  { id: "diagnostic", label: "Tashxis qatlami" },
  { id: "heatmap", label: "Issiqlik filtri" },
  { id: "microcalc", label: "Mikrokalsifikat" },
  { id: "contours", label: "Tugun konturi" },
  { id: "raw", label: "Asl tasvir" },
];

export default function MammoScanViewer({
  imageSrc,
  pipeline,
  telemetry,
  projectionLabel,
}: MammoScanViewerProps) {
  const [layer, setLayer] = useState<ViewerLayer>("diagnostic");
  const [selectedStage, setSelectedStage] = useState<MammoPipelineStageKey | null>(null);
  const [heatmapOpacity, setHeatmapOpacity] = useState<number>(75);
  const [laserActive, setLaserActive] = useState<boolean>(true);
  const [rulerMode, setRulerMode] = useState<boolean>(false);
  const [rulerPoints, setRulerPoints] = useState<{ x: number; y: number }[]>([]);
  const [zoom, setZoom] = useState<number>(100);

  const rois: MammoRoi[] = telemetry?.regionsOfInterest ?? [];
  const fovMm = pipeline?.metrics.fovMm ?? DEFAULT_MAMMO_FOV_MM;
  const rulerMm =
    rulerPoints.length === 2
      ? calculateMammoRulerMm(rulerPoints[0], rulerPoints[1], fovMm)
      : null;

  const handleCanvasClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!rulerMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    setRulerPoints((prev) => (prev.length >= 2 ? [{ x, y }] : [...prev, { x, y }]));
  };

  const handleReset = () => {
    setLayer("diagnostic");
    setSelectedStage(null);
    setHeatmapOpacity(75);
    setZoom(100);
    setRulerPoints([]);
    setRulerMode(false);
  };

  const resolveBaseImage = (): string => {
    if (selectedStage && pipeline?.stages[selectedStage]?.dataUrl) {
      return pipeline.stages[selectedStage].dataUrl;
    }
    if (!pipeline) return imageSrc;
    if (layer === "raw") return pipeline.stages.raw.dataUrl || imageSrc;
    if (layer === "microcalc") return pipeline.stages.microcalc.dataUrl || imageSrc;
    if (layer === "contours") return pipeline.stages.contours.dataUrl || imageSrc;
    return pipeline.stages.clahe.dataUrl || pipeline.stages.windowed.dataUrl || imageSrc;
  };

  const showHeatmapOverlay =
    !selectedStage &&
    pipeline?.stages.heatmap.dataUrl &&
    (layer === "heatmap" || layer === "diagnostic");
  const showRoiOverlay = !selectedStage && (layer === "diagnostic" || layer === "contours" || layer === "microcalc");

  const acrClass = telemetry?.acrDensity ?? pipeline?.metrics.estimatedAcrDensity ?? "B";
  const viewHud = (telemetry?.viewProjection && telemetry.viewProjection !== "unknown"
    ? telemetry.viewProjection
    : projectionLabel || "CC / MLO").toUpperCase();

  return (
    <div className="space-y-3 text-slate-100">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-3 sm:p-4 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Layers className="w-3.5 h-3.5 text-pink-400" />
            <span className="font-medium">Ko'rish qatlami:</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {LAYER_TABS.map((tab) => {
              const active = !selectedStage && layer === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSelectedStage(null);
                    setLayer(tab.id);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors border ${
                    active
                      ? "bg-pink-500/20 border-pink-400/60 text-pink-200"
                      : "bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 py-2.5 text-xs">
          <div className="flex items-center gap-2 min-w-[160px] flex-1 max-w-[240px]">
            <Flame className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
            <span className="text-slate-400 whitespace-nowrap">Issiqlik:</span>
            <Slider
              value={[heatmapOpacity]}
              min={0}
              max={100}
              step={5}
              onValueChange={(v) => setHeatmapOpacity(v[0] ?? 75)}
              className="flex-1"
            />
            <span className="font-mono text-pink-300 w-9 text-right">{heatmapOpacity}%</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 ml-auto">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setLaserActive((v) => !v)}
              className={`h-7 px-2.5 text-xs border-slate-700 ${
                laserActive
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50"
                  : "bg-slate-950 text-slate-300"
              }`}
            >
              <ScanLine className="w-3.5 h-3.5 mr-1" /> Lazer skan
            </Button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setRulerMode((v) => !v);
                setRulerPoints([]);
              }}
              className={`h-7 px-2.5 text-xs border-slate-700 ${
                rulerMode
                  ? "bg-pink-500/20 text-pink-200 border-pink-400/60"
                  : "bg-slate-950 text-slate-300"
              }`}
            >
              <Ruler className="w-3.5 h-3.5 mr-1" /> Chizg'ich
            </Button>

            <Button type="button" size="icon" variant="outline" aria-label="Yaqinlashtirish" onClick={() => setZoom((z) => Math.min(220, z + 20))} className="h-7 w-7 bg-slate-950 border-slate-700 text-slate-300">
              <ZoomIn className="w-3.5 h-3.5" />
            </Button>
            <Button type="button" size="icon" variant="outline" aria-label="Uzoqlashtirish" onClick={() => setZoom((z) => Math.max(100, z - 20))} className="h-7 w-7 bg-slate-950 border-slate-700 text-slate-300">
              <ZoomOut className="w-3.5 h-3.5" />
            </Button>
            <Button type="button" size="icon" variant="outline" aria-label="Asl holatga qaytarish" onClick={handleReset} className="h-7 w-7 bg-slate-950 border-slate-700 text-slate-300">
              <RotateCcw className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-black flex items-center justify-center min-h-[320px] sm:min-h-[410px]">
          <div
            onClick={handleCanvasClick}
            className={`relative inline-block max-w-full select-none transition-transform duration-200 ${
              rulerMode ? "cursor-crosshair" : "cursor-default"
            }`}
            style={{ transform: `scale(${zoom / 100})` }}
          >
            <img
              src={resolveBaseImage()}
              alt="Mammografiya tasviri"
              className="block max-h-[420px] max-w-full w-auto object-contain mx-auto"
              draggable={false}
            />

            {showHeatmapOverlay && pipeline && (
              <img
                src={pipeline.stages.heatmap.dataUrl}
                alt="Evristik issiqlik xaritasi"
                className="absolute inset-0 w-full h-full object-contain pointer-events-none mix-blend-screen"
                style={{ opacity: (layer === "diagnostic" ? heatmapOpacity * 0.45 : heatmapOpacity) / 100 }}
                draggable={false}
              />
            )}

            {!selectedStage && layer === "diagnostic" && pipeline?.stages.contours.dataUrl && (
              <img
                src={pipeline.stages.contours.dataUrl}
                alt="Tugun kontur qatlami"
                className="absolute inset-0 w-full h-full object-contain pointer-events-none opacity-45 mix-blend-lighten"
                draggable={false}
              />
            )}

            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
              {showRoiOverlay &&
                rois.map((roi, idx) => {
                  const rx = roi.x * 100;
                  const ry = roi.y * 100;
                  const rw = roi.w * 100;
                  const rh = roi.h * 100;
                  const cx = rx + rw / 2;
                  const cy = ry + rh / 2;
                  const stroke =
                    roi.severity === "severe"
                      ? "#f43f5e"
                      : roi.severity === "moderate"
                      ? "#f59e0b"
                      : roi.kind === "microcalc"
                      ? "#38bdf8"
                      : "#ec4899";
                  return (
                    <g key={roi.id || idx}>
                      <rect x={rx} y={ry} width={rw} height={rh} fill={stroke} fillOpacity="0.1" stroke={stroke} strokeWidth="0.7" />
                      <line x1={cx - 2} y1={cy} x2={cx + 2} y2={cy} stroke={stroke} strokeWidth="0.6" />
                      <line x1={cx} y1={cy - 2} x2={cx} y2={cy + 2} stroke={stroke} strokeWidth="0.6" />
                    </g>
                  );
                })}

              {rulerPoints.map((pt, i) => (
                <circle key={i} cx={pt.x * 100} cy={pt.y * 100} r="1.3" fill="#f472b6" stroke="#020617" strokeWidth="0.4" />
              ))}
              {rulerPoints.length === 2 && (
                <line x1={rulerPoints[0].x * 100} y1={rulerPoints[0].y * 100} x2={rulerPoints[1].x * 100} y2={rulerPoints[1].y * 100} stroke="#f472b6" strokeWidth="0.7" strokeDasharray="1.5 1" />
              )}
            </svg>

            {showRoiOverlay &&
              rois.map((roi, idx) => (
                <div
                  key={roi.id || idx}
                  className="absolute pointer-events-none px-1.5 py-0.5 rounded bg-slate-950/90 border border-pink-500/60 text-[10px] font-mono text-amber-200 whitespace-nowrap shadow"
                  style={{
                    left: `${Math.min(72, Math.max(2, roi.x * 100))}%`,
                    top: `${Math.max(2, roi.y * 100 - 6)}%`,
                  }}
                >
                  {roi.label} ({roi.confidence}%)
                </div>
              ))}

            {laserActive && (
              <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-pink-400 to-transparent shadow-[0_0_14px_2px_rgba(244,114,182,0.85)] animate-[mammoScanSweep_3.2s_ease-in-out_infinite] motion-reduce:animate-none" />
            )}
          </div>

          <div className="pointer-events-none absolute top-2.5 left-2.5 rounded-lg bg-slate-950/80 border border-pink-500/25 px-2.5 py-1.5 text-[10px] font-mono text-pink-200 space-y-0.5">
            <div>STUDY: MAMMOGRAPHY {viewHud}</div>
            <div>ACR: {acrClass} · taxminiy FOV: {fovMm} mm</div>
            {selectedStage && pipeline && (
              <div className="text-amber-300">BOSQICH: {pipeline.stages[selectedStage].label}</div>
            )}
          </div>

          {rulerMode && (
            <div className="pointer-events-none absolute top-2.5 right-2.5 rounded-lg bg-pink-500/20 border border-pink-400/50 px-2.5 py-1 text-[11px] text-pink-100 flex items-center gap-1.5">
              <Crosshair className="w-3.5 h-3.5" />
              {rulerPoints.length === 0
                ? "1-nuqtani bosing"
                : rulerPoints.length === 1
                ? "2-nuqtani bosing"
                : `Masofa: ≈${rulerMm} mm`}
            </div>
          )}

          <div className="pointer-events-none absolute bottom-2 inset-x-2 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
            <div className="rounded bg-slate-950/85 border border-slate-800 px-2 py-1 text-slate-300">
              {rulerMm !== null ? (
                <span className="text-pink-300 font-semibold">Taxminiy: {rulerMm} mm</span>
              ) : (
                <span>
                  BI-RADS:{" "}
                  <span className="text-pink-300 font-semibold">
                    {telemetry?.biradsCategory ? `BI-RADS ${telemetry.biradsCategory}` : "SKRINING"}
                  </span>
                </span>
              )}
            </div>
            <div className="rounded bg-slate-950/85 border border-slate-800 px-2 py-1 text-pink-200">
              AI BAHOSI: {telemetry ? `${telemetry.aiConfidence}%` : "—"} · ZOOM: {zoom}%
            </div>
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">Issiqlik va kontur qatlamlari evristik filtrlar, modelning Grad-CAM natijasi emas. Piksel oralig‘i tasdiqlanmagan: millimetr o‘lchovlari taxminiy, klinik o‘lchash uchun ishlatilmaydi.</p>

      {pipeline && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-3 sm:p-4 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="text-xs font-semibold text-slate-200">
              Mammografiya bosqichma-bosqich tahlil zanjiri (8 bosqich)
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-pink-500/15 border border-pink-500/30 text-pink-300">
              {selectedStage ? `Tanlangan: ${pipeline.stages[selectedStage].shortLabel}` : "Bosqichni bosing"}
            </span>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {pipeline.orderedStages.map((stage) => {
              const active = selectedStage === stage.key;
              return (
                <button
                  key={stage.key}
                  type="button"
                  onClick={() => setSelectedStage(active ? null : stage.key)}
                  className={`group rounded-xl overflow-hidden border text-left transition-all ${
                    active
                      ? "border-pink-400 ring-1 ring-pink-400/60 bg-slate-950"
                      : "border-slate-800 bg-slate-950/80 hover:border-slate-600"
                  }`}
                >
                  <div className="aspect-square bg-black overflow-hidden">
                    <img src={stage.dataUrl} alt={stage.label} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  </div>
                  <div className="px-1.5 py-1 text-[10px] leading-tight text-slate-300 truncate">
                    {stage.shortLabel}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <style>{`
        @keyframes mammoScanSweep {
          0%, 100% { top: 4%; opacity: 0.75; }
          50% { top: 94%; opacity: 1; }
        }
      `}</style>
    </div>
  );
}
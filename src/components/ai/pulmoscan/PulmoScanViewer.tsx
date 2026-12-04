import { useState, type MouseEvent } from "react";
import {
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
  calculatePulmoRulerMm,
  DEFAULT_PULMO_FOV_MM,
  type PulmoPipelineStageKey,
  type PulmoRoi,
  type PulmoScanTelemetry,
  type PulmoVisionPipelineResult,
} from "@/lib/pulmoScanVision";

type ViewerLayer =
  | "diagnostic"
  | "lung_window"
  | "pleural_cavity"
  | "bone_mediastinum"
  | "zones_grid"
  | "heatmap"
  | "contours"
  | "raw";

interface PulmoScanViewerProps {
  imageSrc: string;
  pipeline: PulmoVisionPipelineResult | null;
  telemetry?: PulmoScanTelemetry;
  projectionLabel?: string;
}

const LAYER_TABS: { id: ViewerLayer; label: string }[] = [
  { id: "diagnostic", label: "Tashxis" },
  { id: "lung_window", label: "O'pka to'qimasi" },
  { id: "pleural_cavity", label: "Bo'shliq / Plevra" },
  { id: "bone_mediastinum", label: "Suyak / Mediastinum" },
  { id: "zones_grid", label: "6 Zona + CTR" },
  { id: "heatmap", label: "Issiqlik xaritasi" },
  { id: "contours", label: "Konturlar" },
  { id: "raw", label: "Asl tasvir" },
];

const ROI_KIND_BADGE: Record<PulmoRoi["kind"], string> = {
  parenchyma: "To'qima",
  pleura: "Plevra",
  cavity: "Bo'shliq/Kaverna",
  nodule: "Nodul",
  mediastinum: "Mediastinum",
  bone: "Suyak/Qovurg'a",
};

export default function PulmoScanViewer({
  imageSrc,
  pipeline,
  telemetry,
  projectionLabel,
}: PulmoScanViewerProps) {
  const [layer, setLayer] = useState<ViewerLayer>("diagnostic");
  const [selectedStage, setSelectedStage] = useState<PulmoPipelineStageKey | null>(null);
  const [heatmapOpacity, setHeatmapOpacity] = useState<number>(68);
  const [laserActive, setLaserActive] = useState<boolean>(true);
  const [rulerMode, setRulerMode] = useState<boolean>(false);
  const [rulerPoints, setRulerPoints] = useState<{ x: number; y: number }[]>([]);
  const [zoom, setZoom] = useState<number>(100);

  const rois: PulmoRoi[] = telemetry?.regionsOfInterest ?? [];
  const fovMm = pipeline?.metrics.fovMm ?? DEFAULT_PULMO_FOV_MM;
  const rulerMm =
    rulerPoints.length === 2
      ? calculatePulmoRulerMm(rulerPoints[0], rulerPoints[1], fovMm)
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
    setHeatmapOpacity(68);
    setZoom(100);
    setRulerPoints([]);
    setRulerMode(false);
  };

  const activeKey: PulmoPipelineStageKey = selectedStage ?? layer;
  const baseImage = pipeline?.stages[activeKey]?.dataUrl || imageSrc;
  const showHeatmapOverlay =
    !selectedStage &&
    (layer === "diagnostic" || layer === "heatmap") &&
    Boolean(pipeline?.heatmapDataUrl);

  const activeCaption = pipeline?.stages[activeKey];

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950 text-slate-100 overflow-hidden shadow-xl min-w-0">
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 border-b border-slate-800 bg-slate-900/80">
        <div className="flex items-center gap-2 min-w-0">
          <Layers className="w-4 h-4 text-sky-400 shrink-0" />
          <span className="text-xs font-semibold tracking-wide text-sky-300 uppercase truncate">
            PulmoScan AI · {projectionLabel || telemetry?.viewProjection || "PA"}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs text-slate-300 hover:text-white hover:bg-slate-800"
            onClick={() => setZoom((z) => Math.max(100, z - 25))} aria-label="Kichiklashtirish">
            <ZoomOut className="w-3.5 h-3.5" />
          </Button>
          <span className="text-[11px] font-mono text-slate-400 w-9 text-center">{zoom}%</span>
          <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs text-slate-300 hover:text-white hover:bg-slate-800"
            onClick={() => setZoom((z) => Math.min(250, z + 25))} aria-label="Kattalashtirish">
            <ZoomIn className="w-3.5 h-3.5" />
          </Button>
          <Button type="button" size="sm" variant="ghost"
            className={`h-7 px-2 text-xs ${rulerMode ? "bg-amber-500/20 text-amber-300" : "text-slate-300 hover:bg-slate-800"}`}
            onClick={() => { setRulerMode((v) => !v); setRulerPoints([]); }}>
            <Ruler className="w-3.5 h-3.5 mr-1" /> Lineal
          </Button>
          <Button type="button" size="sm" variant="ghost"
            className={`h-7 px-2 text-xs ${laserActive ? "bg-sky-500/20 text-sky-300" : "text-slate-400 hover:bg-slate-800"}`}
            onClick={() => setLaserActive((v) => !v)}>
            <ScanLine className="w-3.5 h-3.5 mr-1" /> Skan
          </Button>
          <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs text-slate-300 hover:bg-slate-800"
            onClick={handleReset} aria-label="Qayta tiklash">
            <RotateCcw className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* View / Window selector strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto px-3 py-2 border-b border-slate-800/80 bg-slate-900/50">
        {LAYER_TABS.map((tab) => {
          const active = !selectedStage && layer === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => { setSelectedStage(null); setLayer(tab.id); }}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                active
                  ? "bg-sky-500 text-slate-950 shadow-sm"
                  : "bg-slate-800/80 text-slate-300 hover:bg-slate-700"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main canvas viewport */}
      <div className="relative bg-black flex items-center justify-center overflow-hidden min-h-[300px] sm:min-h-[380px] max-h-[540px]">
        <div
          className={`relative w-full max-w-full flex items-center justify-center select-none ${rulerMode ? "cursor-crosshair" : ""}`}
          style={{ transform: `scale(${zoom / 100})`, transformOrigin: "center center", transition: "transform 150ms ease" }}
          onClick={handleCanvasClick}
        >
          <img
            src={baseImage}
            alt={activeCaption?.title || "Ko'krak qafasi tasviri"}
            className="max-h-[480px] w-auto max-w-full object-contain block mx-auto"
            draggable={false}
          />

          {showHeatmapOverlay && pipeline?.heatmapDataUrl && (
            <img
              src={pipeline.heatmapDataUrl}
              alt="Zichlik issiqlik qatlami"
              className="absolute inset-0 w-full h-full object-contain pointer-events-none"
              style={{ opacity: heatmapOpacity / 100 }}
              draggable={false}
            />
          )}

          {/* AI ROI overlays */}
          {layer !== "raw" && rois.map((roi) => {
            const border =
              roi.severity === "severe"
                ? "border-rose-400 bg-rose-500/15"
                : roi.severity === "moderate"
                ? "border-amber-400 bg-amber-500/15"
                : "border-sky-400 bg-sky-500/15";
            return (
              <div
                key={roi.id}
                className={`absolute border-2 rounded-md pointer-events-none ${border}`}
                style={{
                  left: `${roi.x * 100}%`,
                  top: `${roi.y * 100}%`,
                  width: `${roi.w * 100}%`,
                  height: `${roi.h * 100}%`,
                }}
              >
                <span className="absolute -top-5 left-0 whitespace-nowrap rounded bg-slate-950/90 px-1.5 py-0.5 text-[10px] font-semibold text-white border border-slate-700">
                  {ROI_KIND_BADGE[roi.kind] || roi.kind}: {roi.label} ({roi.confidence}%)
                </span>
              </div>
            );
          })}

          {/* Ruler SVG */}
          {rulerPoints.length > 0 && (
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
              {rulerPoints.map((pt, idx) => (
                <circle key={idx} cx={pt.x * 100} cy={pt.y * 100} r="1.2" fill="#fbbf24" />
              ))}
              {rulerPoints.length === 2 && (
                <line
                  x1={rulerPoints[0].x * 100}
                  y1={rulerPoints[0].y * 100}
                  x2={rulerPoints[1].x * 100}
                  y2={rulerPoints[1].y * 100}
                  stroke="#fbbf24"
                  strokeWidth="0.6"
                  strokeDasharray="1.5 1"
                />
              )}
            </svg>
          )}

          {/* Subtle scan line */}
          {laserActive && (
            <div className="pointer-events-none absolute inset-x-0 top-1/2 h-[1px] bg-gradient-to-r from-transparent via-sky-400/70 to-transparent animate-pulse" />
          )}
        </div>

        {/* HUD caption */}
        {activeCaption && (
          <div className="absolute bottom-2 left-2 right-2 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="rounded-lg bg-slate-950/85 border border-slate-800 px-2.5 py-1 text-[11px]">
              <span className="font-semibold text-sky-300">{activeCaption.title}</span>
              <span className="text-slate-400 ml-2 hidden sm:inline">{activeCaption.subtitle}</span>
            </div>
            {rulerMm !== null && (
              <div className="rounded-lg bg-amber-500/90 text-slate-950 px-2.5 py-1 text-xs font-bold">
                O'lcham: ~{rulerMm} mm
              </div>
            )}
          </div>
        )}
      </div>

      {/* Heatmap opacity control */}
      {showHeatmapOverlay && (
        <div className="flex items-center gap-3 px-3 py-2 border-t border-slate-800 bg-slate-900/60">
          <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="text-[11px] text-slate-300 shrink-0">Issiqlik qatlami</span>
          <Slider
            value={[heatmapOpacity]}
            min={0}
            max={100}
            step={5}
            onValueChange={(v) => setHeatmapOpacity(v[0] ?? 68)}
            className="flex-1"
          />
          <span className="text-[11px] font-mono text-slate-400 w-9 text-right">{heatmapOpacity}%</span>
        </div>
      )}

      {/* 8-stage clinical pipeline strip */}
      {pipeline && (
        <div className="p-3 border-t border-slate-800 bg-slate-900/80 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="font-semibold text-slate-200">8 bosqichli ko'krak qafasi tahlil zanjiri</span>
            <span>Bosib har bir bosqichni ko'ring</span>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
            {pipeline.orderedStages.map((st) => {
              const isActive = activeKey === st.key;
              return (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => setSelectedStage(st.key)}
                  className={`group rounded-lg overflow-hidden border text-left transition-all ${
                    isActive
                      ? "border-sky-400 ring-1 ring-sky-400/60 bg-slate-800"
                      : "border-slate-800 bg-slate-950/70 hover:border-slate-600"
                  }`}
                >
                  <div className="aspect-square bg-black overflow-hidden">
                    <img src={st.dataUrl} alt={st.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="px-1 py-1">
                    <p className="text-[10px] font-semibold text-slate-200 truncate">
                      {st.step}. {st.shortLabel}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
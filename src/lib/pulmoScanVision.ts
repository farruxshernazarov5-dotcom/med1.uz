export type PulmoProjection = "PA" | "AP" | "Lateral" | "Lordotic" | "Decubitus" | "CT" | "unknown";
export type PulmoZoneSeverity = "normal" | "mild" | "moderate" | "severe";

export type PulmoPipelineStageKey =
  | "raw"
  | "lung_window"
  | "pleural_cavity"
  | "bone_mediastinum"
  | "zones_grid"
  | "heatmap"
  | "contours"
  | "diagnostic";

export interface PulmoRoi {
  id: string;
  label: string;
  kind: "parenchyma" | "pleura" | "cavity" | "nodule" | "mediastinum" | "bone";
  x: number;
  y: number;
  w: number;
  h: number;
  confidence: number;
  severity: PulmoZoneSeverity;
}

export interface PulmoZonesMap {
  rightUpper: PulmoZoneSeverity;
  rightMiddle: PulmoZoneSeverity;
  rightLower: PulmoZoneSeverity;
  leftUpper: PulmoZoneSeverity;
  leftMiddle: PulmoZoneSeverity;
  leftLower: PulmoZoneSeverity;
}

export interface PulmoScanTelemetry {
  viewProjection: PulmoProjection;
  lungRadsCategory: string;
  parenchymaStatus: string;
  pleuralSpaceStatus: string;
  cavityPresent: boolean;
  cavityDescription: string;
  cardiothoracicRatioPct: number | null;
  mediastinumStatus: string;
  hilumBronchiStatus: string;
  chestWallDiaphragm: string;
  zones: PulmoZonesMap;
  primaryCategory: string;
  riskDistribution: { highRisk: number; moderateOrInflammatory: number; normal: number };
  aiConfidence: number;
  regionsOfInterest: PulmoRoi[];
}

export interface PulmoStageFrame {
  key: PulmoPipelineStageKey;
  step: number;
  title: string;
  shortLabel: string;
  subtitle: string;
  dataUrl: string;
}

export interface PulmoRadiomicsMetrics {
  fovMm: number;
  asymmetryPct: number;
  rightFieldDensity: number;
  leftFieldDensity: number;
  contrastScore: number;
  exposureQuality: "good" | "underexposed" | "overexposed";
}

export interface PulmoVisionPipelineResult {
  stages: Record<PulmoPipelineStageKey, PulmoStageFrame>;
  orderedStages: PulmoStageFrame[];
  heatmapDataUrl: string;
  metrics: PulmoRadiomicsMetrics;
}

export const DEFAULT_PULMO_FOV_MM = 350;

export const PULMO_PROJECTIONS: {
  id: Exclude<PulmoProjection, "unknown">;
  label: string;
  short: string;
  desc: string;
}[] = [
  { id: "PA", label: "PA (Old-orqa)", short: "PA", desc: "Standart tik turib olingan ko'krak qafasi rentgeni" },
  { id: "AP", label: "AP (Orqa-old)", short: "AP", desc: "Yotoq / portativ ko'krak qafasi rentgeni" },
  { id: "Lateral", label: "Yon (Lateral)", short: "Yon", desc: "Retrokardial, retrosternal bo'shliq va plevra" },
  { id: "Lordotic", label: "Apikal / Lordotik", short: "Lordotik", desc: "O'pka cho'qqilari va TB skriningi" },
  { id: "Decubitus", label: "Yonbosh (Dekubitus)", short: "Dekubitus", desc: "Erkin plevral suyuqlik va havo sathi" },
  { id: "CT", label: "Ko'krak KT", short: "KT", desc: "O'pka parenximasi va mediastinum kesimlari" },
];

export function normalizePulmoRiskDistribution(
  raw?: { highRisk?: number; moderateOrInflammatory?: number; normal?: number } | null,
  riskLevel: "normal" | "attention" | "critical" = "attention",
) {
  const h = Number(raw?.highRisk);
  const m = Number(raw?.moderateOrInflammatory);
  const n = Number(raw?.normal);
  const valid = Number.isFinite(h) && Number.isFinite(m) && Number.isFinite(n) && h + m + n > 0;
  if (!valid) {
    if (riskLevel === "critical") return { highRisk: 76, moderateOrInflammatory: 19, normal: 5 };
    if (riskLevel === "normal") return { highRisk: 4, moderateOrInflammatory: 14, normal: 82 };
    return { highRisk: 24, moderateOrInflammatory: 54, normal: 22 };
  }
  const sum = Math.max(0, h) + Math.max(0, m) + Math.max(0, n);
  const highRisk = Math.round((Math.max(0, h) / sum) * 1000) / 10;
  const moderateOrInflammatory = Math.round((Math.max(0, m) / sum) * 1000) / 10;
  const normal = Math.max(0, Math.round((100 - highRisk - moderateOrInflammatory) * 10) / 10);
  return { highRisk, moderateOrInflammatory, normal };
}

export function calculatePulmoRulerMm(
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  fovMm = DEFAULT_PULMO_FOV_MM,
): number {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return Math.round(Math.hypot(dx, dy) * fovMm * 10) / 10;
}

export function evaluateCardiothoracicRatio(
  ctrPct: number | null | undefined,
  projection: PulmoProjection = "PA",
): { label: string; status: "normal" | "attention" | "unknown" } {
  if (ctrPct === null || ctrPct === undefined || !Number.isFinite(ctrPct) || ctrPct <= 0) {
    return { label: "Aniqlanmadi", status: "unknown" };
  }
  const rounded = Math.round(ctrPct * 10) / 10;
  if (projection === "AP") {
    return {
      label: `${rounded}% (AP proyeksiyada yurak soyasi kengroq ko'rinishi mumkin)`,
      status: rounded > 55 ? "attention" : "normal",
    };
  }
  return rounded <= 50
    ? { label: `${rounded}% (Me'yorda ≤50%)`, status: "normal" }
    : { label: `${rounded}% (Kardiomegaliya shubhasi >50%)`, status: "attention" };
}

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas context unavailable");
  return { canvas, ctx };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Tasvir yuklanmadi"));
    img.src = src;
  });
}

function clampByte(v: number) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

function heatColor(t: number): [number, number, number] {
  const v = Math.max(0, Math.min(1, t));
  if (v < 0.35) return [14, Math.round(165 * (v / 0.35)), 233];
  if (v < 0.65) {
    const k = (v - 0.35) / 0.3;
    return [Math.round(14 + 236 * k), Math.round(165 + 45 * k), Math.round(233 - 180 * k)];
  }
  const k = (v - 0.65) / 0.35;
  return [Math.round(250 - 6 * k), Math.round(210 - 150 * k), Math.round(53 - 20 * k)];
}

/**
 * 8-stage client-side Chest X-Ray / CT visual processing pipeline:
 * parenchyma windowing, pleural/cavity inversion, bone/mediastinum contrast,
 * 6-zone anatomical overlay + CTR guide, right-vs-left opacity heatmap, and edge contours.
 * Heuristic visual aid only — never replaces clinical radiologist interpretation.
 */
export async function runPulmoScanVisionPipeline(
  imageSrc: string,
  rois: PulmoRoi[] = [],
): Promise<PulmoVisionPipelineResult> {
  const img = await loadImage(imageSrc);
  const maxSide = 640;
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 512, img.naturalHeight || 512));
  const w = Math.max(160, Math.round((img.naturalWidth || 512) * scale));
  const h = Math.max(160, Math.round((img.naturalHeight || 512) * scale));

  // 1. Raw
  const rawC = makeCanvas(w, h);
  rawC.ctx.drawImage(img, 0, 0, w, h);
  const rawUrl = rawC.canvas.toDataURL("image/jpeg", 0.9);
  const srcData = rawC.ctx.getImageData(0, 0, w, h).data;

  const n = w * h;
  const gray = new Uint8Array(n);
  const hist = new Uint32Array(256);
  let sumAll = 0;
  for (let i = 0; i < n; i++) {
    const g = Math.round(0.299 * srcData[i * 4] + 0.587 * srcData[i * 4 + 1] + 0.114 * srcData[i * 4 + 2]);
    gray[i] = g;
    hist[g]++;
    sumAll += g;
  }
  const meanLuma = sumAll / n;
  const exposureQuality: PulmoRadiomicsMetrics["exposureQuality"] =
    meanLuma < 52 ? "underexposed" : meanLuma > 208 ? "overexposed" : "good";

  // Build clipped CDF for CLAHE-like lung parenchyma enhancement
  const clipLimit = Math.max(1, Math.round((n / 256) * 2.8));
  const clipped = new Uint32Array(256);
  let excess = 0;
  for (let i = 0; i < 256; i++) {
    if (hist[i] > clipLimit) {
      clipped[i] = clipLimit;
      excess += hist[i] - clipLimit;
    } else {
      clipped[i] = hist[i];
    }
  }
  const bonus = excess / 256;
  const lut = new Uint8Array(256);
  let acc = 0;
  for (let i = 0; i < 256; i++) {
    acc += clipped[i] + bonus;
    lut[i] = clampByte(Math.round((acc / n) * 255));
  }

  // Right vs Left lung field sampling (anatomical right is left half of PA X-ray)
  let rightSum = 0;
  let rightCount = 0;
  let leftSum = 0;
  let leftCount = 0;
  const yStart = Math.round(h * 0.14);
  const yEnd = Math.round(h * 0.82);
  for (let y = yStart; y < yEnd; y++) {
    for (let x = Math.round(w * 0.12); x < Math.round(w * 0.44); x++) {
      rightSum += lut[gray[y * w + x]];
      rightCount++;
    }
    for (let x = Math.round(w * 0.56); x < Math.round(w * 0.88); x++) {
      leftSum += lut[gray[y * w + x]];
      leftCount++;
    }
  }
  const rightFieldDensity = Math.round(((rightSum / Math.max(1, rightCount)) / 255) * 100);
  const leftFieldDensity = Math.round(((leftSum / Math.max(1, leftCount)) / 255) * 100);
  const asymmetryPct = Math.round(Math.abs(rightFieldDensity - leftFieldDensity) * 10) / 10;

  // 2. Lung parenchyma window (CLAHE + subtle cyan-clinical tint)
  const lungC = makeCanvas(w, h);
  const lungImg = lungC.ctx.createImageData(w, h);
  for (let i = 0; i < n; i++) {
    const v = lut[gray[i]];
    lungImg.data[i * 4] = clampByte(v * 0.96);
    lungImg.data[i * 4 + 1] = clampByte(v * 1.0);
    lungImg.data[i * 4 + 2] = clampByte(v * 1.04);
    lungImg.data[i * 4 + 3] = 255;
  }
  lungC.ctx.putImageData(lungImg, 0, 0);
  const lungUrl = lungC.canvas.toDataURL("image/jpeg", 0.9);

  // 3. Pleural space & cavity mode (Inverted high-contrast for pneumothorax, effusion, cavities)
  const pleuralC = makeCanvas(w, h);
  const pleuralImg = pleuralC.ctx.createImageData(w, h);
  for (let i = 0; i < n; i++) {
    const inv = 255 - lut[gray[i]];
    const boosted = clampByte((inv - 128) * 1.25 + 128);
    pleuralImg.data[i * 4] = clampByte(boosted * 0.92);
    pleuralImg.data[i * 4 + 1] = clampByte(boosted * 0.98);
    pleuralImg.data[i * 4 + 2] = clampByte(boosted * 1.06);
    pleuralImg.data[i * 4 + 3] = 255;
  }
  pleuralC.ctx.putImageData(pleuralImg, 0, 0);
  const pleuralUrl = pleuralC.canvas.toDataURL("image/jpeg", 0.9);

  // 4. Bone & mediastinum window (gamma 1.55 compresses lung darkness, reveals ribs/mediastinum/trachea)
  const boneC = makeCanvas(w, h);
  const boneImg = boneC.ctx.createImageData(w, h);
  for (let i = 0; i < n; i++) {
    const norm = lut[gray[i]] / 255;
    const v = clampByte(Math.pow(norm, 1.55) * 255);
    boneImg.data[i * 4] = clampByte(v * 1.03);
    boneImg.data[i * 4 + 1] = v;
    boneImg.data[i * 4 + 2] = clampByte(v * 0.92);
    boneImg.data[i * 4 + 3] = 255;
  }
  boneC.ctx.putImageData(boneImg, 0, 0);
  const boneUrl = boneC.canvas.toDataURL("image/jpeg", 0.9);

  // 5. 6-zone anatomical lung grid + midline trachea + CTR reference
  const zonesC = makeCanvas(w, h);
  zonesC.ctx.drawImage(lungC.canvas, 0, 0);
  const zctx = zonesC.ctx;
  zctx.strokeStyle = "rgba(56, 189, 248, 0.72)";
  zctx.lineWidth = 1.5;
  zctx.setLineDash([6, 4]);
  // Midline (trachea / spine axis)
  zctx.beginPath();
  zctx.moveTo(w * 0.5, h * 0.08);
  zctx.lineTo(w * 0.5, h * 0.88);
  zctx.stroke();
  // Horizontal thirds dividing Upper / Middle / Lower lung zones
  for (const frac of [0.36, 0.62]) {
    zctx.beginPath();
    zctx.moveTo(w * 0.08, h * frac);
    zctx.lineTo(w * 0.92, h * frac);
    zctx.stroke();
  }
  // Costophrenic & thoracic border frame
  zctx.setLineDash([]);
  zctx.strokeStyle = "rgba(16, 185, 129, 0.7)";
  zctx.strokeRect(w * 0.08, h * 0.12, w * 0.84, h * 0.74);
  // CTR guide line at lower cardiac level
  zctx.strokeStyle = "rgba(251, 191, 36, 0.85)";
  zctx.lineWidth = 2;
  zctx.beginPath();
  zctx.moveTo(w * 0.34, h * 0.68);
  zctx.lineTo(w * 0.72, h * 0.68);
  zctx.stroke();
  zctx.font = "bold 11px sans-serif";
  zctx.fillStyle = "rgba(224, 242, 254, 0.95)";
  const labels: [string, number, number][] = [
    ["O'NG YUQORI", w * 0.11, h * 0.19],
    ["CHAP YUQORI", w * 0.55, h * 0.19],
    ["O'NG O'RTA", w * 0.11, h * 0.43],
    ["CHAP O'RTA", w * 0.55, h * 0.43],
    ["O'NG PASTKI", w * 0.11, h * 0.72],
    ["CHAP PASTKI", w * 0.55, h * 0.72],
  ];
  for (const [text, lx, ly] of labels) {
    zctx.fillStyle = "rgba(15, 23, 42, 0.68)";
    zctx.fillRect(lx - 4, ly - 11, text.length * 6.8 + 8, 15);
    zctx.fillStyle = "#38bdf8";
    zctx.fillText(text, lx, ly);
  }
  const zonesUrl = zonesC.canvas.toDataURL("image/jpeg", 0.9);

  // 6. Opacity asymmetry & density heatmap (transparent overlay + composite stage)
  const heatOverlayC = makeCanvas(w, h);
  const heatImg = heatOverlayC.ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    const inY = y >= yStart && y <= yEnd;
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (!inY || x < w * 0.08 || x > w * 0.92) {
        heatImg.data[idx * 4 + 3] = 0;
        continue;
      }
      const mirrorX = Math.max(0, Math.min(w - 1, w - 1 - x));
      const v = lut[gray[idx]];
      const vm = lut[gray[y * w + mirrorX]];
      const asym = Math.max(0, v - vm) / 255;
      const dense = Math.max(0, (v - 135) / 120);
      let score = Math.min(1, asym * 1.15 + dense * 0.45);
      // Boost inside AI-reported ROIs so visual map aligns with AI findings
      for (const r of rois) {
        const rx = x / w;
        const ry = y / h;
        if (rx >= r.x && rx <= r.x + r.w && ry >= r.y && ry <= r.y + r.h) {
          score = Math.min(1, Math.max(score, r.severity === "severe" ? 0.92 : 0.7));
        }
      }
      const [cr, cg, cb] = heatColor(score);
      heatImg.data[idx * 4] = cr;
      heatImg.data[idx * 4 + 1] = cg;
      heatImg.data[idx * 4 + 2] = cb;
      heatImg.data[idx * 4 + 3] = score > 0.22 ? clampByte(score * 175) : 0;
    }
  }
  heatOverlayC.ctx.putImageData(heatImg, 0, 0);
  const heatmapDataUrl = heatOverlayC.canvas.toDataURL("image/png");

  const heatStageC = makeCanvas(w, h);
  heatStageC.ctx.drawImage(lungC.canvas, 0, 0);
  heatStageC.ctx.globalAlpha = 0.72;
  heatStageC.ctx.drawImage(heatOverlayC.canvas, 0, 0);
  heatStageC.ctx.globalAlpha = 1;
  const heatStageUrl = heatStageC.canvas.toDataURL("image/jpeg", 0.9);

  // 7. Edge & nodule/pleural line contours (Sobel gradient)
  const contourC = makeCanvas(w, h);
  const cImg = contourC.ctx.createImageData(w, h);
  let edgeSum = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx =
        -lut[gray[i - w - 1]] + lut[gray[i - w + 1]] -
        2 * lut[gray[i - 1]] + 2 * lut[gray[i + 1]] -
        lut[gray[i + w - 1]] + lut[gray[i + w + 1]];
      const gy =
        -lut[gray[i - w - 1]] - 2 * lut[gray[i - w]] - lut[gray[i - w + 1]] +
        lut[gray[i + w - 1]] + 2 * lut[gray[i + w]] + lut[gray[i + w + 1]];
      const mag = Math.min(255, Math.round(Math.hypot(gx, gy) * 0.45));
      edgeSum += mag;
      const base = lut[gray[i]] * 0.35;
      cImg.data[i * 4] = clampByte(base + (mag > 65 ? 40 : 0));
      cImg.data[i * 4 + 1] = clampByte(base + mag * 0.85);
      cImg.data[i * 4 + 2] = clampByte(base + mag);
      cImg.data[i * 4 + 3] = 255;
    }
  }
  contourC.ctx.putImageData(cImg, 0, 0);
  const contoursUrl = contourC.canvas.toDataURL("image/jpeg", 0.9);

  // 8. Final composite diagnostic frame
  const diagC = makeCanvas(w, h);
  diagC.ctx.drawImage(lungC.canvas, 0, 0);
  diagC.ctx.globalAlpha = 0.55;
  diagC.ctx.drawImage(heatOverlayC.canvas, 0, 0);
  diagC.ctx.globalAlpha = 1;
  const diagnosticUrl = diagC.canvas.toDataURL("image/jpeg", 0.9);

  const contrastScore = Math.min(100, Math.round((edgeSum / Math.max(1, n)) * 2.2));

  const stages: Record<PulmoPipelineStageKey, PulmoStageFrame> = {
    raw: {
      key: "raw",
      step: 1,
      title: "1. Asl ko'krak tasviri",
      shortLabel: "Asl",
      subtitle: "Original rentgen / KT proyeksiyasi",
      dataUrl: rawUrl,
    },
    lung_window: {
      key: "lung_window",
      step: 2,
      title: "2. O'pka to'qimasi (CLAHE)",
      shortLabel: "To'qima",
      subtitle: "Parenxima, infiltrat va bronx-tomir chizmasi",
      dataUrl: lungUrl,
    },
    pleural_cavity: {
      key: "pleural_cavity",
      step: 3,
      title: "3. Bo'shliq va plevra (Invert)",
      shortLabel: "Bo'shliq",
      subtitle: "Pnevmotoraks chizig'i, plevral suyuqlik va kaverna",
      dataUrl: pleuralUrl,
    },
    bone_mediastinum: {
      key: "bone_mediastinum",
      step: 4,
      title: "4. Suyak va mediastinum",
      shortLabel: "Suyak/Med",
      subtitle: "Qovurg'alar, o'mrov, traxeya va yurak soyasi",
      dataUrl: boneUrl,
    },
    zones_grid: {
      key: "zones_grid",
      step: 5,
      title: "5. 6 anatomik zona va CTR",
      shortLabel: "6 Zona",
      subtitle: "O'ng/chap yuqori, o'rta, pastki zonalar va yurak nisbati",
      dataUrl: zonesUrl,
    },
    heatmap: {
      key: "heatmap",
      step: 6,
      title: "6. Zichlik issiqlik xaritasi",
      shortLabel: "Issiqlik",
      subtitle: "O'ng va chap o'pka maydoni zichlik asimmetriyasi",
      dataUrl: heatStageUrl,
    },
    contours: {
      key: "contours",
      step: 7,
      title: "7. O'choq va plevra konturlari",
      shortLabel: "Kontur",
      subtitle: "Nodul, infiltrat va plevra chegaralarini ajratish",
      dataUrl: contoursUrl,
    },
    diagnostic: {
      key: "diagnostic",
      step: 8,
      title: "8. Yakuniy tashxis qatlami",
      shortLabel: "Tashxis",
      subtitle: "Parenxima, zichlik xaritasi va ROI belgilarining birlashmasi",
      dataUrl: diagnosticUrl,
    },
  };

  const orderedStages: PulmoStageFrame[] = [
    stages.raw,
    stages.lung_window,
    stages.pleural_cavity,
    stages.bone_mediastinum,
    stages.zones_grid,
    stages.heatmap,
    stages.contours,
    stages.diagnostic,
  ];

  return {
    stages,
    orderedStages,
    heatmapDataUrl,
    metrics: {
      fovMm: DEFAULT_PULMO_FOV_MM,
      asymmetryPct,
      rightFieldDensity,
      leftFieldDensity,
      contrastScore,
      exposureQuality,
    },
  };
}
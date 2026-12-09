import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Layers, Loader2, RotateCcw, ZoomIn, ZoomOut, Columns2, Crosshair } from "lucide-react";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { CHEST_CT_STAGES, CHEST_CT_VIEWS } from "@/lib/chestCtReview";
import { ABDOMEN_STAGES, ABDOMEN_VIEWS, SPINE_STAGES, SPINE_VIEWS, BONE_STAGES, BONE_VIEWS, renderDisplayPixels, type DisplayLayer } from "@/lib/radiologyDisplay";
import RadiologyImageWithFindings from "@/components/ai/RadiologyImageWithFindings";
import { findingsForImage, type RadiologyFinding } from "@/lib/radiologyFindings";

interface ReviewAnalysis {
  imageQuality: string;
  anatomicalStructures: { name: string; status: string; description: string }[];
  findings: RadiologyFinding[];
  overallAssessment: { summary: string };
  recommendations: string[];
}
interface Props {
  anatomy?: "chest" | "abdomen" | "spine" | "bone";
  images: string[];
  views: string[];
  onViewChange: (index: number, value: string) => void;
  loading: boolean;
  analysis: ReviewAnalysis | null;
}

export default function ChestCtWorkstation({ anatomy = "chest", images, views, onViewChange, loading, analysis }: Props) {
  const stages = anatomy === "bone" ? BONE_STAGES : anatomy === "spine" ? SPINE_STAGES : anatomy === "abdomen" ? ABDOMEN_STAGES : CHEST_CT_STAGES;
  const projections = anatomy === "bone" ? BONE_VIEWS : anatomy === "spine" ? SPINE_VIEWS : anatomy === "abdomen" ? ABDOMEN_VIEWS : CHEST_CT_VIEWS;
  const name = anatomy === "bone" ? "BoneScan AI · Suyak-skelet" : anatomy === "spine" ? "SpineScan AI · Umurtqa" : anatomy === "abdomen" ? "AbdomenScan AI · Qorin bo‘shlig‘i" : "ThoraxScan AI · Ko‘krak KT";
  const [index, setIndex] = useState(0);
  const [stageId, setStageId] = useState("original");
  const [layer, setLayer] = useState<DisplayLayer>("enhanced");
  const [frame, setFrame] = useState("");
  const [compare, setCompare] = useState(false);
  const [showLesions, setShowLesions] = useState(true);
  const [opacity, setOpacity] = useState(85);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const safeIndex = Math.min(index, Math.max(0, images.length - 1));
  const source = images[safeIndex];
  const stage = stages.find(item => item.id === stageId) ?? stages[0];

  useEffect(() => {
    setFrame(""); setError("");
    if (!source || stage.id === "original") { setProcessing(false); return; }
    let cancelled = false;
    setProcessing(true);
    const image = new Image();
    image.onload = () => {
      if (cancelled) return;
      try {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 1024 / Math.max(image.naturalWidth, image.naturalHeight));
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) throw new Error("Tasvir ko‘rinishi tayyorlanmadi");
        // Resolve semantic theme colour into pixel data; no synthetic anatomy overlays.
        const token = getComputedStyle(document.documentElement).getPropertyValue("--secondary").trim();
        ctx.fillStyle = `hsl(${token})`; ctx.fillRect(0, 0, 1, 1);
        const color = [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const original = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = renderDisplayPixels(original.data, canvas.width, canvas.height, stage, layer, color);
        ctx.putImageData(new ImageData(new Uint8ClampedArray(data), canvas.width, canvas.height), 0, 0);
        setFrame(canvas.toDataURL("image/png"));
      } catch { setError("Qo‘shimcha qatlam tayyorlanmadi. Asl tasvir saqlandi."); }
      setProcessing(false);
    };
    image.onerror = () => { if (!cancelled) { setError("Tasvir ochilmadi. Faylni qayta tanlang."); setProcessing(false); } };
    image.src = source;
    return () => { cancelled = true; };
  }, [source, stage, layer]);

  const matches = (text: string) => stage.terms.some(term => text.toLowerCase().includes(term));
  const findings = analysis?.findings.filter(item => matches(`${item.location} ${item.description}`)) ?? [];
  const structures = analysis?.anatomicalStructures.filter(item => matches(`${item.name} ${item.description}`)) ?? [];
  const lesionCount = findingsForImage(analysis?.findings, safeIndex).length;
  return <section className="space-y-4 my-6 min-w-0" aria-label={name}>
    <div className="flex flex-wrap justify-between items-center gap-2">
      <h2 className="text-lg font-semibold flex items-center gap-2"><Layers className="w-5 h-5 text-secondary" />{name}</h2>
      <span className="text-xs text-muted-foreground" role="status">{loading ? "AI tasvirlarni birgalikda baholamoqda" : analysis ? "AI xulosasi tayyor" : "AI xulosasi hali olinmagan"}</span>
    </div>
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" aria-label="Tekshiruv bosqichlari">
      {stages.map((item, i) => <Button key={item.id} variant={stage.id === item.id ? "default" : "outline"} onClick={() => setStageId(item.id)} aria-pressed={stage.id === item.id} className="h-auto min-h-14 justify-start text-left whitespace-normal px-3 py-2">
        <span className="text-xs opacity-70 mr-2 shrink-0">{String(i + 1).padStart(2, "0")}</span><span className="text-xs">{item.title}</span>
      </Button>)}
    </div>
    {!source ? <div className="border-y border-border py-6 text-sm text-muted-foreground">Kesimlar va proyeksiyalar · JPG, PNG, WebP, PDF</div> : <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button size="icon" variant="outline" aria-label="Oldingi tasvir" disabled={safeIndex === 0} onClick={() => setIndex(safeIndex - 1)}><ChevronLeft className="w-4 h-4" /></Button>
          <span className="text-xs tabular-nums">{safeIndex + 1} / {images.length}</span>
          <Button size="icon" variant="outline" aria-label="Keyingi tasvir" disabled={safeIndex >= images.length - 1} onClick={() => setIndex(safeIndex + 1)}><ChevronRight className="w-4 h-4" /></Button>
        </div>
        <label className="flex items-center gap-2 text-xs">Kesim / proyeksiya
          <select aria-label="Kesim yoki proyeksiya" value={views[safeIndex] ?? "Belgilanmagan"} disabled={loading || Boolean(analysis)} onChange={e => onViewChange(safeIndex, e.target.value)} className="h-9 max-w-44 rounded-md border border-input bg-background px-2">
            {projections.map(view => <option key={view}>{view}</option>)}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap gap-2 items-center" aria-label="Tasvir qatlamlari">
        {([{ id: "enhanced", title: "Kontrast" }, { id: "contours", title: "Konturlar" }, { id: "intensity", title: "Intensivlik xaritasi" }] as const).map(item => <Button key={item.id} size="sm" variant={layer === item.id ? "default" : "outline"} disabled={stage.id === "original"} aria-pressed={layer === item.id} onClick={() => setLayer(item.id)}>{item.title}</Button>)}
        <Button size="sm" variant={compare ? "default" : "outline"} aria-pressed={compare} onClick={() => setCompare(!compare)}><Columns2 className="w-4 h-4 mr-1" />Asl bilan taqqoslash</Button>
        {analysis && <Button size="sm" variant={showLesions ? "default" : "outline"} aria-pressed={showLesions} disabled={!lesionCount} onClick={() => setShowLesions(!showLesions)}><Crosshair className="w-4 h-4 mr-1" />O‘choqlar · {lesionCount}</Button>}
        {stage.id !== "original" && <label className="flex items-center gap-2 text-xs min-w-44 max-w-60">Qatlam <Slider aria-label="Qatlam kuchi" value={[opacity]} min={0} max={100} step={5} onValueChange={v => setOpacity(v[0] ?? 85)} /><span className="w-8 shrink-0">{opacity}%</span></label>}
      </div>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_240px] gap-4">
        <TransformWrapper key={source} minScale={1} maxScale={4} wheel={{ step: 0.08 }}>
          {({ zoomIn, zoomOut, resetTransform }) => <div className="min-w-0 rounded-lg border border-border overflow-hidden bg-muted">
            <div className="flex items-center justify-between px-3 py-2 gap-2 bg-card border-b border-border">
              <span className="text-xs font-medium">{stage.title}</span>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" title="Kichiklashtirish" aria-label="Kichiklashtirish" onClick={() => zoomOut()}><ZoomOut className="w-4 h-4" /></Button>
                <Button variant="ghost" size="icon" title="Kattalashtirish" aria-label="Kattalashtirish" onClick={() => zoomIn()}><ZoomIn className="w-4 h-4" /></Button>
                <Button variant="ghost" size="icon" title="Ko‘rinishni tiklash" aria-label="Ko‘rinishni tiklash" onClick={() => { resetTransform(); setStageId("original"); setOpacity(85); }}><RotateCcw className="w-4 h-4" /></Button>
              </div>
            </div>
            <TransformComponent wrapperClass="!w-full !h-80 sm:!h-[440px] touch-none" contentClass="!w-full !h-full">
              <div className={`grid w-full h-full ${compare ? "grid-cols-2" : "grid-cols-1"}`}>
                {compare && <div className="relative min-w-0 h-full border-r border-border"><img src={source} alt="Taqqoslash uchun asl tasvir" className="w-full h-full object-contain" /><span className="absolute top-2 left-2 bg-background/90 px-2 py-1 text-xs rounded">Asl tasvir</span></div>}
                <div className="relative flex h-full min-w-0 items-center justify-center" data-testid="radiology-layer">
                  <RadiologyImageWithFindings src={source} alt={`${views[safeIndex] ?? "Kesim"} · tasvir ${safeIndex + 1}`} imageIndex={safeIndex} findings={analysis?.findings} showFindings={showLesions} imageClassName="max-h-80 sm:max-h-[440px]">
                    {frame && stage.id !== "original" && <img src={frame} alt={`${stage.title} · ${layer} qatlami`} className="absolute inset-0 h-full w-full object-contain pointer-events-none" style={{ opacity: opacity / 100 }} />}
                  </RadiologyImageWithFindings>
                  <span className="absolute top-2 left-2 bg-background/90 px-2 py-1 text-xs rounded">{stage.id === "original" ? "Asl tasvir" : layer === "contours" ? "Piksel konturlari" : layer === "intensity" ? "Yorqinlik intensivligi" : "Kontrast ko‘rinishi"}</span>
                </div>
              </div>
            </TransformComponent>
            {processing && <p className="text-xs p-2 flex gap-2 items-center" role="status"><Loader2 className="w-3 h-3 animate-spin" />Qatlam tayyorlanmoqda</p>}
          </div>}
        </TransformWrapper>
        <aside className="space-y-3 text-sm min-w-0" aria-live="polite">
          <h3 className="font-semibold">{stage.title}</h3><p className="text-xs text-muted-foreground">{stage.target}</p>
          {loading && <p className="flex items-center gap-2 text-xs"><Loader2 className="w-4 h-4 animate-spin" />AI xulosasi kutilmoqda</p>}
          {!analysis && !loading && <p className="text-xs text-muted-foreground">Faqat tasvir ko‘rinishi. Hali tibbiy topilma yoki tashxis yo‘q.</p>}
          {analysis && stage.id === "original" && <p className="text-xs">{analysis.imageQuality}</p>}
          {analysis && stage.id === "summary" && <><p className="text-xs">{analysis.overallAssessment.summary}</p><ul className="list-disc pl-4 text-xs space-y-2">{analysis.recommendations.map((item, i) => <li key={i}>{item}</li>)}</ul></>}
          {structures.map((item, i) => <div key={`s${i}`} className="border-b border-border pb-2"><p className="text-xs font-semibold">{item.name}</p><p className="text-xs text-muted-foreground">{item.description}</p></div>)}
          {findings.map((item, i) => <div key={`f${i}`} className="border-b border-border pb-2"><p className="text-xs font-semibold">{item.location}</p>{item.region && <p className="text-[10px] font-medium text-secondary">Tasvir {item.region.imageIndex + 1}da taxminiy ramka bor</p>}<p className="text-xs text-muted-foreground">{item.description}</p></div>)}
          {analysis && stage.id !== "original" && stage.id !== "summary" && !findings.length && !structures.length && <p className="text-xs text-muted-foreground">AI bu bo‘limga alohida baho bermagan. Bu kasallik yo‘qligini anglatmaydi.</p>}
        </aside>
      </div>
      {images.length > 1 && <><Slider aria-label="Tasvirlar orasida o‘tish" value={[safeIndex]} min={0} max={images.length - 1} step={1} onValueChange={v => setIndex(v[0] ?? 0)} /><div className="flex gap-2 overflow-x-auto pb-2">{images.map((image, i) => <Button key={i} variant={i === safeIndex ? "default" : "outline"} onClick={() => setIndex(i)} aria-label={`Tasvir ${i + 1}`} className="shrink-0 h-auto p-1"><img src={image} alt={`Kesim ${i + 1}`} className="w-14 h-14 object-contain" /></Button>)}</div></>}
    </>}
    {error && <p className="text-xs text-destructive" role="alert">{error}</p>}
    <p className="text-xs text-muted-foreground border-t border-border pt-3">Ranglar piksel yorqinligi va chetlarini, raqamli ramkalar esa AI ko‘rsatgan taxminiy o‘choq joyini bildiradi; ular aniq organ segmentatsiyasi yoki kasallik ehtimoli emas. JPG/PDF uchun haqiqiy DICOM HU, Grad-CAM yoki 3D rekonstruksiya hisoblanmaydi; kesimlar va proyeksiyalar faqat yuklangan tasvirlardan olinadi. Yakuniy bahoni radiolog beradi. Ma’lumot manbasi: med1.uz</p>
  </section>;
}

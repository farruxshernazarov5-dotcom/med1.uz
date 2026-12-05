import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Layers, Loader2, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { CHEST_CT_STAGES, CHEST_CT_VIEWS, adjustChestCtPixel, chestCtStageMatches, type ChestCtStageId } from "@/lib/chestCtReview";

interface ReviewAnalysis {
  imageQuality: string;
  anatomicalStructures: { name: string; status: string; description: string }[];
  findings: { location: string; description: string }[];
  overallAssessment: { summary: string };
  recommendations: string[];
}

interface Props {
  images: string[];
  views: string[];
  onViewChange: (index: number, value: string) => void;
  loading: boolean;
  analysis: ReviewAnalysis | null;
}

export default function ChestCtWorkstation({ images, views, onViewChange, loading, analysis }: Props) {
  const [index, setIndex] = useState(0);
  const [stageId, setStageId] = useState<ChestCtStageId>("original");
  const [frames, setFrames] = useState<Record<string, string>>({});
  const [zoom, setZoom] = useState(100);
  const [error, setError] = useState("");
  const safeIndex = Math.min(index, Math.max(0, images.length - 1));
  const source = images[safeIndex];
  const stage = CHEST_CT_STAGES.find(item => item.id === stageId) ?? CHEST_CT_STAGES[0];

  useEffect(() => {
    setFrames({});
    setZoom(100);
    setError("");
    if (!source) return;
    let cancelled = false;
    const image = new Image();
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 1024 / Math.max(image.naturalWidth, image.naturalHeight));
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) throw new Error("Tasvir ko‘rinishini tayyorlab bo‘lmadi.");
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const original = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const next: Record<string, string> = { original: source, summary: source };
        for (const item of CHEST_CT_STAGES) {
          if (item.id === "original" || item.id === "summary") continue;
          const data = new ImageData(new Uint8ClampedArray(original.data), canvas.width, canvas.height);
          for (let i = 0; i < data.data.length; i += 4) {
            for (let c = 0; c < 3; c++) data.data[i + c] = adjustChestCtPixel(data.data[i + c], item.contrast, item.brightness);
          }
          ctx.putImageData(data, 0, 0);
          next[item.id] = canvas.toDataURL("image/jpeg", 0.9);
        }
        if (!cancelled) setFrames(next);
      } catch {
        if (!cancelled) setError("Qo‘shimcha ko‘rinishlar tayyorlanmadi. Asl tasvir saqlandi.");
      }
    };
    image.onerror = () => { if (!cancelled) setError("Tasvir ochilmadi. JPG yoki PNG faylini qayta tanlang."); };
    image.src = source;
    return () => { cancelled = true; };
  }, [source]);

  const findings = analysis?.findings.filter(item => chestCtStageMatches(`${item.location} ${item.description}`, stageId)) ?? [];
  const structures = analysis?.anatomicalStructures.filter(item => chestCtStageMatches(`${item.name} ${item.description}`, stageId)) ?? [];

  return <section className="space-y-4 my-6 min-w-0" aria-label="Ko‘krak KT bosqichli tekshiruvi">
    <div className="flex flex-wrap justify-between items-center gap-2">
      <h2 className="text-lg font-semibold flex items-center gap-2"><Layers className="w-5 h-5 text-secondary" /> ThoraxScan AI · Ko‘krak KT</h2>
      <span className="text-xs text-muted-foreground" role="status">{loading ? "AI tasvirlarni birgalikda baholamoqda" : analysis ? "AI xulosasi tayyor" : "AI xulosasi hali olinmagan"}</span>
    </div>
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" aria-label="Tekshiruv bosqichlari">
      {CHEST_CT_STAGES.map((item, i) => <Button key={item.id} variant={stageId === item.id ? "default" : "outline"} onClick={() => setStageId(item.id)} aria-pressed={stageId === item.id} className="h-auto min-h-14 justify-start text-left whitespace-normal px-3 py-2">
        <span className="text-xs opacity-70 mr-2 shrink-0">{String(i + 1).padStart(2, "0")}</span><span className="text-xs">{item.title}</span>
      </Button>)}
    </div>
    {!source ? <div className="border-y border-border py-6 text-sm text-muted-foreground">Ko‘krak KT kesimlari yoki rentgen proyeksiyalari · JPG, PNG, WebP, PDF</div> : <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button size="icon" variant="outline" aria-label="Oldingi tasvir" disabled={safeIndex === 0} onClick={() => setIndex(safeIndex - 1)}><ChevronLeft className="w-4 h-4" /></Button>
          <span className="text-xs tabular-nums">{safeIndex + 1} / {images.length}</span>
          <Button size="icon" variant="outline" aria-label="Keyingi tasvir" disabled={safeIndex >= images.length - 1} onClick={() => setIndex(safeIndex + 1)}><ChevronRight className="w-4 h-4" /></Button>
        </div>
        <label className="flex items-center gap-2 text-xs">Kesim / proyeksiya
          <select aria-label="Kesim yoki proyeksiya" value={views[safeIndex] ?? "Belgilanmagan"} disabled={loading || Boolean(analysis)} onChange={e => onViewChange(safeIndex, e.target.value)} className="h-9 max-w-44 rounded-md border border-input bg-background px-2">
            {CHEST_CT_VIEWS.map(view => <option key={view}>{view}</option>)}
          </select>
        </label>
      </div>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_240px] gap-4">
        <div className="min-w-0 rounded-lg border border-border overflow-hidden bg-muted">
          <div className="flex items-center justify-between px-3 py-2 gap-2 bg-card border-b border-border">
            <span className="text-xs font-medium">{stage.title}</span>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Kichiklashtirish" disabled={zoom === 100} onClick={() => setZoom(Math.max(100, zoom - 25))}><ZoomOut className="w-4 h-4" /></Button>
              <span className="text-xs tabular-nums w-10 text-center">{zoom}%</span>
              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Kattalashtirish" disabled={zoom === 250} onClick={() => setZoom(Math.min(250, zoom + 25))}><ZoomIn className="w-4 h-4" /></Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Ko‘rinishni tiklash" onClick={() => { setZoom(100); setStageId("original"); }}><RotateCcw className="w-4 h-4" /></Button>
            </div>
          </div>
          <div className="h-80 sm:h-[440px] overflow-auto">
            <div className="flex items-center justify-center min-h-full" style={{ width: `${zoom}%`, height: `${zoom}%` }}>
              <img src={frames[stageId] ?? source} alt={`${views[safeIndex] ?? "Ko‘krak"} · ${stage.title} · tasvir ${safeIndex + 1}`} className="h-full w-full object-contain" />
            </div>
          </div>
        </div>
        <aside className="space-y-3 text-sm min-w-0" aria-live="polite">
          <h3 className="font-semibold">{stage.title}</h3>
          <p className="text-xs text-muted-foreground">{stage.target}</p>
          {loading && <p className="flex items-center gap-2 text-xs"><Loader2 className="w-4 h-4 animate-spin" /> AI xulosasi kutilmoqda</p>}
          {!analysis && !loading && <p className="text-xs text-muted-foreground">Faqat tasvir ko‘rinishi. Hali tibbiy topilma yoki tashxis yo‘q.</p>}
          {analysis && stageId === "original" && <p className="text-xs">{analysis.imageQuality}</p>}
          {analysis && stageId === "summary" && <><p className="text-xs">{analysis.overallAssessment.summary}</p><ul className="list-disc pl-4 text-xs space-y-2">{analysis.recommendations.map((item, i) => <li key={i}>{item}</li>)}</ul></>}
          {structures.map((item, i) => <div key={`s${i}`} className="border-b border-border pb-2"><p className="text-xs font-semibold">{item.name}</p><p className="text-xs text-muted-foreground">{item.description}</p></div>)}
          {findings.map((item, i) => <div key={`f${i}`} className="border-b border-border pb-2"><p className="text-xs font-semibold">{item.location}</p><p className="text-xs text-muted-foreground">{item.description}</p></div>)}
          {analysis && stageId !== "original" && stageId !== "summary" && !findings.length && !structures.length && <p className="text-xs text-muted-foreground">AI bu bo‘limga alohida baho bermagan. Bu holat kasallik yo‘qligini anglatmaydi.</p>}
        </aside>
      </div>
      {images.length > 1 && <><Slider aria-label="Tasvirlar orasida o‘tish" value={[safeIndex]} min={0} max={images.length - 1} step={1} onValueChange={values => setIndex(values[0] ?? 0)} /><div className="flex gap-2 overflow-x-auto pb-2">{images.map((image, i) => <Button key={i} variant={i === safeIndex ? "default" : "outline"} onClick={() => setIndex(i)} aria-label={`Tasvir ${i + 1}`} className="shrink-0 h-auto p-1"><img src={image} alt={`Kesim ${i + 1}`} className="w-14 h-14 object-contain" /></Button>)}</div></>}
    </>}
    {error && <p className="text-xs text-destructive" role="alert">{error}</p>}
    <p className="text-xs text-muted-foreground border-t border-border pt-3">JPG/PDF ko‘rinishlari kontrast va yorqinlik yordamchilari; haqiqiy DICOM HU oynalari, 3D rekonstruksiya yoki avtomatik to‘qima segmentatsiyasi emas. Aksial, koronal va sagittal kesimlar yuklangan tasvirlardan ko‘rsatiladi. Yakuniy bahoni radiolog beradi. Ma’lumot manbasi: med1.uz</p>
  </section>;
}
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Loader2,
  Printer,
  RefreshCcw,
  Save,
  Sparkles,
  Wind,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { withLang } from "@/lib/aiLang";
import RadiologyImageUpload from "@/components/ai/RadiologyImageUpload";
import { isImageRadiologyFile, prepareRadiologyImages, radiologyImagePayload } from "@/lib/radiologyImages";
import MedCoinCostBadge from "@/components/medcoin/MedCoinCostBadge";
import AIAccessBanner from "@/components/ai/AIAccessBanner";
import RadiologyOnboardingModal from "@/components/ai/RadiologyOnboardingModal";
import AiUsageLog from "@/components/ai/AiUsageLog";
import { normalizeRadiologyAnalysis } from "@/lib/aiJson";
import { radiologyClinicalContext } from "@/lib/radiologyReport";
import RadiologyPdfButton from "@/components/ai/RadiologyPdfButton";
import {
  PULMO_PROJECTIONS,
  runPulmoScanVisionPipeline,
  type PulmoProjection,
  type PulmoScanTelemetry,
  type PulmoVisionPipelineResult,
} from "@/lib/pulmoScanVision";
import PulmoScanViewer from "@/components/ai/pulmoscan/PulmoScanViewer";
import PulmoScanRiskPanel from "@/components/ai/pulmoscan/PulmoScanRiskPanel";

interface PulmoAnalysis {
  imageType: string;
  scanModality?: string;
  imageQuality: string;
  anatomicalStructures: { name: string; status: string; description: string }[];
  findings: {
    location: string;
    description: string;
    severity: "normal" | "mild" | "moderate" | "severe";
    possibleDiagnoses: { name: string; probability: string; icd10: string }[];
  }[];
  overallAssessment: { riskLevel: "normal" | "attention" | "critical"; summary: string; keyFindings: string[] };
  recommendations: string[];
  suggestedSpecialist: string;
  followUpStudies: string[];
  urgentAttention: boolean;
  disclaimer: string;
  pulmoScan?: PulmoScanTelemetry;
}

const FOCUS_AREAS = [
  "To'liq ko'krak qafasi (PA + Yon)",
  "O'pka to'qimasi (parenxima)",
  "Plevra bo'shlig'i va sinuslar",
  "O'pka cho'qqilari (TB skrining)",
  "Bronxlar va hilus",
  "Mediastinum va yurak soyasi",
  "Qovurg'alar va diafragma",
];

const SEVERITY_STYLE = {
  normal: { label: "Me'yorda", cls: "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900" },
  mild: { label: "Yengil", cls: "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900" },
  moderate: { label: "O'rtacha", cls: "bg-orange-50 dark:bg-orange-950/30 border-orange-200 dark:border-orange-900" },
  severe: { label: "Jiddiy", cls: "bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900" },
} as const;

export default function AIRadiologyPulmonologyPage() {
  const { user } = useAuth();
  const [projection, setProjection] = useState<Exclude<PulmoProjection, "unknown">>("PA");
  const [bodyPart, setBodyPart] = useState("To'liq ko'krak qafasi (PA + Yon)");
  const [patientAge, setPatientAge] = useState("");
  const [clinicalInfo, setClinicalInfo] = useState("");
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [reportImages, setReportImages] = useState<string[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [pipeline, setPipeline] = useState<PulmoVisionPipelineResult | null>(null);
  const [analysis, setAnalysis] = useState<PulmoAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const activeScanImage = reportImages[activeImageIndex] ?? filePreview;

  useEffect(() => {
    if (!activeScanImage) {
      setPipeline(null);
      return;
    }
    let cancelled = false;
    runPulmoScanVisionPipeline(
      activeScanImage,
      activeImageIndex === 0 ? analysis?.pulmoScan?.regionsOfInterest ?? [] : [],
    )
      .then((res) => { if (!cancelled) setPipeline(res); })
      .catch(() => { if (!cancelled) setPipeline(null); });
    return () => { cancelled = true; };
  }, [activeScanImage, activeImageIndex, analysis?.pulmoScan?.regionsOfInterest]);

  useEffect(() => () => { if (filePreview?.startsWith("blob:")) URL.revokeObjectURL(filePreview); }, [filePreview]);

  const handleFilesChange = (files: File[]) => {
    setUploadedFiles(files);
    setActiveImageIndex(0);
    setAnalysis(null);
    setReportImages([]);
    setFilePreview((prev) => {
      if (prev?.startsWith("blob:")) URL.revokeObjectURL(prev);
      const firstImg = files.find((f) => isImageRadiologyFile(f));
      return firstImg ? URL.createObjectURL(firstImg) : null;
    });
  };

  const handlePreviewFile = (file: File) => {
    if (!isImageRadiologyFile(file)) return;
    setFilePreview((prev) => {
      if (prev?.startsWith("blob:")) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  };

  const handleAnalyze = async () => {
    if (!uploadedFiles.length) {
      toast({ title: "Tasvir tanlang", description: "Ko'krak qafasi rentgen yoki KT faylini yuklang.", variant: "destructive" });
      return;
    }
    setIsLoading(true);
    try {
      const prepared = await prepareRadiologyImages(uploadedFiles);
      setReportImages(prepared);
      setActiveImageIndex(0);
      const scanType = projection === "CT" ? "ct" : "xray";
      const payload = {
        ...radiologyImagePayload(prepared),
        scanType,
        bodyPart: `${bodyPart || "Ko'krak qafasi"} · Proyeksiya: ${projection}`,
        patientAge: patientAge.trim() || undefined,
        clinicalInfo: radiologyClinicalContext(
          `Proyeksiya: ${projection}. Tekshiruv sohasi: ${bodyPart}. ${clinicalInfo.trim()}`.trim(),
          scanType,
        ),
      };
      const { data, error } = await supabase.functions.invoke("ai-radiology-pulmonology", {
        body: withLang(payload),
      });
      if (error) throw new Error(error.message || "AI tahlil xatosi");
      if (data?.error) throw new Error(String(data.error));
      const normalized = normalizeRadiologyAnalysis(data, scanType) as PulmoAnalysis;
      setAnalysis(normalized);
      toast({ title: "PulmoScan AI tahlili tayyor" });
    } catch (e) {
      toast({
        title: "Tahlil bajarilmadi",
        description: e instanceof Error ? e.message : "Qayta urinib ko'ring",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user || !analysis) {
      toast({ title: "Saqlash uchun hisobga kiring", variant: "destructive" });
      return;
    }
    setIsSaving(true);
    try {
      const findingsSummary = analysis.findings
        .map((f) => `${f.location}: ${f.description} (${SEVERITY_STYLE[f.severity]?.label || f.severity})`)
        .join("\n");
      const { error } = await supabase.from("medical_records").insert({
        user_id: user.id,
        record_type: "test_result",
        title: `PulmoScan AI (${projection}) · ${analysis.pulmoScan?.primaryCategory || analysis.imageType}`,
        description: `[PulmoScan AI · ${projection}] ${analysis.overallAssessment.summary}\n\nTopilmalar:\n${findingsSummary || "Aniqlanmadi"}\n\nTavsiyalar: ${analysis.recommendations.join(", ")}\n\nMutaxassis: ${analysis.suggestedSpecialist}`,
      });
      if (error) throw error;
      toast({ title: "Natija tibbiy kartangizga saqlandi" });
    } catch (e) {
      toast({ title: "Saqlab bo'lmadi", description: e instanceof Error ? e.message : "", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    handleFilesChange([]);
    setClinicalInfo("");
    setPatientAge("");
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <RadiologyOnboardingModal
        title="PulmoScan AI · Pulmonologiya (Rentgen va KT)"
        bodyParts={FOCUS_AREAS}
        storageKey="onboard-ai-radiology-pulmonology-v1"
      />
      <main className="flex-1 container mx-auto px-4 py-6 max-w-6xl space-y-6">
        <Breadcrumb items={[{ label: "AI Radiologiya", href: "/ai-radiology" }, { label: "PulmoScan AI" }]} />

        {/* Header band */}
        <section className="rounded-2xl bg-gradient-to-br from-sky-700 via-cyan-800 to-slate-900 text-white p-5 sm:p-6 shadow-lg">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-xs font-medium">
                <Wind className="w-3.5 h-3.5" /> PulmoScan AI · 8 bosqichli ko'krak qafasi stansiyasi
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">AI Radiologiya · Pulmonologiya</h1>
              <p className="text-sm text-sky-100">
                Ko'krak qafasi rentgeni (PA, AP, Yon, Lordotik, Dekubitus) va KT bo'yicha o'pka to'qimasi, plevra bo'shlig'i, kaverna, bronxlar, mediastinum va 6 zona tahlili.
              </p>
            </div>
            <MedCoinCostBadge serviceId="ai-radiology-pulmonology" />
          </div>
        </section>

        <AIAccessBanner serviceId="ai-radiology-pulmonology" />

        {/* Step 1: Projection & Upload */}
        <section className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-4">
          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-foreground">1. Ko'krak qafasi proyeksiyasi va ko'rinish turi</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {PULMO_PROJECTIONS.map((item) => {
                const active = projection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setProjection(item.id)}
                    className={`rounded-xl border p-2.5 text-left transition-colors ${
                      active
                        ? "border-primary bg-primary/10 text-foreground"
                        : "border-border bg-background hover:bg-muted/60 text-muted-foreground"
                    }`}
                  >
                    <p className="text-xs font-semibold text-foreground">{item.label}</p>
                    <p className="text-[11px] leading-snug mt-0.5 line-clamp-2">{item.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-foreground">2. Rentgen / KT tasvirlarini yuklash (1–12 proyeksiya)</h2>
            <RadiologyImageUpload
              files={uploadedFiles}
              onChange={handleFilesChange}
              disabled={isLoading}
              onPreview={handlePreviewFile}
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Tekshiruv sohasi</label>
              <select
                value={bodyPart}
                onChange={(e) => setBodyPart(e.target.value)}
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                {FOCUS_AREAS.map((area) => <option key={area} value={area}>{area}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Bemor yoshi (ixtiyoriy)</label>
              <Input type="number" min={0} max={120} placeholder="Masalan: 38" value={patientAge} onChange={(e) => setPatientAge(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Shikoyat / klinik ma'lumot</label>
              <Textarea rows={1} placeholder="Yo'tal, isitma, hansirash, ko'krak og'rig'i, TB kontakti..." value={clinicalInfo} onChange={(e) => setClinicalInfo(e.target.value)} className="min-h-10" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button type="button" onClick={() => void handleAnalyze()} disabled={isLoading || uploadedFiles.length === 0}>
              {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
              {isLoading ? "8 bosqichda tahlil qilinmoqda..." : "PulmoScan AI tahlilini boshlash"}
            </Button>
            {(uploadedFiles.length > 0 || analysis) && (
              <Button type="button" variant="outline" onClick={handleReset} disabled={isLoading}>
                <RefreshCcw className="w-4 h-4 mr-2" /> Yangi tekshiruv
              </Button>
            )}
          </div>
        </section>

        {/* Interactive 8-stage PulmoScan Workstation */}
        {activeScanImage && (
          <section className="space-y-3">
            {reportImages.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {reportImages.map((src, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    className={`shrink-0 rounded-lg border p-1 transition-all ${
                      activeImageIndex === idx ? "border-primary ring-1 ring-primary" : "border-border opacity-75 hover:opacity-100"
                    }`}
                  >
                    <img src={src} alt={`Proyeksiya ${idx + 1}`} className="w-14 h-14 object-cover rounded" />
                    <span className="block text-[10px] text-center mt-0.5 text-muted-foreground">#{idx + 1}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="grid lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-7 min-w-0">
                <PulmoScanViewer
                  imageSrc={activeScanImage}
                  pipeline={pipeline}
                  telemetry={analysis?.pulmoScan}
                  projectionLabel={projection}
                />
              </div>
              <div className="lg:col-span-5 min-w-0">
                <PulmoScanRiskPanel
                  riskLevel={analysis?.overallAssessment.riskLevel ?? "attention"}
                  summary={analysis?.overallAssessment.summary ?? "Tasvir 8 bosqichli ko'rinishda tayyorlandi. To'liq AI xulosa va 6 zona baholashi uchun tahlilni boshlang."}
                  telemetry={analysis?.pulmoScan}
                  metrics={pipeline?.metrics}
                />
              </div>
            </div>
          </section>
        )}

        {/* Full Clinical Report */}
        {analysis && (
          <section className="rounded-2xl border border-border bg-card p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
              <div>
                <h2 className="text-lg font-bold text-foreground">Tizimli pulmonologik radiologiya xulosasi</h2>
                <p className="text-xs text-muted-foreground">
                  {analysis.imageType} · Sifat: {analysis.imageQuality} · Mutaxassis: {analysis.suggestedSpecialist}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <RadiologyPdfButton title={`PulmoScan AI (${projection})`} name={user?.email ?? ""} analysis={analysis} images={reportImages} />
                <Button type="button" variant="outline" size="sm" onClick={() => void handleSave()} disabled={isSaving}>
                  {isSaving ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Save className="w-4 h-4 mr-1.5" />}
                  Saqlash
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
                  <Printer className="w-4 h-4 mr-1.5" /> Chop etish
                </Button>
              </div>
            </div>

            {analysis.urgentAttention && (
              <div className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>Shoshilinch radiolog yoki pulmonolog ko'rigi tavsiya etiladi.</span>
              </div>
            )}

            {analysis.anatomicalStructures.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-foreground">Anatomik strukturalar (to'qima, bo'shliq, mediastinum, suyaklar)</h3>
                <div className="grid sm:grid-cols-2 gap-2">
                  {analysis.anatomicalStructures.map((st, idx) => (
                    <div key={idx} className="rounded-xl border border-border p-3 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-foreground">{st.name}</span>
                        <Badge variant={st.status === "abnormal" ? "destructive" : "secondary"}>
                          {st.status === "abnormal" ? "O'zgarish" : "Me'yorda"}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{st.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {analysis.findings.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-foreground">Topilmalar va differensial tashxis (ICD-10)</h3>
                <div className="space-y-2">
                  {analysis.findings.map((f, idx) => {
                    const st = SEVERITY_STYLE[f.severity] ?? SEVERITY_STYLE.normal;
                    return (
                      <div key={idx} className={`rounded-xl border p-3 space-y-1.5 ${st.cls}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-foreground">{f.location}</span>
                          <Badge variant="outline">{st.label}</Badge>
                        </div>
                        <p className="text-xs text-foreground/90">{f.description}</p>
                        {f.possibleDiagnoses.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {f.possibleDiagnoses.map((d, j) => (
                              <Badge key={j} variant="secondary" className="text-[11px]">
                                {d.name} · {d.probability}{d.icd10 ? ` · ${d.icd10}` : ""}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-foreground">Tavsiyalar</h3>
                <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
                  {analysis.recommendations.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
              {analysis.followUpStudies.length > 0 && (
                <div className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-foreground">Keyingi tekshiruvlar</h3>
                  <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
                    {analysis.followUpStudies.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
              <span>{analysis.disclaimer}</span>
              <Link to="/doctors?specialty=pulmonolog" className="text-primary font-medium hover:underline">
                Pulmonolog qabuliga yozilish →
              </Link>
            </div>
          </section>
        )}

        <AiUsageLog serviceIdPrefix="ai-radiology" title="Radiology tranzaksiyalari (Med Coin)" />
      </main>
      <Footer />
    </div>
  );
}

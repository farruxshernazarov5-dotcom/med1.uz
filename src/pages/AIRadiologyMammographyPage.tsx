import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Loader2,
  Printer,
  RefreshCcw,
  Save,
  Scan,
  Share2,
  Sparkles,
  Upload,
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
import { prepareRadiologyImages, radiologyImagePayload } from "@/lib/radiologyImages";
import MedCoinCostBadge from "@/components/medcoin/MedCoinCostBadge";
import AIAccessBanner from "@/components/ai/AIAccessBanner";
import RadiologyOnboardingModal from "@/components/ai/RadiologyOnboardingModal";
import AiUsageLog from "@/components/ai/AiUsageLog";
import { normalizeRadiologyAnalysis } from "@/lib/aiJson";
import { radiologyClinicalContext } from "@/lib/radiologyReport";
import RadiologyPdfButton from "@/components/ai/RadiologyPdfButton";
import {
  runMammoScanVisionPipeline,
  type MammoScanTelemetry,
  type MammoVisionPipelineResult,
} from "@/lib/mammoScanVision";
import MammoScanViewer from "@/components/ai/mammoscan/MammoScanViewer";
import MammoScanRiskPanel from "@/components/ai/mammoscan/MammoScanRiskPanel";

type MammoProjection = "CC+MLO" | "CC" | "MLO";

interface MammoAnalysis {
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
  mammoScan?: MammoScanTelemetry;
}

const BODY_PARTS = [
  "O'ng meme (CC)",
  "O'ng meme (MLO)",
  "Chap meme (CC)",
  "Chap meme (MLO)",
  "Ikki tomonlama (CC + MLO)",
  "Aksiller soha",
  "Retroareolyar zona",
];

const SEVERITY_STYLE = {
  normal: { label: "Normal", bg: "bg-emerald-50 dark:bg-emerald-950/30", dot: "🟢" },
  mild: { label: "Yengil", bg: "bg-amber-50 dark:bg-amber-950/30", dot: "🟡" },
  moderate: { label: "O'rtacha", bg: "bg-orange-50 dark:bg-orange-950/30", dot: "🟠" },
  severe: { label: "Jiddiy", bg: "bg-rose-50 dark:bg-rose-950/30", dot: "🔴" },
} as const;

export default function AIRadiologyMammographyPage() {
  const { user } = useAuth();
  const [projection, setProjection] = useState<MammoProjection>("CC+MLO");
  const [bodyPart, setBodyPart] = useState("");
  const [patientAge, setPatientAge] = useState("");
  const [clinicalInfo, setClinicalInfo] = useState("");
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [analysis, setAnalysis] = useState<MammoAnalysis | null>(null);
  const [reportImages, setReportImages] = useState<string[]>([]);
  const [pipeline, setPipeline] = useState<MammoVisionPipelineResult | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const activeScanImage = reportImages[activeImageIndex] ?? filePreview;

  useEffect(() => {
    if (!activeScanImage) {
      setPipeline(null);
      return;
    }
    let cancelled = false;
    runMammoScanVisionPipeline(
      activeScanImage,
      activeImageIndex === 0 ? analysis?.mammoScan?.regionsOfInterest ?? [] : []
    )
      .then((res) => { if (!cancelled) setPipeline(res); })
      .catch(() => { if (!cancelled) setPipeline(null); });
    return () => { cancelled = true; };
  }, [activeScanImage, activeImageIndex, analysis?.mammoScan?.regionsOfInterest]);

  useEffect(() => () => { if (filePreview?.startsWith("blob:")) URL.revokeObjectURL(filePreview); }, [filePreview]);

  const handleFilesChange = (files: File[]) => {
    setUploadedFiles(files);
    setActiveImageIndex(0);
    setAnalysis(null);
    setReportImages([]);
    setFilePreview(null);
    const first = files.find((file) => file.type.startsWith("image/"));
    if (first) setFilePreview(URL.createObjectURL(first));
  };

  const handleAnalyze = async () => {
    if (!uploadedFiles.length) return;
    setIsLoading(true);
    try {
      const images = await prepareRadiologyImages(uploadedFiles);
      const projectionNote = `Proyeksiya: ${projection}${bodyPart ? `, soha: ${bodyPart}` : ""}`;
      const body = withLang({
        ...radiologyImagePayload(images),
        scanType: "xray",
        bodyPart: bodyPart || `Mammografiya (${projection})`,
        patientAge,
        patientGender: "female",
        clinicalInfo: radiologyClinicalContext(
          clinicalInfo ? `${projectionNote}. ${clinicalInfo}` : projectionNote,
          "xray"
        ),
      });
      const { data, error } = await supabase.functions.invoke("ai-radiology-mammography", { body });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setReportImages(images);
      setActiveImageIndex(0);
      setAnalysis(normalizeRadiologyAnalysis(data, "xray") as MammoAnalysis);
    } catch (err: any) {
      toast({ title: "Xato", description: err.message || "Tahlil xatosi", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user || !analysis) {
      if (!user) toast({ title: "Tizimga kiring", description: "Saqlash uchun kirish kerak", variant: "destructive" });
      return;
    }
    setIsSaving(true);
    try {
      const birads = analysis.mammoScan?.biradsCategory ? `BI-RADS ${analysis.mammoScan.biradsCategory}` : "";
      const acr = analysis.mammoScan?.acrDensity ? `ACR ${analysis.mammoScan.acrDensity}` : "";
      const findingsSummary = analysis.findings
        .map((f) => `${f.location}: ${f.description} (${SEVERITY_STYLE[f.severity]?.label || f.severity})`)
        .join("\n");
      const { error } = await supabase.from("medical_records").insert({
        user_id: user.id,
        record_type: "test_result",
        title: `MammoScan AI · Mammografiya${birads ? ` (${birads})` : ""}`,
        description: `[MammoScan AI ${birads} ${acr}] ${analysis.overallAssessment.summary}\n\nTopilmalar:\n${findingsSummary}\n\nTavsiyalar: ${analysis.recommendations.join(", ")}\n\nMutaxassis: ${analysis.suggestedSpecialist}`,
        doctor_name: "MammoScan AI · Mammografiya",
        clinic_name: "Med1.uz AI",
        record_date: new Date().toISOString().slice(0, 10),
      });
      if (error) throw error;
      toast({ title: "Saqlandi", description: "Tibbiy tarixga qo'shildi" });
    } catch (err: any) {
      toast({ title: "Xato", description: err.message, variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setAnalysis(null);
    setUploadedFiles([]);
    setActiveImageIndex(0);
    setFilePreview(null);
    setReportImages([]);
    setPipeline(null);
    setBodyPart("");
    setClinicalInfo("");
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <Breadcrumb items={[
        { label: "Bosh sahifa", href: "/" },
        { label: "AI xizmatlar", href: "/ai-services" },
        { label: "AI Radiologiya 2.0", href: "/ai-radiology" },
        { label: "MammoScan AI · Mammografiya" },
      ]} />

      <section className="bg-slate-950 text-slate-100 border-b border-slate-800 py-5">
        <div className="container mx-auto px-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-pink-500/15 border border-pink-500/35 flex items-center justify-center">
              <Scan className="w-6 h-6 text-pink-400" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight">MAMMOSCAN AI · Mammografiya</h1>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-pink-500/15 border border-pink-500/35 text-pink-300">
                  BI-RADS (0–6) · ACR · 8-bosqichli CV
                </span>
              </div>
              <p className="text-xs text-slate-400">
                5 qatlamli ko'ruvchi, pektoral ajratish, CLAHE, mikrokalsifikat filtri, chizg'ich va radiomika tahlili
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <MedCoinCostBadge serviceId="ai-radiology-mammography" />
            {analysis && (
              <>
                <RadiologyPdfButton title="MammoScan AI · Mammografiya" name={user?.email ?? ""} analysis={analysis} images={reportImages} />
                <Button size="sm" variant="outline" onClick={handleReset} className="border-slate-700 bg-slate-900 text-slate-200">
                  <RefreshCcw className="w-3.5 h-3.5 mr-1.5" /> Yangi skan
                </Button>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-6 max-w-6xl space-y-5">
        <AIAccessBanner serviceId="ai-radiology-mammography" serviceName="MammoScan AI · Mammografiya" />
        <RadiologyOnboardingModal
          title="MammoScan AI · Mammografiya (CC / MLO)"
          bodyParts={BODY_PARTS}
          storageKey="onboard-ai-radiology-mammography-v1"
        />

        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-3.5 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-amber-800 dark:text-amber-200">
            <strong>Ogohlantirish:</strong> MammoScan AI va kompyuter ko'rishi o'lchovlari (BI-RADS, ACR zichlik, mikrokalsifikat filtri) yakuniy tibbiy tashxis emas. Natijani mammolog yoki onkolog-radiolog bilan tasdiqlang.
          </p>
        </div>

        {reportImages.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-2" aria-label="Tekshirilgan proyeksiyalar">
            {reportImages.map((image, i) => (
              <Button key={i} variant={activeImageIndex === i ? "default" : "outline"} onClick={() => setActiveImageIndex(i)} className="h-auto shrink-0 p-1.5" aria-label={`Proyeksiya ${i + 1}`}>
                <img src={image} alt={`Proyeksiya ${i + 1}`} className="w-16 h-16 object-contain rounded" />
              </Button>
            ))}
          </div>
        )}

        {!analysis && (
          <div className="grid lg:grid-cols-[360px_1fr] gap-5 items-start">
            <div className="space-y-4">
              <div className="bg-card border border-border rounded-xl p-4">
                <h3 className="font-semibold text-sm mb-2.5 flex items-center gap-2">
                  <Scan className="w-4 h-4 text-primary" /> Mammografiya proyeksiyasi
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { id: "CC+MLO" as const, label: "CC + MLO", desc: "To'liq juftlik" },
                    { id: "CC" as const, label: "CC", desc: "Kraniokaudal" },
                    { id: "MLO" as const, label: "MLO", desc: "Mediolateral" },
                  ]).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setProjection(st.id)}
                      className={`p-2 rounded-lg border-2 text-left transition-all ${
                        projection === st.id ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"
                      }`}
                    >
                      <div className="text-xs font-semibold">{st.label}</div>
                      <div className="text-[10px] text-muted-foreground">{st.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-card border border-border rounded-xl p-4">
                <h3 className="font-semibold text-sm mb-2.5">Anatomik soha (ixtiyoriy)</h3>
                <div className="flex flex-wrap gap-1.5">
                  {BODY_PARTS.map((p) => (
                    <Badge key={p} variant={bodyPart === p ? "default" : "outline"} className="cursor-pointer" onClick={() => setBodyPart(bodyPart === p ? "" : p)}>
                      {bodyPart === p ? "✓ " : ""}{p}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="bg-card border border-border rounded-xl p-4 space-y-2.5">
                <h3 className="font-semibold text-sm">Klinik ma'lumotlar (ixtiyoriy)</h3>
                <Input type="number" min={18} max={110} placeholder="Bemor yoshi" value={patientAge} onChange={(e) => setPatientAge(e.target.value)} />
                <Textarea
                  placeholder="Oilaviy anamnez, palpatsiyada tugun, og'riq, oldingi BI-RADS natijasi va h.k."
                  value={clinicalInfo}
                  onChange={(e) => setClinicalInfo(e.target.value)}
                  rows={3}
                />
              </div>

              <Button onClick={handleAnalyze} disabled={!uploadedFiles.length || isLoading} size="lg" className="w-full">
                {isLoading ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> MammoScan AI tahlil qilinmoqda...</>
                ) : (
                  <><Sparkles className="w-4 h-4 mr-2" /> MammoScan AI tahlil boshlash (25 Med Coin)</>
                )}
              </Button>
            </div>

            <div className="space-y-4">
              <div className="bg-card border border-border rounded-xl p-4">
                <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                  <Upload className="w-4 h-4 text-primary" /> Mammografiya tasvirlarini yuklang (CC / MLO)
                </h3>
                <RadiologyImageUpload files={uploadedFiles} onChange={handleFilesChange} disabled={isLoading} onPreview={(file) => setFilePreview(URL.createObjectURL(file))} />
              </div>

              {activeScanImage && (
                <MammoScanViewer imageSrc={activeScanImage} pipeline={pipeline} projectionLabel={projection} />
              )}
            </div>
          </div>
        )}

        {analysis && (
          <div className="space-y-5">
            <div className="grid lg:grid-cols-[380px_1fr] gap-4 items-start">
              <MammoScanRiskPanel
                riskLevel={analysis.overallAssessment.riskLevel}
                summary={analysis.overallAssessment.summary}
                telemetry={analysis.mammoScan}
                metrics={pipeline?.metrics}
              />
              {activeScanImage && (
                <MammoScanViewer
                  imageSrc={activeScanImage}
                  pipeline={pipeline}
                  telemetry={activeImageIndex === 0 ? analysis.mammoScan : undefined}
                  projectionLabel={projection}
                />
              )}
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {analysis.findings.length > 0 && (
                <div className="bg-card border border-border rounded-xl p-4">
                  <h3 className="font-semibold text-sm mb-3">Mammografik topilmalar va ICD-10</h3>
                  <div className="space-y-2">
                    {analysis.findings.map((f, i) => {
                      const sc = SEVERITY_STYLE[f.severity] ?? SEVERITY_STYLE.normal;
                      return (
                        <div key={i} className={`p-3 rounded-lg ${sc.bg}`}>
                          <div className="flex items-start gap-2">
                            <span>{sc.dot}</span>
                            <div className="flex-1">
                              <div className="text-xs font-semibold">{f.location}</div>
                              <p className="text-sm">{f.description}</p>
                              {f.possibleDiagnoses.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-1.5">
                                  {f.possibleDiagnoses.map((d, j) => (
                                    <Badge key={j} variant="outline" className="text-[10px]">
                                      {d.name} {d.icd10 && `· ${d.icd10}`}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {analysis.anatomicalStructures.length > 0 && (
                  <div className="bg-card border border-border rounded-xl p-4">
                    <h3 className="font-semibold text-sm mb-2.5">Anatomik strukturalar</h3>
                    <div className="space-y-1.5 text-xs">
                      {analysis.anatomicalStructures.map((s, i) => (
                        <div key={i} className="flex items-start justify-between gap-2 border-b border-border/60 pb-1.5 last:border-0">
                          <div>
                            <span className="font-semibold">{s.name}:</span>{" "}
                            <span className="text-muted-foreground">{s.description}</span>
                          </div>
                          <Badge variant={s.status === "abnormal" ? "destructive" : "outline"} className="text-[10px] flex-shrink-0">
                            {s.status === "abnormal" ? "O'zgarish" : "Normal"}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="bg-card border border-border rounded-xl p-4 space-y-2">
                  <h3 className="font-semibold text-sm">Tavsiyalar va keyingi qadam</h3>
                  <ul className="text-xs sm:text-sm space-y-1 list-disc list-inside text-muted-foreground">
                    {analysis.recommendations.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                  <div className="text-xs sm:text-sm pt-2 border-t border-border">
                    <strong>Mutaxassis:</strong> {analysis.suggestedSpecialist}
                  </div>
                  {analysis.followUpStudies.length > 0 && (
                    <div className="text-xs sm:text-sm">
                      <strong>Keyingi tekshiruvlar:</strong> {analysis.followUpStudies.join(", ")}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button onClick={handleSave} disabled={isSaving} variant="outline">
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4 mr-1.5" /> Tibbiy tarixga saqlash</>}
              </Button>
              <RadiologyPdfButton title="MammoScan AI · Mammografiya" name={user?.email ?? ""} analysis={analysis} images={reportImages} />
              <Button
                variant="outline"
                onClick={async () => {
                  const text = `MammoScan AI · Mammografiya\n\n${analysis.overallAssessment.summary}\n\nMutaxassis: ${analysis.suggestedSpecialist}\n\nMed1.uz AI`;
                  if (navigator.share) {
                    try { await navigator.share({ title: "MammoScan AI", text, url: window.location.href }); } catch { /* ignore */ }
                  } else {
                    await navigator.clipboard.writeText(text);
                    toast({ title: "Nusxalandi", description: "Xulosa buferga nusxalandi" });
                  }
                }}
              >
                <Share2 className="w-4 h-4 mr-1.5" /> Ulashish
              </Button>
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="w-4 h-4 mr-1.5" /> Chop etish
              </Button>
              <Button onClick={handleReset} variant="outline">
                <RefreshCcw className="w-4 h-4 mr-1.5" /> Yangi tahlil
              </Button>
              <Link to="/ai-radiology" className="ml-auto">
                <Button variant="ghost" size="sm">Boshqa Radiology moduli →</Button>
              </Link>
            </div>

            <p className="text-xs text-muted-foreground italic">{analysis.disclaimer}</p>
          </div>
        )}

        <AiUsageLog serviceIdPrefix="ai-radiology" title="Radiology tranzaksiyalari (Med Coin)" />
      </section>

      <Footer />
    </div>
  );
}

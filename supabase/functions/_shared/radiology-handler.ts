// Shared handler for specialized radiology AI sub-modules.
// Each sub-module (pulmonology, brain, bone, chest-ct, mammography, abdomen, spine)
// uses this handler with its own subModule id + specialized prompt overlay.

import { enforceAiAccess, refundAiCredits } from "./ai-access.ts";
import { instrumentJson, instrumentError, statusFromHttp } from "./ai-instrument.ts";
import { languageInstructionDetailed, detectLangFromText, normalizeLang } from "./lang.ts";
import { cleanAiText, parseAiJsonObject } from "./json.ts";
import { radiologyRequestImages, RADIOLOGY_SERIES_INSTRUCTION } from "./radiology-images.ts";
import { FINDING_REGION_INSTRUCTION, normalizeFindingRegion } from "./radiology-findings.ts";

export const radiologyCorsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-med1-channel, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

export type RadiologySubModule =
  | "pulmonology"
  | "brain"
  | "bone"
  | "chest-ct"
  | "mammography"
  | "abdomen"
  | "spine";

interface SubModuleConfig {
  title: string;         // uz label
  focus: string;         // system prompt focus block
  defaultScan: "xray" | "mri" | "ct";
  specialist: string;
}

export const SUBMODULE_CONFIG: Record<RadiologySubModule, SubModuleConfig> = {
  pulmonology: {
    title: "Pulmonologiya (o'pka)",
    focus:
      "Sen AI Radiolog — pulmonologik tasvirlarni tahlil qilishga ixtisoslashgansan. O'pka to'qimasi, plevra, bronxlar, mediastinum, diafragmani sistematik tekshir. TB, pnevmoniya, COVID izlari, o'sma, plevral suyuqlik, pnevmotoraks belgilarini ko'zla. Fleischner Society tavsiyalarini bil.",
    defaultScan: "xray",
    specialist: "Pulmonolog / Radiolog",
  },
  brain: {
    title: "Miya (Brain MRI/CT)",
    focus:
      "Sen AI Radiolog — miya MRT va KT tasvirlariga ixtisoslashgansan. Kortikal-subkortikal strukturalar, qorinchalar, bazal ganglio, oq modda, mozjazok, miya poyasini ko'zdan kechir. Insult (ishemik/gemorragik), o'sma, atrofiya, demielinizatsiya, gidrosefaliya, gematoma izlarini toping. ASPECTS shkalasi va MRI protokollari (DWI/FLAIR/T2) bo'yicha izohla.",
    defaultScan: "mri",
    specialist: "Neyroradiolog / Nevrolog",
  },
  bone: {
    title: "Suyak-Skelet Rentgen",
    focus:
      "Sen AI Radiolog — suyak-skelet rentgen tasvirlariga ixtisoslashgansan. Kortikal chegara, medulla, epifiz-metafiz, bo'g'im yorig'i, atrofdagi yumshoq to'qimalarni sistematik ko'r. Sinish (turi, joyi), dislokatsiya, osteoporoz, osteomiyelit, o'sma (litik/blastik), artroz, avaskulyar nekroz belgilarini aniqla. AO/OTA klassifikatsiyasi bo'yicha sinishni izohla.",
    defaultScan: "xray",
    specialist: "Travmatolog-Ortoped / Radiolog",
  },
  "chest-ct": {
    title: "Ko'krak KT (Chest CT)",
    focus:
      "Sen AI Radiolog — ko'krak KT tasvirlariga ixtisoslashgansan. O'pka parenximasi (HRCT patternlar), plevra, mediastinum, yurak, aorta, koronar tomirlar, limfa tugunlarini ko'zdan kechir. Nodul (Fleischner), ILD, PE (agar CT-PA bo'lsa), aorta anevrizmasi, mediastinal massa, limfadenopatiya belgilarini aniqla. Lung-RADS va CT severity score qo'llansin (agar mos bo'lsa).",
    defaultScan: "ct",
    specialist: "Torakal Radiolog / Pulmonolog",
  },
  mammography: {
    title: "Mammografiya",
    focus:
      "Sen AI Radiolog — mammografiya tasvirlariga ixtisoslashgansan. Fibroglandulyar to'qima zichligi (ACR A-D), tugun (shakl, chegara, zichlik), mikrokalsifikatlar (turi, taqsimoti), me'moriy buzilish, teri qalinlashuvi, meme so'rg'ichi retraksiyasini ko'zdan kechir. BI-RADS (0–6) kategoriya bering. Ikkala meme simmetriyasini solishtiring.",
    defaultScan: "xray",
    specialist: "Mammolog / Onkolog-Radiolog",
  },
  abdomen: {
    title: "Qorin bo'shlig'i (Abdomen CT/MRI)",
    focus:
      "Sen AI Radiolog — qorin bo'shlig'i KT/MRT tasvirlariga ixtisoslashgansan. Jigar (segmentlar), o't pufagi, oshqozon osti bezi, taloq, buyraklar, ustki qorinlar, ichaklar, mezenterik tomirlar, limfa tugunlarini sistematik ko'r. Toshlar, kista, o'sma (LI-RADS), abssess, ichak obstruksiyasi, appenditsit, divertikulit belgilarini aniqla.",
    defaultScan: "ct",
    specialist: "Abdominal Radiolog / Gastroenterolog",
  },
  spine: {
    title: "Umurtqa (Spine MRI/Rentgen)",
    focus:
      "Sen AI Radiolog — umurtqa MRT va rentgen tasvirlariga ixtisoslashgansan. Umurtqa jismlari balandligi, disklar (dehidratatsiya, churra, protruziya), ligament, orqa miya kanali, foramenlar, spinal shnur intensivligini ko'r. Pfirrmann shkalasi (disk), stenozning darajasi (mild/moderate/severe), spondilolistez (Meyerding), listez darajasi, kompressiya sinishini aniqla.",
    defaultScan: "mri",
    specialist: "Vertebrolog / Neyroxirurg / Radiolog",
  },
};

const RADIOLOGY_DEPTH = `=== CHUQUR RADIOLOGIK TAVSIF ===
- Avval tasvir texnikasini bahola: modallik, proyeksiya/kesim, kontrast, sifat (artefakt, harakat, ekspozitsiya) va tahlilga yaroqliligi.
- Har bir anatomik sohani tizimli ko'rib chiq (normal sohalarni ham "o'zgarishsiz" deb qayd et) — hech bir sohani tashlab ketma.
- Topilmalarda joylashuv, o'lcham (taxminiy bo'lsa belgila), shakl, chegara, zichlik/signal va solishtirish uchun avvalgi tekshiruv zarurligini yoz.
- Tegishli shkalani qo'lla (BI-RADS, Lung-RADS, Fleischner, LI-RADS, Pfirrmann, ASPECTS) va ishonch darajasini (past/o'rta/yuqori) ko'rsat.
- Differensial tashxisni ehtimollik tartibida ber, qizil bayroqlarda shoshilinch murojaatni birinchi qatorda yoz.
- Keyingi qadam: qo'shimcha tekshiruv, kuzatuv muddati va mutaxassis. Tasvirda ko'rinmaganini o'ylab topma.`;

const BASE_SYSTEM_PROMPT = `Sen Med1.uz platformasining IXTISOSLASHGAN AI radiolog yordamchisisan. Sen ilmiy tibbiy bazalarga (ICD-10, SNOMED CT, ACR, RSNA, Fleischner, BI-RADS, Lung-RADS, LI-RADS, ASPECTS, Pfirrmann) asoslanib ishlaysan.

MUHIM QOIDALAR:
1. Foydalanuvchi yuborgan tibbiy tasvirni JUDA BATAFSIL tahlil qil
2. Anatomik strukturalarni sistematik ravishda tekshir
3. Patologik o'zgarishlarni ICD-10 kodi bilan ifodalab ber
4. YAKUNIY TASHXIS QOYMA — faqat tahlil va tavsiya ber
5. Foydalanuvchining so'nggi xabari tilida javob ber
6. Tasvir o'qilmasa yoki tibbiy tasvir bo'lmasa, buni ochiq ayt, topilmalarni bo'sh qoldir va sifatli material so'ra. Hech qachon majburan patologiya yoki normal natija yaratma.
7. Professional radiologiya terminologiyasidan foydalan
8. Artefaktlar va tasvir sifatini alohida baholab ber. Foto/bitta kesim to'liq DICOM seriyasi emas; ko'rinmagan ketma-ketlik, kontrast fazasi, o'lcham yoki shkalani taxmin qilma. BI-RADS, ASPECTS va boshqa shkalalarni faqat zarur material yetarli bo'lsa ishlat. Xulosada cheklov, keyingi tekshiruv va mos mutaxassis bo'lsin. Iqtibos yoki ilmiy havolalarni to'qima.

JAVOBNI FAQAT valid JSON object sifatida ber (markdown, \`\`\`json, izoh, salomlashish YO'Q):
{
  "imageType": "string",
  "scanModality": "xray|mri|ct",
  "imageQuality": "good|moderate|poor",
  "anatomicalStructures": [{"name": "Struktura", "status": "normal|abnormal", "description": "Tavsif"}],
  "findings": [{"location": "Joylashuv", "description": "Topilma", "severity": "normal|mild|moderate|severe", "possibleDiagnoses": [{"name": "Kasallik", "probability": "yuqori|o'rtacha|past", "icd10": "Kod"}]}],
  "overallAssessment": {"riskLevel": "normal|attention|critical", "summary": "Xulosa", "keyFindings": ["Topilma 1"]},
  "recommendations": ["Tavsiya 1"],
  "suggestedSpecialist": "Mutaxassis",
  "followUpStudies": ["Tekshiruv 1"],
  "urgentAttention": true|false,
  "disclaimer": "Bu AI tahlili yakuniy tashxis emas. Radiolog yoki shifokor ko'rigidan o'tish zarur."
}`;

const BRAIN_NEUROSCAN_EXTENSION = `
=== NEUROSCAN AI KENGAYTIRILGAN MAYDONLARI (FAQAT BOSH MIYA MRT/KT UCHUN) ===
Yuqoridagi JSON obyektiga qo'shimcha ravishda "neuroScan" maydonini ham kiriting:
"neuroScan": {
  "plane": "axial|sagittal|coronal|unknown",
  "sequence": "T1|T2|FLAIR|DWI|CT|unknown",
  "aspectsScore": number|null,
  "primaryCategory": "Masalan: Normal / Yaxshi sifatli shubha / Xavfli o'sma shubhasi / Ishemik o'zgarish / Gemorragik o'choq / Yallig'lanish",
  "gradeOrStage": "Faqat klinik asos bo'lsa qisqa daraja (masalan: Fazekas 2, ASPECTS 8/10), aks holda bo'sh satr",
  "riskDistribution": { "highRisk": 0-100, "benignOrLowRisk": 0-100, "normal": 0-100 },
  "midlineShiftMm": number|null,
  "midlineDirection": "none|left|right|unknown",
  "anatomicalLobe": "Aniq anatomik bo'lak nomi (masalan: Chakka bo'lagi (Temporal)) yoki O'zgarishsiz",
  "hemisphere": "left|right|bilateral|midline|none",
  "aiConfidence": 0-100,
  "regionsOfInterest": [
    { "id": "ROI-1", "label": "O'choq nomi", "x": 0.0-1.0, "y": 0.0-1.0, "w": 0.05-0.8, "h": 0.05-0.8, "confidence": 0-100, "severity": "normal|mild|moderate|severe" }
  ]
}
MUHIM: Agar tasvirda patologik o'choq ko'rinmasa yoki tasvir tibbiy bosh miya skani bo'lmasa, "regionsOfInterest" bo'sh massiv [] bo'lsin, "midlineShiftMm": 0 yoki null bo'lsin, hech qachon sun'iy o'sma yoki soxta koordinata o'ylab topma. x, y — yuqori chap burchak, w, h — kenglik va balandlik (0 dan 1 gacha normallashtirilgan).`;

const MAMMOGRAPHY_MAMMOSCAN_EXTENSION = `
=== MAMMOSCAN AI KENGAYTIRILGAN MAYDONLARI (FAQAT MAMMOGRAFIYA UCHUN) ===
Yuqoridagi JSON obyektiga qo'shimcha ravishda "mammoScan" maydonini ham kiriting:
"mammoScan": {
  "biradsCategory": "0|1|2|3|4A|4B|4C|5|6",
  "acrDensity": "A|B|C|D",
  "viewProjection": "CC|MLO|CC+MLO|spot|unknown",
  "laterality": "left|right|bilateral|unknown",
  "quadrant": "Masalan: Yuqori-tashqi kvadrant (UOQ), Retroareolyar zona, Aksiller soha yoki O'zgarishsiz",
  "microcalcifications": "none|benign|suspicious|clustered",
  "massMargins": "none|circumscribed|obscured|microlobulated|indistinct|spiculated",
  "architecturalDistortion": true|false,
  "symmetryStatus": "symmetric|asymmetric|focal_asymmetry|unknown",
  "primaryCategory": "Masalan: Normal (BI-RADS 1) / Yaxshi sifatli topilma (BI-RADS 2) / Kuzatuv zarur (BI-RADS 3) / Shubhali o'choq (BI-RADS 4) / Yuqori malignlik shubhasi (BI-RADS 5)",
  "riskDistribution": { "highRisk": 0-100, "benignOrLowRisk": 0-100, "normal": 0-100 },
  "aiConfidence": 0-100,
  "regionsOfInterest": [
    { "id": "ROI-1", "label": "Tugun / Mikrokalsifikat", "kind": "mass|microcalc|distortion|asymmetry", "x": 0.0-1.0, "y": 0.0-1.0, "w": 0.05-0.8, "h": 0.05-0.8, "confidence": 0-100, "severity": "normal|mild|moderate|severe" }
  ]
}
MUHIM: Agar tasvirda patologik o'choq ko'rinmasa yoki tasvir tibbiy mammogramma bo'lmasa, "regionsOfInterest" bo'sh massiv [] bo'lsin, "biradsCategory" esa "0" (baholab bo'lmasa) yoki "1" (normal) bo'lsin. Hech qachon sun'iy tugun, soxta mikrokalsifikat yoki noto'g'ri koordinata o'ylab topma. x, y — yuqori chap burchak, w, h — kenglik va balandlik (0 dan 1 gacha normallashtirilgan).`;

const PULMONOLOGY_PULMOSCAN_EXTENSION = `
=== PULMOSCAN AI KENGAYTIRILGAN MAYDONLARI (FAQAT PULMONOLOGIYA / KO'KRAK QAFASI RENTGEN VA KT UCHUN) ===
Yuqoridagi JSON obyektiga qo'shimcha ravishda "pulmoScan" maydonini ham kiriting:
"pulmoScan": {
  "viewProjection": "PA|AP|Lateral|Lordotic|Decubitus|CT|unknown",
  "lungRadsCategory": "0|1|2|3|4A|4B|4X|N/A",
  "parenchymaStatus": "normal|infiltrate|consolidation|ggo|fibrosis|emphysema|nodule|mixed",
  "pleuralSpaceStatus": "normal|effusion|pneumothorax|thickening|hydropneumothorax",
  "cavityPresent": true|false,
  "cavityDescription": "Agar kaverna/bo'shliq ko'rinsa joylashuvi va devori, aks holda bo'sh satr",
  "cardiothoracicRatioPct": number|null,
  "mediastinumStatus": "normal|widened|shifted_left|shifted_right|lymphadenopathy",
  "hilumBronchiStatus": "normal|peribronchial_thickening|bronchiectasis|hilar_enlargement",
  "chestWallDiaphragm": "Qovurg'alar, o'mrov, diafragma gumbazlari va subdiafragmal bo'shliq holati",
  "zones": {
    "rightUpper": "normal|mild|moderate|severe",
    "rightMiddle": "normal|mild|moderate|severe",
    "rightLower": "normal|mild|moderate|severe",
    "leftUpper": "normal|mild|moderate|severe",
    "leftMiddle": "normal|mild|moderate|severe",
    "leftLower": "normal|mild|moderate|severe"
  },
  "primaryCategory": "Masalan: O'zgarishsiz ko'krak qafasi / O'ng pastki bo'lak pnevmoniyasi shubhasi / Plevral suyuqlik / TB infiltrat shubhasi",
  "riskDistribution": { "highRisk": 0-100, "moderateOrInflammatory": 0-100, "normal": 0-100 },
  "aiConfidence": 0-100,
  "regionsOfInterest": [
    { "id": "ROI-1", "label": "Infiltrat / Plevra / Nodul / Kaverna", "kind": "parenchyma|pleura|cavity|nodule|mediastinum|bone", "x": 0.0-1.0, "y": 0.0-1.0, "w": 0.05-0.8, "h": 0.05-0.8, "confidence": 0-100, "severity": "normal|mild|moderate|severe" }
  ]
}
MUHIM: Agar tasvirda patologiya ko'rinmasa yoki tasvir ko'krak qafasi rentgen/KT bo'lmasa, "regionsOfInterest" bo'sh massiv [] bo'lsin, barcha zonalar "normal" bo'lsin va sun'iy infiltrat, kaverna yoki pnevmotoraks o'ylab topma. x, y — yuqori chap burchak, w, h — kenglik va balandlik (0 dan 1 gacha normallashtirilgan).`;

function clamp01(v: unknown, fallback = 0): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

function normalizeNeuroScan(raw: unknown, riskLevel: string) {
  if (!raw || typeof raw !== "object") return undefined;
  const ns = raw as Record<string, unknown>;
  const rd = (ns.riskDistribution && typeof ns.riskDistribution === "object")
    ? ns.riskDistribution as Record<string, unknown>
    : {};
  const h = Number(rd.highRisk);
  const b = Number(rd.benignOrLowRisk);
  const n = Number(rd.normal);
  const validSum = Number.isFinite(h) && Number.isFinite(b) && Number.isFinite(n) && (h + b + n) > 0;
  const sum = validSum ? Math.max(0, h) + Math.max(0, b) + Math.max(0, n) : 100;
  const highRisk = validSum ? Math.round((Math.max(0, h) / sum) * 1000) / 10 : (riskLevel === "critical" ? 78 : riskLevel === "attention" ? 22 : 3);
  const benignOrLowRisk = validSum ? Math.round((Math.max(0, b) / sum) * 1000) / 10 : (riskLevel === "critical" ? 18 : riskLevel === "attention" ? 58 : 12);
  const normal = Math.max(0, Math.round((100 - highRisk - benignOrLowRisk) * 10) / 10);

  const rois = Array.isArray(ns.regionsOfInterest)
    ? ns.regionsOfInterest.slice(0, 6).map((r: any, idx: number) => ({
        id: String(r?.id ?? `ROI-${idx + 1}`),
        label: String(r?.label ?? `O'choq #${idx + 1}`),
        x: clamp01(r?.x, 0.35),
        y: clamp01(r?.y, 0.35),
        w: Math.max(0.05, Math.min(0.85, clamp01(r?.w, 0.18))),
        h: Math.max(0.05, Math.min(0.85, clamp01(r?.h, 0.18))),
        confidence: Math.max(0, Math.min(100, Math.round(Number(r?.confidence) || 75))),
        severity: ["normal", "mild", "moderate", "severe"].includes(String(r?.severity)) ? String(r.severity) : "moderate",
      }))
    : [];

  const shiftVal = ns.midlineShiftMm === null || ns.midlineShiftMm === undefined || ns.midlineShiftMm === ""
    ? null
    : Math.max(0, Math.min(35, Math.round(Number(ns.midlineShiftMm) * 10) / 10));

  return {
    plane: String(ns.plane ?? "axial"),
    sequence: String(ns.sequence ?? "unknown"),
    aspectsScore: Number.isFinite(Number(ns.aspectsScore)) && ns.aspectsScore !== null ? Math.max(0, Math.min(10, Math.round(Number(ns.aspectsScore)))) : null,
    primaryCategory: String(ns.primaryCategory ?? ""),
    gradeOrStage: String(ns.gradeOrStage ?? ""),
    riskDistribution: { highRisk, benignOrLowRisk, normal },
    midlineShiftMm: Number.isFinite(shiftVal as number) ? shiftVal : null,
    midlineDirection: ["none", "left", "right", "unknown"].includes(String(ns.midlineDirection)) ? String(ns.midlineDirection) : "unknown",
    anatomicalLobe: String(ns.anatomicalLobe ?? "Aniqlashtirilmoqda"),
    hemisphere: ["left", "right", "bilateral", "midline", "none"].includes(String(ns.hemisphere)) ? String(ns.hemisphere) : "none",
    aiConfidence: Math.max(0, Math.min(100, Math.round(Number(ns.aiConfidence) || 82))),
    regionsOfInterest: rois,
  };
}

function normalizeMammoScan(raw: unknown, riskLevel: string) {
  if (!raw || typeof raw !== "object") return undefined;
  const ms = raw as Record<string, unknown>;
  const rd = (ms.riskDistribution && typeof ms.riskDistribution === "object")
    ? ms.riskDistribution as Record<string, unknown>
    : {};
  const h = Number(rd.highRisk);
  const b = Number(rd.benignOrLowRisk);
  const n = Number(rd.normal);
  const validSum = Number.isFinite(h) && Number.isFinite(b) && Number.isFinite(n) && (h + b + n) > 0;
  const sum = validSum ? Math.max(0, h) + Math.max(0, b) + Math.max(0, n) : 100;
  const highRisk = validSum ? Math.round((Math.max(0, h) / sum) * 1000) / 10 : (riskLevel === "critical" ? 76 : riskLevel === "attention" ? 24 : 3);
  const benignOrLowRisk = validSum ? Math.round((Math.max(0, b) / sum) * 1000) / 10 : (riskLevel === "critical" ? 19 : riskLevel === "attention" ? 56 : 14);
  const normal = Math.max(0, Math.round((100 - highRisk - benignOrLowRisk) * 10) / 10);

  const validBirads = ["0", "1", "2", "3", "4A", "4B", "4C", "5", "6"];
  const rawBirads = String(ms.biradsCategory ?? "").toUpperCase().replace(/^BI-RADS\s*/i, "").trim();
  const biradsCategory = validBirads.includes(rawBirads)
    ? rawBirads
    : (riskLevel === "critical" ? "4B" : riskLevel === "attention" ? "3" : "1");

  const rawAcr = String(ms.acrDensity ?? "").toUpperCase().replace(/^ACR\s*/i, "").trim();
  const acrDensity = ["A", "B", "C", "D"].includes(rawAcr) ? rawAcr : "B";

  const rois = Array.isArray(ms.regionsOfInterest)
    ? ms.regionsOfInterest.slice(0, 6).map((r: any, idx: number) => ({
        id: String(r?.id ?? `ROI-${idx + 1}`),
        label: String(r?.label ?? `O'choq #${idx + 1}`),
        kind: ["mass", "microcalc", "distortion", "asymmetry"].includes(String(r?.kind)) ? String(r.kind) : "mass",
        x: clamp01(r?.x, 0.35),
        y: clamp01(r?.y, 0.35),
        w: Math.max(0.05, Math.min(0.85, clamp01(r?.w, 0.16))),
        h: Math.max(0.05, Math.min(0.85, clamp01(r?.h, 0.16))),
        confidence: Math.max(0, Math.min(100, Math.round(Number(r?.confidence) || 75))),
        severity: ["normal", "mild", "moderate", "severe"].includes(String(r?.severity)) ? String(r.severity) : "moderate",
      }))
    : [];

  return {
    biradsCategory,
    acrDensity,
    viewProjection: ["CC", "MLO", "CC+MLO", "spot", "unknown"].includes(String(ms.viewProjection)) ? String(ms.viewProjection) : "unknown",
    laterality: ["left", "right", "bilateral", "unknown"].includes(String(ms.laterality)) ? String(ms.laterality) : "unknown",
    quadrant: String(ms.quadrant ?? "Aniqlashtirilmoqda"),
    microcalcifications: ["none", "benign", "suspicious", "clustered"].includes(String(ms.microcalcifications)) ? String(ms.microcalcifications) : "none",
    massMargins: ["none", "circumscribed", "obscured", "microlobulated", "indistinct", "spiculated"].includes(String(ms.massMargins)) ? String(ms.massMargins) : "none",
    architecturalDistortion: Boolean(ms.architecturalDistortion),
    symmetryStatus: ["symmetric", "asymmetric", "focal_asymmetry", "unknown"].includes(String(ms.symmetryStatus)) ? String(ms.symmetryStatus) : "unknown",
    primaryCategory: String(ms.primaryCategory ?? ""),
    riskDistribution: { highRisk, benignOrLowRisk, normal },
    aiConfidence: Math.max(0, Math.min(100, Math.round(Number(ms.aiConfidence) || 82))),
    regionsOfInterest: rois,
  };
}

function normalizePulmoScan(raw: unknown, riskLevel: string) {
  if (!raw || typeof raw !== "object") return undefined;
  const ps = raw as Record<string, unknown>;
  const rd = (ps.riskDistribution && typeof ps.riskDistribution === "object")
    ? ps.riskDistribution as Record<string, unknown>
    : {};
  const h = Number(rd.highRisk);
  const m = Number(rd.moderateOrInflammatory);
  const n = Number(rd.normal);
  const validSum = Number.isFinite(h) && Number.isFinite(m) && Number.isFinite(n) && (h + m + n) > 0;
  const sum = validSum ? Math.max(0, h) + Math.max(0, m) + Math.max(0, n) : 100;
  const highRisk = validSum ? Math.round((Math.max(0, h) / sum) * 1000) / 10 : (riskLevel === "critical" ? 76 : riskLevel === "attention" ? 24 : 4);
  const moderateOrInflammatory = validSum ? Math.round((Math.max(0, m) / sum) * 1000) / 10 : (riskLevel === "critical" ? 19 : riskLevel === "attention" ? 54 : 14);
  const normal = Math.max(0, Math.round((100 - highRisk - moderateOrInflammatory) * 10) / 10);

  const zRaw = (ps.zones && typeof ps.zones === "object") ? ps.zones as Record<string, unknown> : {};
  const zVal = (v: unknown) => (["normal", "mild", "moderate", "severe"].includes(String(v)) ? String(v) : "normal");

  const ctrNum = ps.cardiothoracicRatioPct === null || ps.cardiothoracicRatioPct === undefined || ps.cardiothoracicRatioPct === ""
    ? null
    : Math.max(20, Math.min(85, Math.round(Number(ps.cardiothoracicRatioPct) * 10) / 10));

  const rois = Array.isArray(ps.regionsOfInterest)
    ? ps.regionsOfInterest.slice(0, 6).map((r: any, idx: number) => ({
        id: String(r?.id ?? `ROI-${idx + 1}`),
        label: String(r?.label ?? `O'choq #${idx + 1}`),
        kind: ["parenchyma", "pleura", "cavity", "nodule", "mediastinum", "bone"].includes(String(r?.kind)) ? String(r.kind) : "parenchyma",
        x: clamp01(r?.x, 0.35),
        y: clamp01(r?.y, 0.35),
        w: Math.max(0.05, Math.min(0.85, clamp01(r?.w, 0.16))),
        h: Math.max(0.05, Math.min(0.85, clamp01(r?.h, 0.16))),
        confidence: Math.max(0, Math.min(100, Math.round(Number(r?.confidence) || 75))),
        severity: ["normal", "mild", "moderate", "severe"].includes(String(r?.severity)) ? String(r.severity) : "moderate",
      }))
    : [];

  return {
    viewProjection: ["PA", "AP", "Lateral", "Lordotic", "Decubitus", "CT", "unknown"].includes(String(ps.viewProjection)) ? String(ps.viewProjection) : "PA",
    lungRadsCategory: ["0", "1", "2", "3", "4A", "4B", "4X", "N/A"].includes(String(ps.lungRadsCategory)) ? String(ps.lungRadsCategory) : "N/A",
    parenchymaStatus: ["normal", "infiltrate", "consolidation", "ggo", "fibrosis", "emphysema", "nodule", "mixed"].includes(String(ps.parenchymaStatus)) ? String(ps.parenchymaStatus) : "normal",
    pleuralSpaceStatus: ["normal", "effusion", "pneumothorax", "thickening", "hydropneumothorax"].includes(String(ps.pleuralSpaceStatus)) ? String(ps.pleuralSpaceStatus) : "normal",
    cavityPresent: Boolean(ps.cavityPresent),
    cavityDescription: String(ps.cavityDescription ?? ""),
    cardiothoracicRatioPct: Number.isFinite(ctrNum as number) ? ctrNum : null,
    mediastinumStatus: ["normal", "widened", "shifted_left", "shifted_right", "lymphadenopathy"].includes(String(ps.mediastinumStatus)) ? String(ps.mediastinumStatus) : "normal",
    hilumBronchiStatus: ["normal", "peribronchial_thickening", "bronchiectasis", "hilar_enlargement"].includes(String(ps.hilumBronchiStatus)) ? String(ps.hilumBronchiStatus) : "normal",
    chestWallDiaphragm: String(ps.chestWallDiaphragm ?? "Qovurg'alar va diafragma gumbazlari ko'rib chiqildi."),
    zones: {
      rightUpper: zVal(zRaw.rightUpper),
      rightMiddle: zVal(zRaw.rightMiddle),
      rightLower: zVal(zRaw.rightLower),
      leftUpper: zVal(zRaw.leftUpper),
      leftMiddle: zVal(zRaw.leftMiddle),
      leftLower: zVal(zRaw.leftLower),
    },
    primaryCategory: String(ps.primaryCategory ?? ""),
    riskDistribution: { highRisk, moderateOrInflammatory, normal },
    aiConfidence: Math.max(0, Math.min(100, Math.round(Number(ps.aiConfidence) || 82))),
    regionsOfInterest: rois,
  };
}

function normalizeResult(parsed: Record<string, unknown> | null, content: string, scanType: string, defaultSpecialist: string, imageCount: number) {
  const obj = parsed ?? {};
  const assessment = (obj.overallAssessment && typeof obj.overallAssessment === "object") ? obj.overallAssessment as any : {};
  const riskLevel = ["normal", "attention", "critical"].includes(assessment.riskLevel) ? assessment.riskLevel : "attention";
  return {
    imageType: String(obj.imageType ?? "other"),
    scanModality: String(obj.scanModality ?? scanType ?? "xray"),
    imageQuality: ["good", "moderate", "poor"].includes(String(obj.imageQuality)) ? String(obj.imageQuality) : "moderate",
    anatomicalStructures: Array.isArray(obj.anatomicalStructures) ? obj.anatomicalStructures.map((raw: any) => ({
      name: String(raw?.name ?? "Anatomik struktura"),
      status: raw?.status === "abnormal" ? "abnormal" : "normal",
      description: String(raw?.description ?? "Ko'rib chiqildi."),
    })) : [],
    findings: Array.isArray(obj.findings) ? obj.findings.map((raw: any) => ({
      location: String(raw?.location ?? "Ko'rsatilmagan"),
      description: String(raw?.description ?? "Topilma tavsifi mavjud emas."),
      severity: ["normal", "mild", "moderate", "severe"].includes(raw?.severity) ? raw.severity : "normal",
      region: normalizeFindingRegion(raw, imageCount),
      possibleDiagnoses: Array.isArray(raw?.possibleDiagnoses) ? raw.possibleDiagnoses.map((d: any) => ({
        name: String(d?.name ?? "Aniqlashtirish kerak"),
        probability: String(d?.probability ?? "past"),
        icd10: String(d?.icd10 ?? ""),
      })) : [],
    })) : [],
    overallAssessment: {
      riskLevel,
      summary: String(assessment.summary ?? obj.summary ?? cleanAiText(content)),
      keyFindings: Array.isArray(assessment.keyFindings) ? assessment.keyFindings.map(String) : [],
    },
    recommendations: Array.isArray(obj.recommendations) && obj.recommendations.length > 0 ? obj.recommendations.map(String) : ["Radiolog yoki shifokorga murojaat qiling."],
    suggestedSpecialist: String(obj.suggestedSpecialist ?? defaultSpecialist),
    followUpStudies: Array.isArray(obj.followUpStudies) ? obj.followUpStudies.map(String) : [],
    urgentAttention: Boolean(obj.urgentAttention),
    disclaimer: String(obj.disclaimer ?? "Bu AI tahlili yakuniy tashxis emas."),
    ...(obj.neuroScan ? { neuroScan: normalizeNeuroScan(obj.neuroScan, riskLevel) } : {}),
    ...(obj.mammoScan ? { mammoScan: normalizeMammoScan(obj.mammoScan, riskLevel) } : {}),
    ...(obj.pulmoScan ? { pulmoScan: normalizePulmoScan(obj.pulmoScan, riskLevel) } : {}),
  };
}

export async function handleRadiologySubmodule(req: Request, subModule: RadiologySubModule, serviceId: string): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { headers: radiologyCorsHeaders });

  const __start = Date.now();
  let __usageId: string | null = null;
  let __userId: string | null = null;
  const cost = 25;
  const config = SUBMODULE_CONFIG[subModule];

  try {
    const __body = await req.json();
    let pageImages: string[];
    try { pageImages = radiologyRequestImages(__body); }
    catch (error) {
      return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Tasvir xatosi" }), {
        status: 400, headers: { ...radiologyCorsHeaders, "Content-Type": "application/json" },
      });
    }
    const access = await enforceAiAccess(req, serviceId);
    if (!access.allowed) {
      return new Response(JSON.stringify({ error: access.error }), {
        status: access.status,
        headers: { ...radiologyCorsHeaders, "Content-Type": "application/json" },
      });
    }
    __usageId = access.usageId ?? null;
    __userId = access.userId;

    const { imageBase64, imageMimeType, pdfPageImages, bodyPart, patientAge, patientGender, clinicalInfo, scanType } = __body;
    const __lang = detectLangFromText(clinicalInfo) ?? normalizeLang(__body?.lang);
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    if (!imageBase64 || !imageMimeType) {
      return new Response(JSON.stringify({ error: "Tibbiy tasvir yuklanmadi" }), {
        status: 400, headers: { ...radiologyCorsHeaders, "Content-Type": "application/json" },
      });
    }

    const effectiveScan = (scanType as string) || config.defaultScan;
    const scanLabel = effectiveScan === "mri" ? "MRT (MRI)" : effectiveScan === "ct" ? "KT (CT)" : "Rentgen";

    let userText = `Ushbu ${scanLabel} tasvirini "${config.title}" ixtisosi bo'yicha SISTEMATIK batafsil tahlil qil.\n\n`;
    userText += `Tekshiruv turi: ${scanLabel}\n`;
    if (bodyPart) userText += `Tana qismi: ${bodyPart}\n`;
    if (patientAge) userText += `Bemor yoshi: ${patientAge}\n`;
    if (patientGender) userText += `Bemor jinsi: ${patientGender}\n`;
    if (clinicalInfo) userText += `Klinik ma'lumot: ${clinicalInfo}\n`;
    userText += `\nBu ${config.title} yo'nalishidagi ixtisoslashgan tahlil. JSON formatda javob ber.`;

    userText += `\nYuborilgan tasvirlar: ${pageImages.length}. ${RADIOLOGY_SERIES_INSTRUCTION}`;

    const neuroExtra = subModule === "brain" ? `\n\n${BRAIN_NEUROSCAN_EXTENSION}` : "";
    const mammoExtra = subModule === "mammography" ? `\n\n${MAMMOGRAPHY_MAMMOSCAN_EXTENSION}` : "";
    const pulmoExtra = subModule === "pulmonology" ? `\n\n${PULMONOLOGY_PULMOSCAN_EXTENSION}` : "";
    const systemPrompt = `${BASE_SYSTEM_PROMPT}\n\n${FINDING_REGION_INSTRUCTION}${neuroExtra}${mammoExtra}${pulmoExtra}\n\n${RADIOLOGY_DEPTH}\n\n=== IXTISOS ===\n${config.focus}\n\nMutaxassis: ${config.specialist}`;

    const messages = [
      { role: "system", content: systemPrompt + languageInstructionDetailed(__lang) },
      {
        role: "user",
        content: [
          { type: "text", text: userText },
          ...pageImages.map((img: string) => ({
            type: "image_url",
            image_url: { url: `data:${pageImages.length > 1 ? "image/jpeg" : imageMimeType};base64,${img}` },
          })),
        ],
      },
    ];

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: access.model || "google/gemini-2.5-pro",
        max_completion_tokens: Math.max(access.maxTokens || 0, 4096),
        messages,
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      const status = response.status;
      await instrumentError(__usageId, __start, { status: statusFromHttp(status), errorCode: String(status), errorMessage: `AI gateway ${status}` });
      if (__userId) await refundAiCredits(__userId, serviceId, cost, `AI Gateway error ${status}`);
      if (status === 429) return new Response(JSON.stringify({ error: "So'rovlar limiti oshdi. Biroz kutib qayta urinib ko'ring." }), { status: 429, headers: { ...radiologyCorsHeaders, "Content-Type": "application/json" } });
      if (status === 402) return new Response(JSON.stringify({ error: "Xizmat vaqtincha mavjud emas." }), { status: 402, headers: { ...radiologyCorsHeaders, "Content-Type": "application/json" } });
      const t = await response.text();
      console.error(`${serviceId} AI gateway error:`, status, t);
      return new Response(JSON.stringify({ error: "AI xizmati xatosi" }), { status: 500, headers: { ...radiologyCorsHeaders, "Content-Type": "application/json" } });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";
    const result = normalizeResult(parseAiJsonObject(content), content, effectiveScan, config.specialist, pageImages.length);
    await instrumentJson(data, __usageId, __start, 0, content);

    return new Response(JSON.stringify(result), {
      headers: { ...radiologyCorsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error(`${serviceId} error:`, e);
    await instrumentError(__usageId, __start, { errorCode: "exception", errorMessage: e instanceof Error ? e.message : "unknown" });
    if (__userId) await refundAiCredits(__userId, serviceId, cost, e instanceof Error ? e.message : "Internal error");
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Noma'lum xato" }), {
      status: 500, headers: { ...radiologyCorsHeaders, "Content-Type": "application/json" },
    });
  }
}

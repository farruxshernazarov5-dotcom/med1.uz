/** Display-only intensity processing. Never identifies organs, lesions or HU. */
export interface DisplayStage {
  id: string; title: string; target: string; contrast: number; brightness: number; terms: readonly string[];
}

export const ABDOMEN_VIEWS = ["Belgilanmagan", "Aksial", "Koronal", "Sagittal", "KT kontrastsiz", "KT arterial faza", "KT portal-venoz faza", "KT kechikkan faza", "MRT T1", "MRT T2", "MRT DWI", "MRT ADC", "MRCP", "AP yotgan rentgen", "AP tik rentgen", "Yon rentgen", "Chap yon dekubitus rentgen"] as const;

export const ABDOMEN_STAGES: readonly DisplayStage[] = [
  { id: "original", title: "Asl tasvir va sifat", target: "Kesim, tekshiruv turi va kontrast fazasi", contrast: 1, brightness: 0, terms: [] },
  { id: "liver", title: "Jigar va o‘t yo‘llari", target: "Jigar, o‘t pufagi va o‘t yo‘llarining bahosi", contrast: 1.25, brightness: 10, terms: ["jigar", "liver", "hep", "biliar", "o‘t", "o't", "печен", "желч"] },
  { id: "pancreas", title: "Pankreas va taloq", target: "Oshqozon osti bezi, taloq va atrof to‘qimalar", contrast: 1.4, brightness: 4, terms: ["pank", "pancr", "taloq", "splen", "поджел", "селез"] },
  { id: "kidney", title: "Buyrak va siydik yo‘llari", target: "Buyraklar, siydik yo‘llari, tosh va kengayish", contrast: 1.5, brightness: -8, terms: ["buyrak", "kidney", "renal", "ureter", "siydik", "поч", "моч"] },
  { id: "bowel", title: "Ichak va havo", target: "Ichak devori, appendiks, tutilish va havo", contrast: 1.65, brightness: -12, terms: ["ichak", "bowel", "intestin", "append", "divert", "киш"] },
  { id: "cavity", title: "Qorin bo‘shlig‘i", target: "Peritoneum, suyuqlik, erkin havo va mezenteriya", contrast: 1.35, brightness: 15, terms: ["periton", "ascit", "astsit", "suyuqlik", "havo", "mezenter", "mesent", "брюш", "жидк"] },
  { id: "vessels", title: "Tomir, to‘qima va suyak", target: "Aorta, limfa tugunlari, yumshoq to‘qima va suyaklar", contrast: 1.8, brightness: -15, terms: ["aort", "tomir", "vasc", "limf", "lymph", "suyak", "bone", "сосуд", "кост"] },
  { id: "summary", title: "Xulosa va tavsiyalar", target: "Barcha kesimlar va proyeksiyalarni birgalikda baholash", contrast: 1, brightness: 0, terms: [] },
];

export const SPINE_VIEWS = ["Belgilanmagan", "AP (old-orqa) rentgen", "Yon (lateral) rentgen", "Flexion (bukilish) rentgen", "Extension (yozilish) rentgen", "Qiyshiq (oblique) rentgen", "Ochiq og‘iz (C1–C2) rentgen", "Swimmer’s (C7–Th1) rentgen", "MRT sagittal T1", "MRT sagittal T2", "MRT STIR", "MRT aksial T2", "KT sagittal", "KT aksial", "KT koronal"] as const;

export const SPINE_STAGES: readonly DisplayStage[] = [
  { id: "original", title: "Asl tasvir va sifat", target: "Proyeksiya, segmentlar soni va tasvir sifati", contrast: 1, brightness: 0, terms: [] },
  { id: "alignment", title: "O‘q va egrilik", target: "Lordoz, kifoz, skolioz va siljish (Meyerding)", contrast: 1.3, brightness: 6, terms: ["lordo", "kifo", "kypho", "skolio", "scolio", "listez", "listhes", "meyerding", "o‘q", "align", "сколи", "лордо", "кифо", "листез"] },
  { id: "vertebrae", title: "Umurtqa jismlari", target: "Balandlik, kompressiya sinishi, osteofit va suyak tuzilishi", contrast: 1.6, brightness: -10, terms: ["umurtqa", "vertebr", "jism", "body", "kompress", "compress", "sinish", "fractur", "osteofit", "osteophyt", "позвон", "перелом"] },
  { id: "discs", title: "Disklar", target: "Disk balandligi, degeneratsiya (Pfirrmann), protruziya va churra", contrast: 1.45, brightness: 8, terms: ["disk", "disc", "pfirrmann", "churra", "hernia", "protruz", "ekstruz", "extrus", "диск", "грыж", "протруз"] },
  { id: "canal", title: "Orqa miya kanali", target: "Kanal kengligi, stenoz va orqa miya signali", contrast: 1.5, brightness: 0, terms: ["kanal", "canal", "stenoz", "stenos", "orqa miya", "spinal cord", "cord", "myelo", "канал", "стеноз", "спинн"] },
  { id: "foramina", title: "Foramen va nerv ildizlari", target: "Foraminal toraylik va ildiz kompressiyasi", contrast: 1.55, brightness: -4, terms: ["foramen", "foramin", "ildiz", "root", "radikul", "radicul", "nerv", "nerve", "фора", "корешк"] },
  { id: "joints", title: "Fasetkalar va yumshoq to‘qima", target: "Faset bo‘g‘imlari, boylamlar, paravertebral to‘qima", contrast: 1.7, brightness: -12, terms: ["faset", "facet", "boylam", "ligament", "paravert", "yumshoq", "soft tissue", "sakroil", "sacroil", "фасет", "связ", "мягк"] },
  { id: "summary", title: "Xulosa va tavsiyalar", target: "Barcha proyeksiyalar va segmentlarni birgalikda baholash", contrast: 1, brightness: 0, terms: [] },
];

export const BONE_VIEWS = ["Belgilanmagan", "AP (old-orqa) rentgen", "Yon (lateral) rentgen", "Qiyshiq (oblique) rentgen", "Aksial / maxsus proyeksiya", "Stress / yuklama rentgen", "KT aksial", "KT koronal", "KT sagittal", "KT 3D rekonstruksiya"] as const;

export const BONE_STAGES: readonly DisplayStage[] = [
  { id: "original", title: "Asl tasvir va sifat", target: "Proyeksiya, qamrov va tasvir sifati", contrast: 1, brightness: 0, terms: [] },
  { id: "cortex", title: "Kortikal chegara", target: "Kortikal uzilish, sinish chizig‘i va siljish", contrast: 1.7, brightness: -10, terms: ["kortik", "cortic", "sinish", "fractur", "darz", "кортик", "перелом"] },
  { id: "medulla", title: "Suyak ichki tuzilishi", target: "Medulla, zichlik, osteoporoz va o‘choqlar", contrast: 1.45, brightness: 4, terms: ["medull", "zichlik", "density", "osteopor", "osteopen", "litik", "lytic", "sklero", "плотн", "остеопор"] },
  { id: "alignment", title: "O‘q va siljish", target: "Bo‘laklar holati, burchak va qisqarish (AO/OTA)", contrast: 1.3, brightness: 6, terms: ["siljish", "displac", "burchak", "angul", "ao/ota", "o‘q", "align", "смещ"] },
  { id: "joints", title: "Bo‘g‘imlar", target: "Bo‘g‘im yorig‘i, chiqish va artroz", contrast: 1.5, brightness: 0, terms: ["bo‘g‘im", "bo'g'im", "joint", "dislok", "disloc", "chiqish", "artro", "arthr", "сустав", "вывих"] },
  { id: "growth", title: "O‘sish zonasi va periost", target: "Epifiz plastinkasi, periostal reaksiya", contrast: 1.55, brightness: -4, terms: ["epifiz", "epiphy", "physis", "salter", "periost", "эпифиз", "надкост"] },
  { id: "soft", title: "Yumshoq to‘qima", target: "Shish, gaz, yot jism va kalsifikatsiya", contrast: 1.2, brightness: 12, terms: ["yumshoq", "soft", "shish", "swelling", "yot jism", "foreign", "kalsif", "calcif", "мягк", "отек"] },
  { id: "summary", title: "Xulosa va tavsiyalar", target: "Barcha proyeksiyalarni birgalikda baholash", contrast: 1, brightness: 0, terms: [] },
];

export type DisplayLayer = "enhanced" | "contours" | "intensity";

export function renderDisplayPixels(source: Uint8ClampedArray, width: number, height: number, stage: DisplayStage, layer: DisplayLayer, color: readonly number[]): Uint8ClampedArray {
  if (source.length !== width * height * 4) throw new Error("Tasvir o‘lchami mos emas");
  if (stage.id === "original") return new Uint8ClampedArray(source);
  const out = new Uint8ClampedArray(source);
  const gray = new Float32Array(width * height);
  for (let p = 0; p < gray.length; p++) gray[p] = source[p * 4] * .299 + source[p * 4 + 1] * .587 + source[p * 4 + 2] * .114;
  for (let p = 0; p < gray.length; p++) {
    const i = p * 4;
    const value = Math.max(0, Math.min(255, (gray[p] - 128) * stage.contrast + 128 + stage.brightness));
    const x = p % width, y = Math.floor(p / width);
    const edge = x > 0 && y > 0 && x < width - 1 && y < height - 1
      ? Math.min(1, Math.hypot(gray[p + 1] - gray[p - 1], gray[p + width] - gray[p - width]) / 100) : 0;
    // Colour encodes brightness or edge strength, not clinical probability.
    const mix = layer === "contours" ? edge * .9 : layer === "intensity" ? value / 255 * .75 : 0;
    for (let c = 0; c < 3; c++) out[i + c] = Math.round(value * (1 - mix) + (color[c] ?? value) * mix);
  }
  return out;
}
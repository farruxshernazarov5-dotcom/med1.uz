export const CHEST_CT_VIEWS = ["Belgilanmagan", "Aksial", "Koronal", "Sagittal", "PA rentgen", "AP rentgen", "Yon rentgen", "Lordotik rentgen", "Dekubitus rentgen"] as const;

export const CHEST_CT_STAGES = [
  { id: "original", title: "Asl tasvir va sifat", target: "Tasvir sifati, kesim va kontrast", contrast: 1, brightness: 0, terms: [] },
  { id: "lung", title: "O‘pka to‘qimasi", target: "Parenxima, infiltrat, fibroz va nodullar", contrast: 1.25, brightness: 8, terms: ["lung", "o'pka", "o‘pka", "paren", "nod", "fibro", "легк"] },
  { id: "pleura", title: "Plevra va bo‘shliqlar", target: "Plevra, suyuqlik, havo va kavernalar", contrast: 1.15, brightness: 0, terms: ["pleur", "plevr", "cavit", "kavern", "pnevmo", "плевр"] },
  { id: "airway", title: "Traxeya va bronxlar", target: "Havo yo‘llari va bronx devorlari", contrast: 1.2, brightness: 5, terms: ["bron", "trax", "trach", "airway", "брон"] },
  { id: "mediastinum", title: "Yumshoq to‘qima", target: "Mediastinum, limfa tugunlari va yurak", contrast: 0.85, brightness: 12, terms: ["mediast", "limf", "lymph", "yurak", "card", "серд"] },
  { id: "vessels", title: "Tomirlar va kontrast", target: "Aorta va o‘pka arteriyalari; kontrast cheklovlari", contrast: 1, brightness: 6, terms: ["aort", "arter", "tomir", "vasc", "embol", "сосуд"] },
  { id: "bone", title: "Suyak va ko‘krak devori", target: "Qovurg‘a, umurtqa va diafragma", contrast: 1.4, brightness: -12, terms: ["bone", "suyak", "qovur", "rib", "verte", "diafrag", "diaphr", "кост"] },
  { id: "summary", title: "Xulosa va tavsiyalar", target: "Barcha yuborilgan tasvirlarni birgalikda baholash", contrast: 1, brightness: 0, terms: [] },
] as const;

export type ChestCtStageId = typeof CHEST_CT_STAGES[number]["id"];

/** Exported images have no calibrated HU: these are display adjustments only. */
export function adjustChestCtPixel(value: number, contrast: number, brightness: number): number {
  return Math.max(0, Math.min(255, Math.round((value - 128) * contrast + 128 + brightness)));
}

export function chestCtImageContext(views: readonly string[]): string {
  return views.map((view, i) => `Tasvir ${i + 1}: ${view}`).join("; ");
}

export function chestCtStageMatches(text: string, id: ChestCtStageId): boolean {
  const stage = CHEST_CT_STAGES.find(item => item.id === id);
  return Boolean(stage?.terms.some(term => text.toLowerCase().includes(term)));
}
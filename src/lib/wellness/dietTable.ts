import type { MealType } from "./nutrition";

export type TableNo = 1 | 5 | 7 | 9 | 10;
export type DietTable = { no: TableNo; organ: string; condition: string; purpose: string; allowed: string[]; limited: string[]; menu: Record<MealType, string> };

/** Pevzner diet tables in short; the doctor sets the final diet. */
export const DIET_TABLES: Record<TableNo, DietTable> = {
  1: { no: 1, organ: "Oshqozon", condition: "Oshqozon", purpose: "Oshqozon va o‘n ikki barmoq ichakni avaylash uchun",
    allowed: ["Suyuq bo‘tqalar", "Bug‘da kotlet", "Qaynatilgan sabzavot", "Sut, tvorog", "Kechagi non"], limited: ["Achchiq va nordon", "Qovurilgan taom", "Gazli ichimlik", "Qahva", "Dudlangan mahsulot"],
    menu: { breakfast: "Suli bo‘tqasi, yumshoq tuxum", lunch: "Sabzavotli sho‘rva, bug‘da kotlet", snack: "Pishirilgan olma", dinner: "Qaynatilgan baliq, pyure" } },
  5: { no: 5, organ: "Jigar", condition: "Jigar", purpose: "Jigar va o‘t yo‘llari yukini kamaytirish uchun",
    allowed: ["Yog‘siz go‘sht va baliq", "Sabzavot va mevalar", "Bo‘tqalar", "Yog‘siz sut mahsulotlari", "O‘simlik yog‘i"], limited: ["Yog‘li va qovurilgan", "Dumba, charvi", "Achchiq ziravor", "Shokolad", "Spirtli ichimlik"],
    menu: { breakfast: "Grechka, yog‘siz tvorog", lunch: "Sabzavotli sho‘rva, qaynatilgan tovuq", snack: "Olma yoki kefir", dinner: "Bug‘da baliq, sabzavot" } },
  7: { no: 7, organ: "Buyrak", condition: "Buyrak", purpose: "Buyrak yukini kamaytirish va shishni nazorat qilish uchun",
    allowed: ["Tuzsiz non", "Sabzavot va mevalar", "Guruch, makaron", "Qaynatilgan go‘sht (me’yorida)", "Sut mahsulotlari"], limited: ["Tuz va tuzlamalar", "Kolbasa, konserva", "Sho‘r pishloq", "Go‘sht qaynatmasi", "Gazli mineral suv"],
    menu: { breakfast: "Tuzsiz guruch bo‘tqasi, olma", lunch: "Sabzavotli sho‘rva (tuzsiz), qaynatilgan tovuq", snack: "Qatiq", dinner: "Dimlangan sabzavot, tuxum" } },
  9: { no: 9, organ: "Qand", condition: "Qandli diabet", purpose: "Qandli diabet va qandni nazorat qilish uchun",
    allowed: ["Sabzavotlar", "Grechka", "Baliq", "Tovuq", "Ko‘katlar"], limited: ["Oq non", "Shakar", "Osh ko‘p guruchli", "Shirin ichimliklar"],
    menu: { breakfast: "Grechka, tuxum, ko‘k choy", lunch: "Mastava (kam guruch), salat", snack: "Yong‘oq 30 g", dinner: "Bug‘da baliq, sabzavot" } },
  10: { no: 10, organ: "Yurak", condition: "Gipertoniya", purpose: "Yurak va qon bosimini nazorat qilish uchun",
    allowed: ["Sabzavot va mevalar", "Baliq", "Yog‘siz go‘sht", "Suli, grechka", "Yong‘oq (tuzsiz)"], limited: ["Tuz", "Yog‘li go‘sht, dumba", "Kolbasa, tuzlama", "Achchiq choy va qahva", "Shirinliklar"],
    menu: { breakfast: "Suli bo‘tqasi, banan", lunch: "Sabzavotli sho‘rva, qaynatilgan mol go‘shti", snack: "Qatiq yoki olma", dinner: "Bug‘da baliq, salat" } },
};
export const TABLE_NUMBERS: TableNo[] = [1, 5, 7, 9, 10];
const DEFAULT_MENU: Record<MealType, string> = { breakfast: "Suli bo‘tqasi, tuxum", lunch: "Sho‘rva, salat", snack: "Olma yoki qatiq", dinner: "Bug‘da baliq, sabzavot" };
export const menuFor = (tableNo?: number | null) => DIET_TABLES[tableNo as TableNo]?.menu ?? DEFAULT_MENU;

export type LabValue = { name: string; value: number; unit: string; date: string };
export type DietReason = { label: string; date?: string };
export type DietSuggestion = { tableNo: TableNo; reasons: DietReason[]; also: TableNo[]; labDate: string | null };

type Analyte = { re: RegExp; not?: RegExp; label: string; table: TableNo; high: number; highMg?: number };
const ANALYTES: Analyte[] = [
  { re: /hba1c|glik/, label: "HbA1c", table: 9, high: 6 },
  { re: /gl[yu]u?ko|glucose|глюкоз/, not: /siydik|urin|моч/, label: "Glyukoza", table: 9, high: 6.1, highMg: 110 },
  { re: /(^|[^a-zа-я])(alt|alat|алт)([^a-zа-я]|$)/, label: "ALT", table: 5, high: 41 },
  { re: /(^|[^a-zа-я])(ast|asat|аст)([^a-zа-я]|$)/, label: "AST", table: 5, high: 40 },
  { re: /bilirubin|билирубин/, not: /siydik|urin|моч/, label: "Bilirubin", table: 5, high: 21, highMg: 1.2 },
  { re: /kreatinin|creatinin|креатинин/, not: /siydik|urin|моч/, label: "Kreatinin", table: 7, high: 115, highMg: 1.3 },
  { re: /mochevina|urea|мочевин/, not: /siydik|urin/, label: "Mochevina", table: 7, high: 8.3 },
  { re: /xolesterin|cholesterol|холестерин/, not: /lpvp|hdl|лпвп/, label: "Xolesterin", table: 10, high: 5.2, highMg: 200 },
];
const DIAGNOSES: [RegExp, TableNo][] = [
  [/diabet|диабет/, 9], [/gastrit|yara kasal|oshqozon|гастрит|язв/, 1], [/gepatit|jigar|xoletsistit|гепатит|холецист/, 5],
  [/buyrak|nefrit|нефрит|почеч/, 7], [/gipertoni|qon bosimi|ishemi|stenokard|yurak yetishmov|гипертон|ишеми/, 10],
];
const dec = (v: number) => String(Math.round(v * 10) / 10).replace(".", ",");

/** Suggests a diet table from the latest out-of-range analyses, blood pressure and recorded diagnoses; null when nothing points to one. */
export function suggestDietTable(input: { labs: LabValue[]; diagnoses: string[]; systolic?: number | null; diastolic?: number | null }): DietSuggestion | null {
  const byTable = new Map<TableNo, DietReason[]>();
  const add = (table: TableNo, reason: DietReason) => byTable.set(table, [...(byTable.get(table) ?? []), reason]);
  const latest = [...input.labs].sort((a, b) => b.date.localeCompare(a.date));
  let labDate: string | null = null;
  for (const a of ANALYTES) {
    const lab = latest.find((l) => a.re.test(l.name.toLowerCase()) && !a.not?.test(l.name.toLowerCase()));
    if (!lab) continue;
    const limit = a.highMg && /mg|мг/i.test(lab.unit) ? a.highMg : a.high;
    if (lab.value <= limit) continue;
    add(a.table, { label: `${a.label} ${dec(lab.value)}${lab.unit ? ` ${lab.unit}` : ""} ↑`, date: lab.date });
    if (!labDate || lab.date > labDate) labDate = lab.date;
  }
  if ((input.systolic ?? 0) >= 140 || (input.diastolic ?? 0) >= 90) add(10, { label: `Qon bosimi ${Math.round(input.systolic ?? 0)}/${Math.round(input.diastolic ?? 0)} ↑` });
  for (const text of input.diagnoses) for (const [re, table] of DIAGNOSES) if (re.test(text.toLowerCase()) && !(byTable.get(table) ?? []).some((r) => r.label === `Tashxis: ${text.trim().slice(0, 40)}`)) add(table, { label: `Tashxis: ${text.trim().slice(0, 40)}` });
  if (!byTable.size) return null;
  const rank: TableNo[] = [9, 7, 10, 5, 1];
  const order = [...byTable.keys()].sort((a, b) => byTable.get(b)!.length - byTable.get(a)!.length || rank.indexOf(a) - rank.indexOf(b));
  return { tableNo: order[0], reasons: byTable.get(order[0])!.slice(0, 6), also: order.slice(1), labDate };
}

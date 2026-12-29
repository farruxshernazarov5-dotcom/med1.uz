/** Approximate nutrition of common Uzbek dishes per usual portion; values are estimates, not laboratory data. */
export type Nutrients = { kcal: number; protein: number; fat: number; carbs: number; sugar: number; salt: number };
export type PortionKind = "kosa" | "likop" | "dona" | "stakan" | "bolak" | "hovuch" | "qoshiq" | "gramm";
export type Food = Nutrients & { id: string; name: string; aliases: string[]; kind: PortionKind; grams: number };

const UNIT: Record<PortionKind, string> = { kosa: "kosa", likop: "likop", dona: "dona", stakan: "stakan", bolak: "bo‘lak", hovuch: "hovuch", qoshiq: "qoshiq", gramm: "g" };
export const PORTION_FACTORS: Record<PortionKind, number[]> = {
  kosa: [0.5, 1, 1.5], likop: [0.5, 1, 1.5], dona: [1, 2, 3], stakan: [0.5, 1, 2], bolak: [1, 2, 3], hovuch: [1, 2, 3], qoshiq: [1, 2, 3], gramm: [0.5, 1, 2],
};
const num = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");
/** "Yarim kosa", "1 kosa", "1,5 kosa"; gram portions show the weight itself. */
export function portionLabel(kind: PortionKind, factor: number, grams = 100): string {
  if (kind === "gramm") return `${Math.round(grams * factor)} g`;
  return factor === 0.5 ? `Yarim ${UNIT[kind]}` : `${num(factor)} ${UNIT[kind]}`;
}

type Row = [string, string, string, PortionKind, number, number, number, number, number, number, number];
// id, name, aliases, portion, grams, kcal, protein, fat, carbs, sugar, salt
const ROWS: Row[] = [
  ["osh", "Osh", "osh|palov|plov", "likop", 300, 620, 20, 28, 72, 3, 1.8],
  ["lagmon", "Lag‘mon", "lagmon", "kosa", 400, 520, 24, 20, 60, 6, 2.2],
  ["somsa", "Somsa", "somsa", "dona", 120, 290, 10, 16, 26, 1, 0.9],
  ["manti", "Manti", "manti", "dona", 60, 130, 6, 6, 13, 0.5, 0.4],
  ["chuchvara", "Chuchvara", "chuchvara|pelmen", "kosa", 300, 380, 18, 14, 44, 2, 2],
  ["shorva", "Sho‘rva", "shorva|shurva", "kosa", 400, 300, 20, 14, 22, 4, 2],
  ["mastava", "Mastava", "mastava", "kosa", 400, 280, 14, 10, 32, 4, 1.9],
  ["moshxorda", "Moshxo‘rda", "moshxorda", "kosa", 400, 320, 14, 9, 46, 3, 1.8],
  ["sabzavot-shorva", "Sabzavotli sho‘rva", "sabzavotli shorva|sabzavot shorva", "kosa", 400, 150, 5, 5, 20, 5, 1.5],
  ["norin", "Norin", "norin", "likop", 250, 450, 28, 18, 44, 1, 2],
  ["dimlama", "Dimlama", "dimlama", "likop", 300, 330, 20, 16, 26, 7, 1.6],
  ["qozonkabob", "Qozonkabob", "qozonkabob|qozon kabob", "likop", 300, 560, 30, 34, 32, 2, 1.8],
  ["moshkichiri", "Moshkichiri", "moshkichiri", "likop", 300, 400, 14, 12, 58, 2, 1.6],
  ["honim", "Xonim", "xonim|honim", "likop", 250, 380, 9, 14, 54, 3, 1.4],
  ["shashlik", "Shashlik (mol go‘shti)", "shashlik|kabob", "dona", 100, 250, 20, 18, 1, 0, 0.9],
  ["tovuq-shashlik", "Tovuq shashlik", "tovuq shashlik|tovuq kabob", "dona", 100, 180, 24, 8, 1, 0, 0.8],
  ["non", "Non", "non|oq non", "bolak", 60, 160, 5, 1, 32, 1, 0.6],
  ["patir", "Patir", "patir", "bolak", 60, 190, 5, 5, 31, 2, 0.6],
  ["suli", "Suli bo‘tqasi", "suli botqa|suli|ovsyanka|botqa", "kosa", 250, 220, 7, 5, 36, 6, 0.4],
  ["grechka", "Grechka", "grechka|grechixa|marjumak", "likop", 200, 220, 8, 4, 40, 1, 0.4],
  ["guruch", "Qaynatilgan guruch", "guruch", "likop", 200, 260, 5, 1, 56, 0, 0.4],
  ["makaron", "Makaron", "makaron|spagetti", "likop", 200, 300, 10, 4, 56, 2, 0.5],
  ["pyure", "Kartoshka pyuresi", "pyure|kartoshka pyure", "likop", 200, 210, 4, 8, 30, 2, 0.8],
  ["qovurilgan-kartoshka", "Qovurilgan kartoshka", "qovurilgan kartoshka|kartoshka fri|fri", "likop", 200, 380, 5, 20, 46, 1, 1],
  ["tuxum", "Qaynatilgan tuxum", "tuxum", "dona", 55, 78, 6.3, 5.3, 0.6, 0.6, 0.2],
  ["quymoq", "Tuxum quymoq", "quymoq|omlet|qovurilgan tuxum", "likop", 120, 200, 13, 16, 1, 1, 0.7],
  ["bugda-baliq", "Bug‘da baliq", "bugda baliq|bugda pishgan baliq|baliq", "likop", 150, 170, 30, 5, 0, 0, 0.5],
  ["qovurilgan-baliq", "Qovurilgan baliq", "qovurilgan baliq", "likop", 150, 300, 26, 18, 8, 0, 0.9],
  ["tovuq", "Qaynatilgan tovuq", "tovuq goshti|tovuq", "likop", 150, 250, 38, 10, 0, 0, 0.4],
  ["mol-goshti", "Qaynatilgan mol go‘shti", "mol goshti|gosht", "likop", 150, 330, 38, 20, 0, 0, 0.4],
  ["salat", "Achchiq-chuchuk salat", "achchiq chuchuk|achchiq-chuchuk|salat|sabzavot salati", "likop", 150, 40, 1.5, 0.5, 8, 5, 0.5],
  ["olivye", "Olivye", "olivye", "likop", 150, 290, 8, 24, 10, 3, 1.2],
  ["loviya", "Qaynatilgan loviya", "loviya", "likop", 150, 190, 13, 1, 34, 0.5, 0.3],
  ["bodring", "Bodring", "bodring", "dona", 100, 15, 0.7, 0.1, 3, 1.7, 0],
  ["pomidor", "Pomidor", "pomidor", "dona", 120, 22, 1, 0.2, 5, 3.2, 0],
  ["olma", "Olma", "olma", "dona", 180, 95, 0.5, 0.3, 25, 19, 0],
  ["banan", "Banan", "banan", "dona", 120, 105, 1.3, 0.4, 27, 14, 0],
  ["uzum", "Uzum", "uzum", "hovuch", 100, 70, 0.7, 0.2, 18, 16, 0],
  ["tarvuz", "Tarvuz", "tarvuz", "bolak", 300, 90, 2, 0.5, 23, 18, 0],
  ["qovun", "Qovun", "qovun", "bolak", 250, 85, 2, 0.5, 20, 19, 0],
  ["yongoq", "Yong‘oq", "yongoq|bodom", "hovuch", 30, 195, 4.5, 19, 4, 0.8, 0],
  ["qatiq", "Qatiq", "qatiq|yogurt", "stakan", 200, 120, 6, 6, 9, 9, 0.2],
  ["kefir", "Kefir", "kefir", "stakan", 200, 100, 6, 5, 8, 8, 0.2],
  ["sut", "Sut", "sut", "stakan", 200, 120, 6, 6.4, 9.4, 9.4, 0.2],
  ["tvorog", "Tvorog", "tvorog|suzma", "likop", 150, 180, 25, 7, 4, 4, 0.2],
  ["pishloq", "Pishloq", "pishloq", "bolak", 30, 105, 7, 8.5, 0, 0, 0.5],
  ["kok-choy", "Ko‘k choy (shakarsiz)", "kok choy|choy", "stakan", 200, 2, 0, 0, 0, 0, 0],
  ["shirin-choy", "Shakarli choy", "shakarli choy|shirin choy", "stakan", 200, 40, 0, 0, 10, 10, 0],
  ["kofe", "Sutli kofe", "kofe|qahva", "stakan", 200, 60, 2, 2, 8, 7, 0.1],
  ["sharbat", "Meva sharbati", "sharbat|sok", "stakan", 200, 90, 0.5, 0, 22, 20, 0],
  ["gazli", "Gazli shirin ichimlik", "gazli ichimlik|kola|fanta|gazli", "stakan", 250, 105, 0, 0, 27, 27, 0],
  ["kompot", "Kompot", "kompot", "stakan", 200, 80, 0, 0, 20, 19, 0],
  ["shakar", "Shakar", "shakar", "qoshiq", 5, 20, 0, 0, 5, 5, 0],
  ["asal", "Asal", "asal", "qoshiq", 10, 32, 0, 0, 8.2, 8.2, 0],
  ["shokolad", "Shokolad", "shokolad", "bolak", 25, 135, 1.5, 8, 14, 13, 0],
  ["holva", "Holva", "holva|xolva", "bolak", 30, 150, 3.5, 9, 15, 10, 0],
  ["pechenye", "Pechenye", "pechenye", "dona", 12, 55, 0.7, 2.2, 8.5, 3, 0.1],
  ["tort", "Tort", "tort|pirojniy", "bolak", 100, 370, 4.5, 20, 44, 30, 0.4],
  ["muzqaymoq", "Muzqaymoq", "muzqaymoq|morojniy", "dona", 80, 170, 3, 9, 19, 17, 0.1],
  ["burger", "Burger", "burger|gamburger", "dona", 220, 500, 25, 26, 40, 7, 2.2],
  ["lavash", "Lavash", "lavash|shaurma", "dona", 300, 560, 26, 26, 54, 5, 2.6],
  ["hotdog", "Hot-dog", "hot dog|hot-dog|hotdog", "dona", 150, 320, 11, 18, 28, 5, 1.6],
  ["pitsa", "Pitsa", "pitsa|pizza", "bolak", 110, 285, 12, 10, 36, 4, 1.3],
  ["kolbasa", "Kolbasa", "kolbasa|sosiska", "bolak", 30, 90, 3.5, 8, 0.5, 0, 0.6],
];

export const normFood = (s: string) => s.toLowerCase().replace(/[ʻʼ’‘`']/g, "").replace(/[^\p{L}\p{N}.,-]+/gu, " ").trim();
export const FOODS: Food[] = ROWS.map(([id, name, aliases, kind, grams, kcal, protein, fat, carbs, sugar, salt]) => ({ id, name, aliases: aliases.split("|"), kind, grams, kcal, protein, fat, carbs, sugar, salt }));
export const foodById = (id: string) => FOODS.find((f) => f.id === id);

export function searchFoods(query: string, limit = 8): Food[] {
  const q = normFood(query);
  if (!q) return [];
  const hit = (f: Food) => [normFood(f.name), ...f.aliases];
  const starts = FOODS.filter((f) => hit(f).some((a) => a.startsWith(q)));
  const has = FOODS.filter((f) => !starts.includes(f) && hit(f).some((a) => a.includes(q)));
  return [...starts, ...has].slice(0, limit);
}

const NUMBERS: Record<string, number> = { bir: 1, bitta: 1, ikki: 2, ikkita: 2, uch: 3, uchta: 3, besh: 5, beshta: 5, olti: 6, oltita: 6 };
const UNITS = new Set(["kosa", "likop", "dona", "stakan", "bolak", "hovuch", "qoshiq", "ta", "porsiya", "six"]);

/** Finds catalogue dishes and their amounts in a spoken or typed sentence. */
export function parseFoodText(text: string): { food: Food; factor: number }[] {
  const words = normFood(text.replace(/to[ʻʼ’‘`']rt(ta)?/gi, "4")).split(" ").filter(Boolean);
  const taken = new Array(words.length).fill(false);
  const found: { at: number; food: Food }[] = [];
  const candidates = FOODS.flatMap((food) => food.aliases.map((alias) => ({ food, parts: alias.replace(/-/g, " ").split(" ") }))).sort((a, b) => b.parts.join(" ").length - a.parts.join(" ").length);
  for (const { food, parts } of candidates) {
    for (let i = 0; i + parts.length <= words.length; i++) {
      const last = parts.length - 1;
      const ok = parts.every((p, k) => !taken[i + k] && (k < last ? words[i + k].replace(/-/g, "") === p : words[i + k].startsWith(p)));
      if (!ok || found.some((f) => f.food.id === food.id)) continue;
      for (let k = 0; k < parts.length; k++) taken[i + k] = true;
      found.push({ at: i, food });
    }
  }
  return found.sort((a, b) => a.at - b.at).map(({ at, food }) => {
    let factor = 1;
    for (let i = at - 1; i >= Math.max(0, at - 3); i--) {
      const w = words[i];
      if (taken[i]) break;
      if (UNITS.has(w)) continue;
      if (w === "yarim" || w === "yarimta") { factor = words[i - 1] === "bir" ? 1.5 : 0.5; break; }
      const n = NUMBERS[w] ?? (/^\d+([.,]\d+)?$/.test(w) ? Number(w.replace(",", ".")) : NaN);
      if (!Number.isNaN(n)) factor = n;
      break;
    }
    return { food, factor: Math.min(10, Math.max(0.5, factor)) };
  });
}

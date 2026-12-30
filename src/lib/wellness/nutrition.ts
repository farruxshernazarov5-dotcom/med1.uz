import { DIET_TABLES, baseNo, tableCode } from "./dietTable";
import { FOODS, foodById, portionLabel, type Food, type Nutrients } from "./foodCatalog";

export type MealType = "breakfast" | "lunch" | "snack" | "dinner";
export const MEAL_ORDER: MealType[] = ["breakfast", "lunch", "snack", "dinner"];
export const MEAL_LABEL: Record<MealType, string> = { breakfast: "Nonushta", lunch: "Tushlik", snack: "Tamaddi", dinner: "Kechki ovqat" };
const MEAL_IN: Record<MealType, string> = { breakfast: "Nonushtada", lunch: "Tushlikda", snack: "Tamaddida", dinner: "Kechki ovqatda" };
const MEAL_TO: Record<MealType, string> = { breakfast: "nonushtaga", lunch: "tushlikka", snack: "tamaddiga", dinner: "kechki ovqatga" };

export type MealItem = Nutrients & { name: string; portion: string };
export type Meal = Nutrients & { id: string; at: string; meal: MealType; name: string; items: MealItem[] };
export type WaterEntry = { id: string; at: string; ml: number };
export type Workout = { id: string; at: string; activity: string; durationSec: number; kcal: number; avgBpm?: number; maxBpm?: number };
export type WellnessLog = { meals: Meal[]; water: WaterEntry[]; workouts: Workout[] };
export type Targets = { kcal: number; xe: number; salt: number; protein: number; sugar: number; fat: number };
export type NutrientKey = "xe" | "salt" | "sugar" | "fat";

export const ZERO: Nutrients = { kcal: 0, protein: 0, fat: 0, carbs: 0, sugar: 0, salt: 0 };
const n = (v: unknown) => (Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : 0);
/** 1 bread unit (XE, non birligi) = 12 g of carbohydrates. */
export const xeOf = (carbs: number) => Math.round((carbs / 12) * 10) / 10;
export const sum = (list: Nutrients[]): Nutrients => list.reduce((a, m) => ({ kcal: a.kcal + m.kcal, protein: a.protein + m.protein, fat: a.fat + m.fat, carbs: a.carbs + m.carbs, sugar: a.sugar + m.sugar, salt: a.salt + m.salt }), { ...ZERO });
export const scale = (x: Nutrients, f: number): Nutrients => ({ kcal: x.kcal * f, protein: x.protein * f, fat: x.fat * f, carbs: x.carbs * f, sugar: x.sugar * f, salt: x.salt * f });
export const foodItem = (food: Food, factor: number): MealItem => ({ name: food.name, portion: portionLabel(food.kind, factor, food.grams), ...scale(food, factor) });

/** "1 240", "3,1": Uzbek number format with a thin non-breaking group separator. */
export function fmt(value: number, digits = 0): string {
  const [int, frac] = (Math.round(value * 10 ** digits) / 10 ** digits).toFixed(digits).split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
  return frac && Number(frac) ? `${grouped},${frac}` : grouped;
}

/** Local calendar day, so a late dinner never lands on the next day. */
export const dayKey = (d: Date | string) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
export const mealByHour = (h: number): MealType => (h < 11 ? "breakfast" : h < 15 ? "lunch" : h < 18 ? "snack" : "dinner");

type Row = { id: string; record_type: string; recorded_at: string; value: unknown };
/** Reads diary rows; meals saved earlier by the food scanner have no meal type, sugar or salt. */
export function parseLog(rows: Row[]): WellnessLog {
  const log: WellnessLog = { meals: [], water: [], workouts: [] };
  for (const r of rows) {
    const v = (r.value ?? {}) as Record<string, unknown>;
    if (r.record_type === "nutrition_meal") {
      const meal = MEAL_ORDER.includes(v.meal as MealType) ? (v.meal as MealType) : mealByHour(new Date(r.recorded_at).getHours());
      const items = Array.isArray(v.items) ? (v.items as Record<string, unknown>[]).map((i) => ({ name: String(i.name ?? ""), portion: String(i.portion ?? ""), kcal: n(i.kcal), protein: n(i.protein), fat: n(i.fat), carbs: n(i.carbs), sugar: n(i.sugar), salt: n(i.salt) })) : [];
      log.meals.push({ id: r.id, at: r.recorded_at, meal, name: String(v.name ?? "Ovqat"), items, kcal: n(v.kcal), protein: n(v.protein), fat: n(v.fat), carbs: n(v.carbs), sugar: n(v.sugar), salt: n(v.salt) });
    } else if (r.record_type === "nutrition_water" && n(v.ml) > 0) log.water.push({ id: r.id, at: r.recorded_at, ml: n(v.ml) });
    else if (r.record_type === "workout_session") log.workouts.push({ id: r.id, at: r.recorded_at, activity: String(v.activity ?? "Mashq"), durationSec: n(v.durationSec), kcal: n(v.kcal), avgBpm: n(v.avgBpm) || undefined, maxBpm: n(v.maxBpm) || undefined });
  }
  return log;
}
export const onDay = <T extends { at: string }>(list: T[], day: string) => list.filter((x) => dayKey(x.at) === day);

const DEFAULT_TARGETS: Targets = { kcal: 2000, xe: 20, salt: 5, protein: 75, sugar: 40, fat: 65 };
/** Daily limits of the chosen diet table (number or variant code such as "5p"); general norms when none is chosen. A doctor may set other limits. */
export function targetsFor(table?: string | number | null): Targets {
  const norms = DIET_TABLES[tableCode(table) ?? ""]?.norms;
  return norms ? { kcal: norms.kcal, xe: Math.round(norms.carbs / 12), salt: norms.salt, protein: norms.protein, sugar: norms.sugar, fat: norms.fat } : DEFAULT_TARGETS;
}

const KEY_NAME: Record<NutrientKey, string> = { xe: "XE", salt: "Tuz", sugar: "Qand", fat: "Yog‘" };
const KEY_WORD: Record<NutrientKey, string> = { xe: "uglevod", salt: "tuz", sugar: "shirinlik", fat: "yog‘" };
/** The nutrients each base table restricts first. */
const PRIORITY: Record<number, NutrientKey[]> = { 0: ["fat"], 1: ["fat"], 2: ["fat"], 4: ["fat"], 5: ["fat"], 7: ["salt"], 8: ["fat", "sugar"], 9: ["xe", "sugar"], 10: ["salt", "fat"], 13: ["fat"] };
const priorityOf = (table?: string | number | null) => PRIORITY[baseNo(table) ?? -1] ?? [];
export const valueOf = (x: Nutrients, key: NutrientKey) => (key === "xe" ? xeOf(x.carbs) : x[key]);

export type Fit = { tone: "ok" | "warn" | "bad"; key: NutrientKey | null; label: string };
/** A main meal should stay within 40% of each daily limit, a snack within 20%. */
export function mealFit(x: Nutrients, t: Targets, meal: MealType, tableNo?: string | number | null): Fit {
  const share = meal === "snack" ? 0.2 : 0.4;
  const first = priorityOf(tableNo);
  const over = (["xe", "salt", "sugar", "fat"] as NutrientKey[]).map((key) => ({ key, raw: valueOf(x, key) / (t[key] * share) })).filter((r) => r.raw >= 1).sort((a, b) => b.raw - a.raw);
  // The nutrients the diet table restricts are named first when they are over the limit.
  const worst = over.find((r) => first.includes(r.key)) ?? over[0];
  if (!worst) return { tone: "ok", key: null, label: "mos" };
  return { tone: worst.raw > 1.5 ? "bad" : "warn", key: worst.key, label: `${KEY_NAME[worst.key]} yuqori` };
}

export type AddFit = { tone: Fit["tone"]; title: string; text: string; swapIndex: number | null; swapText: string | null };
/** Verdict for the dishes being added, with one concrete lighter replacement. */
export function addFit(items: MealItem[], t: Targets, meal: MealType, tableNo?: string | number | null): AddFit | null {
  if (!items.length) return null;
  const total = sum(items);
  const fit = mealFit(total, t, meal, tableNo);
  const key = fit.key ?? priorityOf(tableNo)[0] ?? "xe";
  const value = valueOf(total, key);
  const title = `${tableCode(tableNo) ? `Parhez stoli №${tableCode(tableNo)} uchun` : "Kunlik me’yor uchun"}: ${fit.tone === "ok" ? "mos" : fit.tone === "warn" ? "o‘rtacha mos" : "mos emas"}`;
  const text = `${KEY_NAME[key]} ${fmt(value, 1)}${key === "xe" ? "" : " g"} — kunlik me’yorning ${Math.round((value / t[key]) * 100)}%.`;
  const salad = foodById("salat")!;
  const heavy = items.reduce((best, item, i) => (valueOf(item, key) > valueOf(items[best], key) ? i : best), 0);
  if (fit.tone === "ok" || items[heavy].name === salad.name) return { tone: fit.tone, title, text, swapIndex: null, swapText: null };
  const after = valueOf(sum(items.map((item, i) => (i === heavy ? foodItem(salad, 1) : item))), key);
  return { tone: fit.tone, title, text, swapIndex: heavy, swapText: `${items[heavy].name} o‘rniga salat tanlasangiz ${KEY_NAME[key]} ${fmt(after, 1)} bo‘ladi.` };
}

export type Advice = { text: string; nextMeal: MealType | null };
/** Advice from today's diary only; it never guesses meals that were not logged. */
export function dayAdvice(meals: Meal[], t: Targets, hour: number, tableNo?: string | number | null): Advice {
  const logged = new Set(meals.map((m) => m.meal));
  // The next meal comes after both the clock and the latest meal already logged (an early lunch is not followed by breakfast).
  const from = Math.max(MEAL_ORDER.indexOf(mealByHour(hour)), ...meals.map((m) => MEAL_ORDER.indexOf(m.meal) + 1));
  const nextMeal = MEAL_ORDER.find((m, i) => !logged.has(m) && i >= from) ?? null;
  if (!meals.length) return { text: "Bugun hali ovqat kiritilmagan. Birinchi taomni qo‘shing — maslahat shu kundalik asosida beriladi.", nextMeal };
  const total = sum(meals);
  const flagged = meals.map((m) => ({ m, fit: mealFit(m, t, m.meal, tableNo) })).filter((x) => x.fit.key).sort((a, b) => (a.fit.tone === "bad" ? -1 : 1) - (b.fit.tone === "bad" ? -1 : 1))[0];
  if (total.kcal > t.kcal) return { text: "Kunlik kaloriya me’yoridan oshdi — bugun qolgan vaqtda yengil sabzavot va suv bilan cheklaning.", nextMeal };
  if (flagged) {
    const cure = flagged.fit.key === "xe" || flagged.fit.key === "sugar" ? "sabzavot va oqsil tanlang" : flagged.fit.key === "salt" ? "tuzsiz pishirilgan taom tanlang" : "bug‘da yoki qaynatib pishirilgan taom tanlang";
    return { text: `${MEAL_IN[flagged.m.meal]} ${KEY_WORD[flagged.fit.key!]} ko‘p edi — ${nextMeal ? MEAL_TO[nextMeal] : "keyingi ovqatga"} ${cure}`, nextMeal };
  }
  if (hour >= 15 && total.protein < t.protein * 0.5) return { text: `Oqsil kam — ${nextMeal ? MEAL_TO[nextMeal] : "keyingi ovqatga"} baliq, tovuq yoki tuxum qo‘shing`, nextMeal };
  return { text: "Bugungi ovqatlar me’yorda — shu tartibni davom ettiring.", nextMeal };
}

export type WaterGoal = { goal: number; bonus: number; note: string | null };
/** 2 l a day, raised in heat; kidney diets keep the doctor's fluid limit instead. */
export function waterGoal(tempC?: number | null, tableNo?: string | number | null): WaterGoal {
  if (baseNo(tableNo) === 7 && DIET_TABLES[tableCode(tableNo)!].norms.fluid == null) return { goal: 2000, bonus: 0, note: "Buyrak parhezida suyuqlik me’yorini shifokor belgilaydi" };
  const limit = DIET_TABLES[tableCode(tableNo) ?? ""]?.norms.fluid;
  if (limit != null && limit < 1.5) return { goal: Math.round(limit * 1000), bonus: 0, note: "Bu parhezda suyuqlik cheklangan — aniq me’yorni shifokor belgilaydi" };
  const bonus = tempC == null ? 0 : tempC >= 35 ? 500 : tempC >= 28 ? 250 : 0;
  return { goal: 2000 + bonus, bonus, note: bonus ? `Bugun ${tempC! > 0 ? "+" : ""}${Math.round(tempC!)}° — me’yor +${bonus} ml oshirildi` : null };
}

/** Consecutive days with a diary entry; a day still empty today does not break the streak. */
export function streakDays(days: Set<string>, today = new Date()): number {
  let count = 0;
  const d = new Date(today);
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  while (days.has(dayKey(d))) { count++; d.setDate(d.getDate() - 1); }
  return count;
}

const LIMITED: NutrientKey[] = ["xe", "salt", "sugar", "fat"];
export const dayWithinTargets = (x: Nutrients, t: Targets) => x.kcal <= t.kcal * 1.1 && LIMITED.every((k) => valueOf(x, k) <= t[k] * 1.1);

export type WeekSummary = { logged: number; kept: number; percent: number | null; waterAvgMl: number | null; text: string };
/** Adherence over days that have meals; days without entries are not counted as kept or broken. */
export function periodSummary(log: WellnessLog, t: Targets, days: string[], glucose: Record<string, number> = {}): WeekSummary {
  const perDay = days.map((day) => ({ day, meals: onDay(log.meals, day), water: onDay(log.water, day).reduce((a, w) => a + w.ml, 0) }));
  const logged = perDay.filter((d) => d.meals.length);
  const kept = logged.filter((d) => dayWithinTargets(sum(d.meals), t));
  const waterDays = perDay.filter((d) => d.water > 0);
  const waterAvgMl = waterDays.length ? Math.round(waterDays.reduce((a, d) => a + d.water, 0) / waterDays.length) : null;
  if (!logged.length) return { logged: 0, kept: 0, percent: null, waterAvgMl, text: "Bu davrda ovqat kiritilmagan. Kundalikni yuritsangiz, xulosa shu yerda chiqadi." };
  const percent = Math.round((kept.length / logged.length) * 100);
  const avg = (list: string[]) => { const v = list.map((d) => glucose[d]).filter((x) => x > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const keptSet = new Set(kept.map((d) => d.day));
  const good = avg(logged.filter((d) => keptSet.has(d.day)).map((d) => d.day));
  const rest = avg(logged.filter((d) => !keptSet.has(d.day)).map((d) => d.day));
  let text = "parhezga rioya.";
  if (good != null && rest != null) text += ` Me’yorda ovqatlangan kunlari qand o‘rtacha ${fmt(good, 1)}, boshqa kunlari ${fmt(rest, 1)} mmol/l bo‘ldi.`;
  else {
    const over = LIMITED.map((k) => ({ k, count: logged.filter((d) => valueOf(sum(d.meals), k) > t[k] * 1.1).length })).sort((a, b) => b.count - a.count)[0];
    text += over.count ? ` Eng ko‘p oshgan ko‘rsatkich — ${KEY_NAME[over.k]} (${over.count} kun).` : " Barcha ko‘rsatkichlar me’yor ichida.";
  }
  return { logged: logged.length, kept: kept.length, percent, waterAvgMl, text };
}

export const lastDays = (count: number, today = new Date()) => Array.from({ length: count }, (_, i) => { const d = new Date(today); d.setDate(d.getDate() - (count - 1 - i)); return dayKey(d); });
export { FOODS };

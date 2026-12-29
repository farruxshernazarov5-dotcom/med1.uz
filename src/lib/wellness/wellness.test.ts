import { describe, expect, it } from "vitest";
import { parseFoodText, searchFoods, foodById } from "./foodCatalog";
import { addFit, dayAdvice, foodItem, mealFit, parseLog, periodSummary, streakDays, sum, targetsFor, waterGoal, xeOf, type Meal } from "./nutrition";
import { suggestDietTable } from "./dietTable";
import { findBetaBlocker, pulseState, sportPlan } from "./sportPlan";

const meal = (id: string, type: Meal["meal"], foodId: string, at = "2026-12-29T08:00:00"): Meal => ({ id, at, meal: type, name: foodById(foodId)!.name, items: [], ...foodItem(foodById(foodId)!, 1) });

describe("food diary", () => {
  it("recognises dishes and amounts in a spoken sentence", () => {
    const found = parseFoodText("Bir kosa lag'mon va bitta somsa yedim");
    expect(found.map((f) => [f.food.id, f.factor])).toEqual([["lagmon", 1], ["somsa", 1]]);
    expect(Math.round(sum(found.map((f) => foodItem(f.food, f.factor))).kcal)).toBe(810);
    expect(parseFoodText("to'rt dona somsa, yarim likop osh").map((f) => [f.food.id, f.factor])).toEqual([["somsa", 4], ["osh", 0.5]]);
  });
  it("searches the catalogue by Uzbek name", () => expect(searchFoods("lag‘")[0].id).toBe("lagmon"));
  it("counts one bread unit as 12 g of carbohydrates", () => expect(xeOf(72)).toBe(6));
  it("flags a rice-heavy lunch on diet table 9 and suggests a lighter swap", () => {
    const t = targetsFor(9);
    expect(mealFit(foodById("osh")!, t, "lunch", 9)).toMatchObject({ tone: "warn", key: "xe", label: "XE yuqori" });
    expect(mealFit(foodById("suli")!, t, "breakfast", 9).tone).toBe("ok");
    const fit = addFit([foodItem(foodById("lagmon")!, 1), foodItem(foodById("somsa")!, 1)], t, "lunch", 9)!;
    expect(fit.title).toBe("Parhez stoli №9 uchun: o‘rtacha mos");
    expect(fit.swapIndex).toBe(0);
  });
  it("gives advice only from logged meals", () => {
    const t = targetsFor(9);
    expect(dayAdvice([], t, 9, 9).text).toMatch(/hali ovqat kiritilmagan/);
    const advice = dayAdvice([meal("1", "lunch", "osh")], t, 16, 9);
    expect(advice.text).toBe("Tushlikda uglevod ko‘p edi — tamaddiga sabzavot va oqsil tanlang");
    expect(dayAdvice([meal("1", "lunch", "osh")], t, 10, 9).nextMeal).toBe("snack");
  });
  it("raises the water goal in heat but not on the kidney diet", () => {
    expect(waterGoal(22).goal).toBe(2000);
    expect(waterGoal(29)).toMatchObject({ goal: 2250, bonus: 250 });
    expect(waterGoal(36, 7)).toMatchObject({ goal: 2000, bonus: 0 });
  });
  it("keeps the streak while today is still empty and reads older scanner meals", () => {
    expect(streakDays(new Set(["2026-12-28", "2026-12-27"]), new Date("2026-12-29T10:00:00"))).toBe(2);
    expect(streakDays(new Set(["2026-12-26"]), new Date("2026-12-29T10:00:00"))).toBe(0);
    const log = parseLog([{ id: "a", record_type: "nutrition_meal", recorded_at: "2026-12-29T13:20:00", value: { name: "Osh", kcal: 620, protein: 20, fat: 28, carbs: 72 } }]);
    expect(log.meals[0]).toMatchObject({ meal: "lunch", sugar: 0, salt: 0, kcal: 620 });
  });
  it("counts adherence only over days with meals", () => {
    const log = { meals: [meal("1", "breakfast", "suli", "2026-12-28T08:00:00"), meal("2", "lunch", "osh", "2026-12-29T13:00:00"), meal("3", "dinner", "osh", "2026-12-29T19:00:00"), meal("4", "snack", "tort", "2026-12-29T16:00:00")], water: [], workouts: [] };
    const s = periodSummary(log, targetsFor(9), ["2026-12-27", "2026-12-28", "2026-12-29"]);
    expect(s).toMatchObject({ logged: 2, kept: 1, percent: 50 });
  });
});

describe("diet table suggestion", () => {
  it("suggests table 9 from high glucose and HbA1c and lists blood pressure separately", () => {
    const s = suggestDietTable({ labs: [{ name: "glyukoza", value: 7.8, unit: "mmol/l", date: "2026-12-20" }, { name: "hba1c", value: 6.9, unit: "%", date: "2026-12-20" }], diagnoses: [], systolic: 150, diastolic: 95 })!;
    expect(s.tableNo).toBe(9);
    expect(s.reasons.map((r) => r.label)).toEqual(["HbA1c 6,9 % ↑", "Glyukoza 7,8 mmol/l ↑"]);
    expect(s.also).toEqual([10]);
  });
  it("suggests nothing from normal or unrelated analyses", () => {
    expect(suggestDietTable({ labs: [{ name: "glyukoza", value: 5.1, unit: "mmol/l", date: "2026-12-20" }, { name: "gemoglobin (hgb)", value: 180, unit: "g/l", date: "2026-12-20" }], diagnoses: [] })).toBeNull();
  });
  it("uses a recorded diagnosis", () => expect(suggestDietTable({ labs: [], diagnoses: ["Surunkali gastrit"] })!.tableNo).toBe(1));
});

describe("sport plan", () => {
  it("keeps the workout indoors in harmful air and lowers the pulse zone on a beta-blocker", () => {
    const p = sportPlan({ aqi: 164, tempC: -2, age: 52, meds: ["💊 Bisoprolol 5 mg"], conditions: [10] });
    expect(p).toMatchObject({ indoor: true, minutes: 25, maxPulse: 168, headline: "AQI 164 — bugun uyda", zone: { low: 85, high: 110 } });
    expect(p.exercises.find((e) => e.id === "run")).toMatchObject({ tone: "bad", badge: "Bugun tavsiya etilmaydi · AQI" });
    expect(p.exercises.find((e) => e.id === "strength")!.badge).toBe("Shifokor bilan");
  });
  it("allows an outdoor walk for a healthy adult in clean air", () => {
    const p = sportPlan({ aqi: 40, tempC: 18, age: 30, meds: [], conditions: [] });
    expect(p).toMatchObject({ indoor: false, minutes: 30, zone: { low: 105, high: 135 } });
    expect(p.exercises.every((e) => e.tone === "ok")).toBe(true);
  });
  it("gives no pulse zone without a known age", () => expect(sportPlan({ meds: [], conditions: [] }).zone).toBeNull());
  it("warns before and above the safe pulse limit", () => {
    const zone = { low: 95, high: 120 };
    expect(pulseState(112, zone).tone).toBe("ok");
    expect(pulseState(117, zone)).toMatchObject({ tone: "near", text: "Puls 120 ga yaqinlashdi — tezlikni pasaytiring" });
    expect(pulseState(131, zone).tone).toBe("high");
    expect(pulseState(null, zone).tone).toBe("idle");
    expect(findBetaBlocker(["Paratsetamol"])).toBeNull();
  });
});

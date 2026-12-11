import { describe, expect, it } from "vitest";
import { HEALTH_TESTS, scoreTest, needsSafetyNotice } from "./healthTests";
import { wellnessScore } from "./healthScore";
import { kpLevel, aqiLevel } from "./healthWeather";
import { nearestRegion } from "./homeLocation";
const t = (id: string) => HEALTH_TESTS.find((x) => x.id === id)!;

describe("health tests", () => {
  it("PHQ-9 score 10 is moderate", () => expect(scoreTest(t("phq9"), [2, 2, 2, 2, 2, 0, 0, 0, 0]).band.label).toBe("O‘rtacha"));
  it("GAD-7 max is severe", () => expect(scoreTest(t("gad7"), Array(7).fill(3))).toMatchObject({ score: 21, band: { label: "Og‘ir" } }));
  it("FINDRISC 17 is high", () => expect(scoreTest(t("findrisc"), [2, 2, 1, 1, 1, 1, 0, 1])).toMatchObject({ score: 17, band: { label: "Yuqori" } }));
  it("PHQ-9 item 9 triggers safety notice", () => expect(needsSafetyNotice(t("phq9"), [0, 0, 0, 0, 0, 0, 0, 0, 1])).toBe(true));
});
describe("home helpers", () => {
  it("no data gives no score", () => expect(wellnessScore({})).toBeNull());
  it("ideal day scores 100", () => expect(wellnessScore({ sleepHours: 8, pulse: 70, steps: 9000 })).toBe(100));
  it("Kp 5 is a storm", () => expect(kpLevel(5).label).toBe("magnit bo‘roni"));
  it("AQI 120 is harmful", () => expect(aqiLevel(120).tone).toBe("bad"));
  it("Samarkand GPS maps to Samarqand", () => expect(nearestRegion(39.65, 66.97)).toBe("Samarqand viloyati"));
});

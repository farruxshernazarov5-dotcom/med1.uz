import { describe, expect, it } from "vitest";
import { sleepWeekSummary, type SleepNight } from "./sleepScore";

const today = new Date(2026, 11, 24, 9, 0);
const night = (daysAgo: number, asleepMin: number, score: number, bed?: [number, number]): SleepNight => {
  const d = new Date(today); d.setDate(d.getDate() - daysAgo);
  const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const start = bed ? new Date(d.getFullYear(), d.getMonth(), d.getDate() - (bed[0] >= 12 ? 1 : 0), bed[0], bed[1]).toISOString() : undefined;
  return { date, asleepMin, score, start, parts: [] };
};

describe("sleep week summary", () => {
  it("returns nothing without a recorded night this week", () => {
    expect(sleepWeekSummary([], today)).toBeNull();
    expect(sleepWeekSummary([night(9, 480, 90)], today)).toBeNull();
  });
  it("averages only recorded nights and sums the shortfall to 7 hours", () => {
    const s = sleepWeekSummary([night(0, 360, 60), night(1, 480, 90), night(3, 390, 72)], today)!;
    expect(s.nights).toBe(3);
    expect(s.avgScore).toBe(74);
    expect(s.avgMin).toBe(410);
    expect(s.debtMin).toBe(90);
    expect(s.best.score).toBe(90);
    expect(s.worst.score).toBe(60);
    expect(s.trend).toBeNull();
  });
  it("compares with the seven days before", () => {
    expect(sleepWeekSummary([night(0, 480, 80), night(8, 400, 70)], today)!.trend).toBe(10);
  });
  it("measures bedtime regularity across midnight and needs three bedtimes", () => {
    expect(sleepWeekSummary([night(0, 480, 80, [23, 30]), night(1, 480, 80, [0, 30])], today)!.bedtimeSpreadMin).toBeNull();
    expect(sleepWeekSummary([night(0, 480, 80, [23, 30]), night(1, 480, 80, [0, 30]), night(2, 480, 80, [0, 0])], today)!.bedtimeSpreadMin).toBe(20);
  });
});

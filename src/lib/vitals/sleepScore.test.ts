import { describe, expect, it } from "vitest";
import { needsSleepAttention, nightsFromRecords, sleepBand, sleepScore } from "./sleepScore";

describe("sleep index", () => {
  it("gives full marks for 7–9 hours when only the duration is known", () => {
    expect(sleepScore({ asleepMin: 7 * 60 })?.score).toBe(100);
    expect(sleepScore({ asleepMin: 9 * 60 })?.score).toBe(100);
  });

  it("lowers the index for short sleep", () => {
    expect(sleepScore({ asleepMin: 5 * 60 })?.score).toBe(50);
    expect(sleepScore({ asleepMin: 3 * 60 })?.score).toBe(0);
  });

  it("weights duration 40, efficiency 25, stages 20 and night recovery 15", () => {
    const r = sleepScore({ asleepMin: 450, inBedMin: 500, deepMin: 90, remMin: 100, nightPulse: 54, dayPulse: 62 });
    expect(r?.parts.map((p) => [p.key, p.max, p.points])).toEqual([["duration", 40, 40], ["efficiency", 25, 25], ["stages", 20, 20], ["recovery", 15, 15]]);
    expect(r?.score).toBe(100);
  });

  it("treats 85% efficiency as ideal and penalises long wakefulness", () => {
    expect(sleepScore({ asleepMin: 425, inBedMin: 500 })?.parts[1].points).toBe(25);
    expect(sleepScore({ asleepMin: 420, inBedMin: 600 })?.parts[1].points).toBeLessThan(25);
  });

  it("scores only measured parts and returns nothing without sleep", () => {
    expect(sleepScore({ asleepMin: 480 })?.parts).toHaveLength(1);
    expect(sleepScore({ asleepMin: 0 })).toBeNull();
  });

  it("names the bands: 85 a’lo, 70 yaxshi, 50 o‘rtacha, below past", () => {
    expect([85, 84, 70, 69, 50, 49].map((s) => sleepBand(s).label)).toEqual(["A’lo", "Yaxshi", "Yaxshi", "O‘rtacha", "O‘rtacha", "Past"]);
  });

  it("keeps the longest session per night and flags two poor nights in a row", () => {
    const nights = nightsFromRecords([
      { recorded_at: "2026-12-14T19:00:00Z", value: { hours: 4.5, end: "2026-12-15T02:00:00Z" } },
      { recorded_at: "2026-12-15T09:00:00Z", value: { hours: 0.5, end: "2026-12-15T09:30:00Z" } },
      { recorded_at: "2026-12-13T19:00:00Z", value: { hours: 4, end: "2026-12-14T02:00:00Z" } },
      { recorded_at: "2026-12-12T19:00:00Z", value: { hours: 8, end: "2026-12-13T03:00:00Z" } },
    ]);
    expect(nights.map((n) => n.asleepMin)).toEqual([270, 240, 480]);
    expect(needsSleepAttention(nights)).toBe(true);
    expect(needsSleepAttention(nights.slice(1))).toBe(false);
  });
});

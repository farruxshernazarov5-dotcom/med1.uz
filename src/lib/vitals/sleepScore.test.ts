import { describe, expect, it } from "vitest";
import { needsSleepAttention, nightsFromRecords, sessionsFromSamples, sleepBand, sleepScore } from "./sleepScore";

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

  it("gives no recovery points when the night pulse did not drop", () => {
    const r = sleepScore({ asleepMin: 480, nightPulse: 70, dayPulse: 68 });
    expect(r?.parts.find((p) => p.key === "recovery")?.points).toBe(0);
    expect(r?.score).toBe(73);
  });
});

describe("Health Connect sleep samples", () => {
  const stage = (stage: string, durationMinutes: number) => ({ stage, durationMinutes });

  it("reads a staged watch session: awake time is not sleep", () => {
    const [s] = sessionsFromSamples([{ startDate: "2026-12-15T18:00:00Z", endDate: "2026-12-16T02:00:00Z", sourceName: "watch",
      stages: [stage("light", 240), stage("deep", 80), stage("rem", 100), stage("awake", 60)] }]);
    expect(s).toMatchObject({ asleepMin: 420, inBedMin: 480, stages: { deepMin: 80, remMin: 100, lightMin: 240, awakeMin: 60 } });
  });

  it("subtracts awake time when the band wrote only awake segments", () => {
    const [s] = sessionsFromSamples([{ startDate: "2026-12-15T18:00:00Z", endDate: "2026-12-16T02:00:00Z", stages: [stage("awake", 45)] }]);
    expect(s).toMatchObject({ asleepMin: 435, inBedMin: 480 });
    expect(s.stages).toBeUndefined();
  });

  it("does not invent efficiency or stages for a plain session", () => {
    const [s] = sessionsFromSamples([{ startDate: "2026-12-15T18:00:00Z", endDate: "2026-12-16T01:00:00Z" }]);
    expect(s.asleepMin).toBe(420);
    expect(s.inBedMin).toBeUndefined();
    expect(s.stages).toBeUndefined();
  });

  it("joins a night split by a short awakening and keeps a daytime nap apart", () => {
    const sessions = sessionsFromSamples([
      { startDate: "2026-12-15T18:00:00Z", endDate: "2026-12-15T21:30:00Z", sourceName: "watch" },
      { startDate: "2026-12-15T22:00:00Z", endDate: "2026-12-16T02:00:00Z", sourceName: "watch" },
      { startDate: "2026-12-16T09:00:00Z", endDate: "2026-12-16T09:40:00Z", sourceName: "watch" },
    ]);
    expect(sessions.map((s) => [s.asleepMin, s.inBedMin])).toEqual([[450, 480], [40, undefined]]);
  });

  it("keeps one record when two apps wrote the same night, preferring stages", () => {
    const sessions = sessionsFromSamples([
      { startDate: "2026-12-15T18:00:00Z", endDate: "2026-12-16T02:30:00Z", sourceName: "phone" },
      { startDate: "2026-12-15T18:20:00Z", endDate: "2026-12-16T02:00:00Z", sourceName: "watch", stages: [stage("light", 300), stage("deep", 70), stage("rem", 70)] },
    ]);
    expect(sessions).toHaveLength(1);
    expect(sessions[0]).toMatchObject({ device: "watch", asleepMin: 440 });
  });

  it("joins Apple Health stage segments into one night", () => {
    const seg = (a: string, b: string, st: string, min: number) => ({ startDate: a, endDate: b, sourceName: "Apple Watch", stages: [stage(st, min)] });
    const [s] = sessionsFromSamples([
      seg("2026-12-15T18:00:00Z", "2026-12-15T21:00:00Z", "light", 180),
      seg("2026-12-15T21:00:00Z", "2026-12-15T22:00:00Z", "deep", 60),
      seg("2026-12-15T22:00:00Z", "2026-12-15T22:20:00Z", "awake", 20),
      seg("2026-12-15T22:20:00Z", "2026-12-16T00:00:00Z", "rem", 100),
    ]);
    expect(s).toMatchObject({ asleepMin: 340, inBedMin: 360, stages: { deepMin: 60, remMin: 100, lightMin: 180, awakeMin: 20 } });
  });

  it("scores a night imported in two parts as one night", () => {
    const row = (start: string, end: string, asleepMin: number) => ({ recorded_at: start, value: { asleepMin, start, end, source: "health_connect" } });
    const nights = nightsFromRecords([
      row("2026-12-15T22:00:00Z", "2026-12-16T02:00:00Z", 240),
      row("2026-12-15T18:00:00Z", "2026-12-15T21:30:00Z", 210),
    ]);
    expect(nights).toHaveLength(1);
    expect(nights[0]).toMatchObject({ asleepMin: 450, inBedMin: 480 });
    expect(nights[0].parts.find((p) => p.key === "duration")?.points).toBe(40);
  });
});

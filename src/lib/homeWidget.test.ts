import { describe, expect, it } from "vitest";
import { buildWidgetPayload, doseKey } from "./homeWidget";

const now = new Date(2026, 11, 17, 21, 30).getTime();
const reminders = [
  { id: 100200, kind: "med" as const, time: "22:00", title: "💊 Dori vaqti: Metformin", body: "500 mg — ichishni unutmang" },
  { id: 100201, kind: "med" as const, time: "08:00", title: "💊 Dori vaqti: Aspirin", body: "" },
  { id: 500001, kind: "appt" as const, title: "🩺 Shifokor qabuli", body: "Ertaga: Dr. Karimova" },
  { id: 1000500, kind: "med" as const, title: "💊 Dori vaqti: Metformin", body: "10 daqiqadan keyin" },
];

describe("home screen widget data", () => {
  it("sends only times: no medicine or doctor names leave the app", () => {
    const payload = buildWidgetPayload({ signedIn: true, score: 94, reminders, visits: [new Date(2026, 11, 18, 15, 30)], now });
    const sent = JSON.stringify(payload);
    for (const secret of ["Metformin", "Aspirin", "Karimova", "500 mg", "Dori", "Shifokor"]) expect(sent).not.toContain(secret);
    expect(payload.meds).toEqual([{ k: "100201@08:00", t: "08:00" }, { k: "100200@22:00", t: "22:00" }]);
    expect(payload.appts).toEqual([new Date(2026, 11, 18, 15, 30).getTime()]);
    expect(payload.score).toBe(94);
  });

  it("keeps today's and later visits and drops earlier days", () => {
    const visits = [new Date(2026, 11, 16, 10, 0), new Date(2026, 11, 17, 15, 30), new Date(2026, 11, 20, 9, 0)];
    expect(buildWidgetPayload({ signedIn: true, score: null, reminders: [], visits, now }).appts)
      .toEqual([visits[1].getTime(), visits[2].getTime()]);
  });

  it("empties everything for a signed-out phone", () => {
    expect(buildWidgetPayload({ signedIn: false, score: 80, reminders, visits: [new Date(now)], now }))
      .toEqual({ v: 1, signedIn: false, score: null, meds: [], appts: [], updatedAt: now });
  });

  it("uses the same dose key as the reminders list", () => {
    expect(doseKey({ id: 100200, time: "22:00" })).toBe("100200@22:00");
  });
});

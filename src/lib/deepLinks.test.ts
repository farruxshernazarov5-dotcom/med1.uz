import { describe, expect, it } from "vitest";
import { deepLinkPath } from "./deepLinks";

describe("incoming links", () => {
  it("opens the matching section for each part of the home screen widget", () => {
    expect(deepLinkPath("med1://widget/meds")).toBe("/mobile-appointments?panel=reminders");
    expect(deepLinkPath("med1://widget/visits")).toBe("/mobile-appointments?panel=upcoming");
    expect(deepLinkPath("med1://widget/home")).toBe("/");
    expect(deepLinkPath("med1://widget/login")).toBe("/auth");
  });

  it("falls back to Home for an unknown widget target instead of following it", () => {
    expect(deepLinkPath("med1://widget/https://evil.example")).toBe("/");
  });

  it("keeps accepting Med1 pages and rejects other sites", () => {
    expect(deepLinkPath("https://med1.uz/doctors?city=1")).toBe("/doctors?city=1");
    expect(deepLinkPath("med1://sleep")).toBe("/sleep");
    expect(deepLinkPath("https://evil.example/doctors")).toBeNull();
    expect(deepLinkPath("not a link")).toBeNull();
  });
});

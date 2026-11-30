import { describe, expect, it } from "vitest";
import { paymentGuides } from "./paymentGuides";

describe("payment guide registry", () => {
  it("contains all eight confirmed official partners with unique article routes", () => {
    expect(paymentGuides).toHaveLength(8);
    expect(new Set(paymentGuides.map((guide) => guide.slug)).size).toBe(8);
    expect(paymentGuides.every((guide) => guide.partnership === "official")).toBe(true);
  });

  it("assigns a distinct cover image to every partner guide and uses MED ALL app branding", () => {
    expect(new Set(paymentGuides.map((guide) => guide.image)).size).toBe(8);
    const text = paymentGuides.map((g) => `${g.summary} ${g.note} ${g.actionLabel ?? ""} ${g.steps.map((s) => `${s.title} ${s.text}`).join(" ")}`).join(" ");
    expect(text).toContain("MED ALL");
    expect(text).not.toMatch(/\bMed1(\.uz)?\b/);
  });

  it("marks Click, Payme, Uzum Bank and Paynet as available payment methods", () => {
    expect(paymentGuides.filter((guide) => guide.availability === "To‘lovda mavjud").map((guide) => guide.paymentMethod)).toEqual(["click", "payme", "uzum", "paynet"]);
  });

  it("documents cash, kiosk/ATM and service code 10424 payment steps in the Paynet guide", () => {
    const paynet = paymentGuides.find((guide) => guide.slug === "paynet");
    expect(paynet).toBeDefined();
    const body = JSON.stringify(paynet).toLowerCase();
    expect(body).toContain("naqd pul");
    expect(body).toContain("bankomat");
    expect(body).toContain("10424");
  });

  it("keeps Uzum Nasiya limited to services where the option is active", () => {
    const nasiya = paymentGuides.find((guide) => guide.slug === "uzum-nasiya");
    expect(nasiya?.availability).toBe("Tanlangan xizmatlarda");
    expect(nasiya?.paymentMethod).toBe("uzum_nasiya");
  });

  it("does not expose the internal Nasiya markup in public guide content", () => {
    const publicContent = JSON.stringify(paymentGuides);
    expect(publicContent).not.toContain("+13%");
    expect(publicContent).not.toContain("13 foiz");
  });
});

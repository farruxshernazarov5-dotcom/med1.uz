import { describe, expect, it } from "vitest";
import { ABDOMEN_STAGES, renderDisplayPixels } from "./radiologyDisplay";

describe("radiology display processing", () => {
  const original = ABDOMEN_STAGES[0];
  const liver = ABDOMEN_STAGES[1];
  it("preserves every original RGBA pixel and does not mutate input", () => {
    const pixels = new Uint8ClampedArray([60, 80, 100, 255]);
    expect(renderDisplayPixels(pixels, 1, 1, original, "intensity", [0, 200, 100])).toEqual(pixels);
    renderDisplayPixels(pixels, 1, 1, liver, "enhanced", [0, 200, 100]);
    expect([...pixels]).toEqual([60, 80, 100, 255]);
  });
  it("computes a visible intensity layer from actual pixels", () => {
    const pixels = new Uint8ClampedArray([128, 128, 128, 255]);
    expect([...renderDisplayPixels(pixels, 1, 1, liver, "intensity", [0, 200, 100])]).toEqual([82, 163, 123, 255]);
  });
  it("finds edges only where the image has a gradient", () => {
    const flat = new Uint8ClampedArray(36).fill(128);
    const edge = new Uint8ClampedArray(flat); edge[20] = 255; edge[21] = 255; edge[22] = 255;
    expect(renderDisplayPixels(flat, 3, 3, liver, "contours", [0, 200, 100])[16]).toBe(138);
    expect(renderDisplayPixels(edge, 3, 3, liver, "contours", [0, 200, 100])[16]).toBe(14);
  });
  it("rejects mismatched dimensions", () => {
    expect(() => renderDisplayPixels(new Uint8ClampedArray(4), 2, 2, liver, "enhanced", [0, 0, 0])).toThrow();
  });
});
import { SPINE_STAGES as SS, SPINE_VIEWS as SV } from "./radiologyDisplay";
describe("spine workstation", () => {
  it("has 8 stages and all X-ray projections", () => {
    expect(SS).toHaveLength(8);
    for (const v of ["AP (old-orqa) rentgen", "Yon (lateral) rentgen", "Flexion (bukilish) rentgen", "Extension (yozilish) rentgen", "Qiyshiq (oblique) rentgen"]) expect(SV).toContain(v);
  });
});

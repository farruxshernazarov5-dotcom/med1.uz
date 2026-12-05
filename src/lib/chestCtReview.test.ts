import { describe, expect, it } from "vitest";
import { adjustChestCtPixel, chestCtImageContext, chestCtStageMatches } from "./chestCtReview";

describe("chest CT review", () => {
  it("preserves original pixels in the original view", () => {
    expect(adjustChestCtPixel(74, 1, 0)).toBe(74);
  });
  it("bounds display adjustments without claiming HU measurements", () => {
    expect(adjustChestCtPixel(255, 1.4, -12)).toBe(255);
    expect(adjustChestCtPixel(0, 1.4, -12)).toBe(0);
    expect(adjustChestCtPixel(128, 1.25, 8)).toBe(136);
  });
  it("retains every image's supplied projection in order", () => {
    expect(chestCtImageContext(["Aksial", "Koronal", "Sagittal"])).toBe("Tasvir 1: Aksial; Tasvir 2: Koronal; Tasvir 3: Sagittal");
  });
  it("shows pleural findings only in matching review sections", () => {
    expect(chestCtStageMatches("Plevra bo‘shlig‘ida suyuqlik", "pleura")).toBe(true);
    expect(chestCtStageMatches("Plevra bo‘shlig‘ida suyuqlik", "bone")).toBe(false);
  });
});
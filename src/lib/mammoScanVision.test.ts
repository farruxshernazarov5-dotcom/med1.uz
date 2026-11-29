import { describe, expect, it } from "vitest";
import {
  calculateMammoRulerMm,
  classifyAcrDensity,
  computeMammoRadiomicsFromCounts,
  normalizeMammoRiskDistribution,
} from "./mammoScanVision";

describe("mammoScanVision", () => {
  it("calculates calibrated millimeter distance on 240mm mammography FOV", () => {
    expect(calculateMammoRulerMm({ x: 0.2, y: 0.5 }, { x: 0.7, y: 0.5 }, 240)).toBe(120);
    expect(calculateMammoRulerMm({ x: 0, y: 0 }, { x: 0.3, y: 0.4 }, 240)).toBe(120);
  });

  it("classifies ACR breast density thresholds A, B, C, D", () => {
    expect(classifyAcrDensity(15)).toBe("A");
    expect(classifyAcrDensity(38)).toBe("B");
    expect(classifyAcrDensity(62)).toBe("C");
    expect(classifyAcrDensity(84)).toBe("D");
  });

  it("normalizes mammography risk distributions to sum to 100", () => {
    const normalized = normalizeMammoRiskDistribution({ highRisk: 60, benignOrLowRisk: 30, normal: 10 }, "critical");
    expect(normalized.highRisk + normalized.benignOrLowRisk + normalized.normal).toBeCloseTo(100, 1);

    const fallbackNormal = normalizeMammoRiskDistribution(undefined, "normal");
    expect(fallbackNormal.normal).toBeGreaterThan(fallbackNormal.highRisk);
    expect(fallbackNormal.highRisk + fallbackNormal.benignOrLowRisk + fallbackNormal.normal).toBeCloseTo(100, 1);
  });

  it("computes mammography radiomics including density percentage and lesion diameter", () => {
    const metrics = computeMammoRadiomicsFromCounts({
      width: 240,
      height: 240,
      breastPixels: 10000,
      densePixels: 6200,
      lesionPixels: 314,
      lesionPerimeterPx: 63,
      microcalcHotspots: 14,
      fovMm: 240,
    });
    expect(metrics.densityPercent).toBe(62);
    expect(metrics.estimatedAcrDensity).toBe("C");
    expect(metrics.lesionAreaCm2).toBe(3.14);
    expect(metrics.equivalentDiameterMm).toBeCloseTo(20, 0);
    expect(metrics.microcalcHotspots).toBe(14);
  });
});
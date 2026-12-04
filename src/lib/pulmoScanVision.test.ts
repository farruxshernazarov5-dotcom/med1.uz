import { describe, expect, it } from "vitest";
import {
  calculatePulmoRulerMm,
  evaluateCardiothoracicRatio,
  normalizePulmoRiskDistribution,
  PULMO_PROJECTIONS,
} from "./pulmoScanVision";

describe("PulmoScan vision helpers", () => {
  it("exposes all 6 standard chest X-ray / CT diagnostic projections", () => {
    expect(PULMO_PROJECTIONS.map((p) => p.id)).toEqual([
      "PA",
      "AP",
      "Lateral",
      "Lordotic",
      "Decubitus",
      "CT",
    ]);
  });

  it("normalizes risk distribution to sum to 100%", () => {
    const d = normalizePulmoRiskDistribution({ highRisk: 30, moderateOrInflammatory: 50, normal: 20 });
    expect(d.highRisk + d.moderateOrInflammatory + d.normal).toBeCloseTo(100, 1);
    const fallback = normalizePulmoRiskDistribution(undefined, "normal");
    expect(fallback.normal).toBeGreaterThan(70);
  });

  it("calculates ruler distance in millimeters using chest FOV", () => {
    expect(calculatePulmoRulerMm({ x: 0.2, y: 0.5 }, { x: 0.4, y: 0.5 }, 350)).toBe(70);
  });

  it("evaluates cardiothoracic ratio differently for PA vs AP projections", () => {
    expect(evaluateCardiothoracicRatio(48, "PA").status).toBe("normal");
    expect(evaluateCardiothoracicRatio(53, "PA").status).toBe("attention");
    expect(evaluateCardiothoracicRatio(53, "AP").status).toBe("normal");
    expect(evaluateCardiothoracicRatio(58, "AP").status).toBe("attention");
  });
});
import { describe, expect, it } from "vitest";
import { findingsForImage, normalizeFindingRegion } from "./radiologyFindings";

describe("radiology lesion markers", () => {
  it("keeps a model-supplied normalized box on its matching projection", () => {
    const region = normalizeFindingRegion({ imageIndex: 1, region: { x: 0.2, y: 0.3, width: 0.25, height: 0.2 } }, 3);
    expect(region).toEqual({ imageIndex: 1, x: 0.2, y: 0.3, width: 0.25, height: 0.2 });
    expect(findingsForImage([{ location: "L4", description: "Topilma", severity: "moderate", region }], 1)).toHaveLength(1);
    expect(findingsForImage([{ location: "L4", description: "Topilma", severity: "moderate", region }], 0)).toHaveLength(0);
  });

  it("does not invent a marker for missing, non-finite or out-of-image coordinates", () => {
    expect(normalizeFindingRegion({ description: "Ko‘rinadigan joyi aniqlanmadi" }, 1)).toBeUndefined();
    expect(normalizeFindingRegion({ imageIndex: 0, region: { x: 0.8, y: 0.2, width: 0.4, height: 0.2 } }, 1)).toBeUndefined();
    expect(normalizeFindingRegion({ imageIndex: 2, region: { x: 0.1, y: 0.1, width: 0.2, height: 0.2 } }, 2)).toBeUndefined();
  });

  it("does not mark normal findings as pathology", () => {
    const region = normalizeFindingRegion({ imageIndex: 0, region: { x: 0.1, y: 0.1, width: 0.2, height: 0.2 } }, 1);
    expect(findingsForImage([{ location: "Normal", description: "O‘zgarishsiz", severity: "normal", region }], 0)).toHaveLength(0);
  });
});

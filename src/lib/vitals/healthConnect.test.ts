import { describe, expect, it, vi } from "vitest";

const requestAuthorization = vi.hoisted(() => vi.fn(async () => ({ readAuthorized: [], readDenied: [], writeAuthorized: [], writeDenied: [] })));
vi.mock("@capgo/capacitor-health", () => ({ Health: { requestAuthorization } }));

describe("home health metric integration", () => {
  it("requests every real metric shown by the new home cards", async () => {
    const { requestHealthAccess } = await import("./healthConnect");
    await requestHealthAccess();
    expect(requestAuthorization).toHaveBeenCalledWith({ read: ["heartRate", "oxygenSaturation", "sleep", "steps", "calories", "bloodPressure", "heartRateVariability"] });
  });
});

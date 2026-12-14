import { describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";

const privacy = vi.hoisted(() => ({ enable: vi.fn(async () => {}), disable: vi.fn(async () => {}) }));
vi.mock("./nativeApp", () => ({ isNativeApp: () => true }));
vi.mock("@capacitor-community/privacy-screen", () => ({ PrivacyScreen: privacy }));

describe("global screenshot protection", () => {
  it("does not unlock the app when one sensitive screen unmounts", async () => {
    const { initGlobalScreenProtection, useSecureScreen } = await import("./secureScreen");
    await initGlobalScreenProtection();
    const { unmount } = renderHook(() => useSecureScreen());
    unmount();
    await Promise.resolve(); await Promise.resolve();
    expect(privacy.enable).toHaveBeenCalled();
    expect(privacy.disable).not.toHaveBeenCalled();
  });
});

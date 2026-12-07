import { describe, expect, it } from "vitest";
import { safeDeviceFilename } from "./deviceFiles";

describe("safeDeviceFilename", () => {
  it("keeps a normal receipt filename", () => {
    expect(safeDeviceFilename("CHK-2026-00077_A4.pdf")).toBe("CHK-2026-00077_A4.pdf");
  });

  it("removes path traversal and Android-illegal characters", () => {
    const result = safeDeviceFilename("../../shartnoma:01?.pdf");
    expect(result).not.toContain("..");
    expect(result).not.toMatch(/[/:?]/);
    expect(result.endsWith(".pdf")).toBe(true);
  });

  it("never returns an empty filename", () => {
    expect(safeDeviceFilename("...")).toMatch(/^med-all-.+\.pdf$/);
  });
});

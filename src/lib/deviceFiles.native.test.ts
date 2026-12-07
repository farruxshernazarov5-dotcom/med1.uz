import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveDeviceFiles } from "./deviceFiles";

const native = vi.hoisted(() => ({
  writeFile: vi.fn(),
  share: vi.fn(),
}));

vi.mock("@/lib/nativeApp", () => ({ isNativeApp: () => true }));
vi.mock("@capacitor/filesystem", () => ({
  Directory: { Cache: "CACHE", Documents: "DOCUMENTS", ExternalStorage: "EXTERNAL_STORAGE" },
  Filesystem: { writeFile: native.writeFile },
}));
vi.mock("@capacitor/share", () => ({ Share: { share: native.share } }));

describe("Android document delivery", () => {
  beforeEach(() => {
    native.writeFile.mockReset();
    native.share.mockReset();
    native.writeFile.mockResolvedValue({ uri: "file:///cache/medall/chek.pdf" });
    native.share.mockResolvedValue({ activityType: "test" });
  });

  it("uses private cache and the system Save/Share sheet without storage permission", async () => {
    await expect(saveDeviceFiles([{ blob: new Blob(["pdf"], { type: "application/pdf" }), filename: "chek.pdf" }], "To‘lov cheki")).resolves.toBe("shared");

    expect(native.writeFile).toHaveBeenCalledOnce();
    expect(native.writeFile.mock.calls[0][0]).toMatchObject({ directory: "CACHE", recursive: true });
    expect(native.share).toHaveBeenCalledWith(expect.objectContaining({
      files: ["file:///cache/medall/chek.pdf"],
      dialogTitle: "To‘lov cheki — saqlash yoki ulashish",
    }));
  });

  it("shares A4 and thermal receipts together", async () => {
    native.writeFile
      .mockResolvedValueOnce({ uri: "file:///cache/medall/a4.pdf" })
      .mockResolvedValueOnce({ uri: "file:///cache/medall/80mm.pdf" });
    await saveDeviceFiles([
      { blob: new Blob(["a4"]), filename: "a4.pdf" },
      { blob: new Blob(["80"]), filename: "80mm.pdf" },
    ], "Cheklar");
    expect(native.writeFile).toHaveBeenCalledTimes(2);
    expect(native.share).toHaveBeenCalledWith(expect.objectContaining({
      files: ["file:///cache/medall/a4.pdf", "file:///cache/medall/80mm.pdf"],
    }));
  });
});

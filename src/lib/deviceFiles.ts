import { isNativeApp } from "@/lib/nativeApp";

export interface DeviceFile {
  blob: Blob;
  filename: string;
}

export function safeDeviceFilename(value: string): string {
  const cleaned = value
    .normalize("NFKC")
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "-")
    .replace(/\.{2,}/g, ".")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[-. ]+|[-. ]+$/g, "")
    .slice(0, 120);
  return cleaned || `med-all-${Date.now()}.pdf`;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      const base64 = result.includes(",") ? result.slice(result.indexOf(",") + 1) : result;
      if (base64) resolve(base64);
      else reject(new Error("Fayl mazmunini o‘qib bo‘lmadi"));
    };
    reader.onerror = () => reject(new Error("Fayl mazmunini o‘qib bo‘lmadi"));
    reader.readAsDataURL(blob);
  });
}

function downloadInBrowser(file: DeviceFile): void {
  const url = URL.createObjectURL(file.blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = safeDeviceFilename(file.filename);
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/**
 * Android/iOS uses a private cache file plus the system Save/Share sheet.
 * No broad storage permission is needed; the user chooses Downloads, Drive,
 * Telegram or another destination. Web keeps normal browser downloads.
 */
export async function saveDeviceFiles(files: DeviceFile[], title: string): Promise<"shared" | "downloaded"> {
  if (!files.length) throw new Error("Saqlash uchun fayl yo‘q");

  if (!isNativeApp()) {
    files.forEach(downloadInBrowser);
    return "downloaded";
  }

  const [{ Filesystem, Directory }, { Share }] = await Promise.all([
    import("@capacitor/filesystem"),
    import("@capacitor/share"),
  ]);

  const uris: string[] = [];
  for (const file of files) {
    const data = await blobToBase64(file.blob);
    const saved = await Filesystem.writeFile({
      path: `medall/${Date.now()}-${safeDeviceFilename(file.filename)}`,
      data,
      directory: Directory.Cache,
      recursive: true,
    });
    uris.push(saved.uri);
  }

  (await import("./resumeHome")).beginExternalFlow();
  await Share.share({
    title,
    dialogTitle: `${title} — saqlash yoki ulashish`,
    files: uris,
    ...(uris.length === 1 ? { url: uris[0] } : {}),
  });
  return "shared";
}

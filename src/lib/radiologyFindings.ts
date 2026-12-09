export interface RadiologyFindingRegion {
  /** Zero-based index in the uploaded projection series. */
  imageIndex: number;
  /** Normalized top-left coordinates and size within the original image. */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RadiologyFinding {
  location: string;
  description: string;
  severity: "normal" | "mild" | "moderate" | "severe";
  region?: RadiologyFindingRegion;
}

const finite = (value: unknown) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

/** Never invent a centre or box when the model did not supply a usable location. */
export function normalizeFindingRegion(raw: any, imageCount = 12): RadiologyFindingRegion | undefined {
  const source = raw?.region ?? raw?.boundingBox ?? raw?.bbox;
  if (!source || typeof source !== "object") return undefined;
  const imageIndex = finite(raw?.imageIndex ?? source?.imageIndex ?? (imageCount === 1 ? 0 : null));
  const x = finite(source.x);
  const y = finite(source.y);
  const width = finite(source.width ?? source.w);
  const height = finite(source.height ?? source.h);
  if (imageIndex === null || x === null || y === null || width === null || height === null) return undefined;
  if (!Number.isInteger(imageIndex) || imageIndex < 0 || imageIndex >= imageCount) return undefined;
  if (x < 0 || y < 0 || width <= 0 || height <= 0 || x + width > 1 || y + height > 1) return undefined;
  return { imageIndex, x, y, width, height };
}

export function findingsForImage<T extends RadiologyFinding>(findings: T[] | undefined, imageIndex: number): T[] {
  return (findings ?? []).filter(finding => finding.severity !== "normal" && finding.region?.imageIndex === imageIndex);
}

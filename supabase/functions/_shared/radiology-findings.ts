const finite = (value: unknown) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

/** Accept only an explicit, valid normalized box; never fabricate a lesion location. */
export function normalizeFindingRegion(raw: any, imageCount: number) {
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

export const FINDING_REGION_INSTRUCTION = `Har bir patologik finding uchun "imageIndex" (0 dan boshlanadigan yuklangan tasvir raqami) va "region": {"x":0..1,"y":0..1,"width":0..1,"height":0..1} qo'sh. x,y — o'choq ramkasining yuqori-chap burchagi, width/height — asl tasvirga nisbatan kenglik/balandlik. Faqat tasvirda ko'ringan o'choq uchun aniq ramka ber. Joylashuvni ishonch bilan belgilab bo'lmasa imageIndex va region uchun null qaytar; markazga yoki tasodifiy joyga ramka O'YLAB TOPMA. Normal topilmada region null bo'lsin.`;

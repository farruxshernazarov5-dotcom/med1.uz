/**
 * Sleep index (0–100) from one night's measurements. Only the parts that were
 * really measured are scored; missing parts are left out instead of guessed.
 * Not a diagnosis.
 */
export type SleepNightInput = {
  asleepMin: number;
  /** Time in bed; with it sleep efficiency is scored. */
  inBedMin?: number;
  deepMin?: number;
  remMin?: number;
  lightMin?: number;
  awakeMin?: number;
  /** Average pulse during sleep and during the day before it. */
  nightPulse?: number;
  dayPulse?: number;
  /** Self-rated quality 1–5 (manual entries). */
  quality?: number;
};

export type SleepPartKey = "duration" | "efficiency" | "stages" | "recovery" | "quality";
export type SleepPart = { key: SleepPartKey; max: number; points: number };
export type SleepScore = { score: number; parts: SleepPart[] };

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const band = (share: number, lo: number, hi: number) =>
  share < lo ? clamp(share / lo) : share > hi ? clamp(1 - (share - hi) / hi) : 1;

export function sleepScore(i: SleepNightInput): SleepScore | null {
  if (!(i.asleepMin > 0)) return null;
  const parts: SleepPart[] = [];
  const add = (key: SleepPartKey, max: number, fraction: number) => parts.push({ key, max, points: Math.round(max * clamp(fraction) * 10) / 10 });

  // Duration, 40 points: 7–9 hours is ideal.
  const h = i.asleepMin / 60;
  add("duration", 40, h < 7 ? (h - 3) / 4 : h > 9 ? 1 - (h - 9) / 6 : 1);

  // Efficiency, 25 points: asleep / in bed, 85% or more is ideal.
  if (i.inBedMin && i.inBedMin >= i.asleepMin) {
    const e = i.asleepMin / i.inBedMin;
    add("efficiency", 25, e >= 0.85 ? 1 : (e - 0.5) / 0.35);
  }

  // Stages, 20 points: deep 15–25% and REM 20–30% of sleep.
  const deep = i.deepMin ?? 0, rem = i.remMin ?? 0;
  if (deep + rem > 0) add("stages", 20, (band(deep / i.asleepMin, 0.15, 0.25) + band(rem / i.asleepMin, 0.2, 0.3)) / 2);

  // Night recovery, 15 points: pulse drops 10% or more below the daytime pulse.
  if (i.nightPulse && i.dayPulse) add("recovery", 15, (i.dayPulse - i.nightPulse) / i.dayPulse / 0.1);

  // Self-rated quality, 25 points (manual entries without a watch).
  if (i.quality != null && i.quality >= 1 && i.quality <= 5) add("quality", 25, (i.quality - 1) / 4);

  const max = parts.reduce((a, p) => a + p.max, 0);
  return { score: Math.round((parts.reduce((a, p) => a + p.points, 0) / max) * 100), parts };
}

export type SleepBand = { label: string; tone: "good" | "ok" | "warn" | "bad" };
export function sleepBand(score: number): SleepBand {
  if (score >= 85) return { label: "A’lo", tone: "good" };
  if (score >= 70) return { label: "Yaxshi", tone: "ok" };
  if (score >= 50) return { label: "O‘rtacha", tone: "warn" };
  return { label: "Past", tone: "bad" };
}

export type SleepNight = SleepNightInput & { date: string; start?: string; end?: string; source?: string; score: number; parts: SleepPart[] };

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : undefined);
const localDate = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** One scored night per wake-up date (the longest session wins over naps), newest first. */
export function nightsFromRecords(rows: { recorded_at: string; value: unknown }[]): SleepNight[] {
  const byDate = new Map<string, SleepNight>();
  for (const r of rows) {
    const v = (r.value ?? {}) as Record<string, unknown>;
    const asleepMin = num(v.asleepMin) ?? (num(v.hours) ? Math.round((v.hours as number) * 60) : undefined);
    if (!asleepMin) continue;
    const input: SleepNightInput = {
      asleepMin, inBedMin: num(v.inBedMin), deepMin: num(v.deepMin), remMin: num(v.remMin), lightMin: num(v.lightMin),
      awakeMin: num(v.awakeMin), nightPulse: num(v.nightPulse), dayPulse: num(v.dayPulse), quality: num(v.quality),
    };
    const scored = sleepScore(input);
    if (!scored) continue;
    const end = typeof v.end === "string" ? v.end : undefined;
    const date = localDate(end ?? r.recorded_at);
    const prev = byDate.get(date);
    if (!prev || prev.asleepMin < asleepMin) {
      byDate.set(date, { ...input, ...scored, date, end, start: typeof v.start === "string" ? v.start : r.recorded_at, source: typeof v.source === "string" ? v.source : undefined });
    }
  }
  return [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date));
}

/** Two nights in a row below 65 call for a sleep-routine recommendation. */
export const needsSleepAttention = (nights: SleepNight[]) => nights.length >= 2 && nights[0].score < 65 && nights[1].score < 65;

export const formatSleep = (min: number) => `${Math.floor(min / 60)} s ${Math.round(min % 60)} d`;

/** Plain-language advice for the weakest measured parts of the night. */
export function sleepAdvice(n: SleepNight): string[] {
  const out: string[] = [];
  const part = (k: SleepPartKey) => n.parts.find((p) => p.key === k);
  const low = (k: SleepPartKey) => { const p = part(k); return !!p && p.points / p.max < 0.7; };
  if (low("duration")) out.push(n.asleepMin < 420 ? "Uyqu 7 soatdan kam. Bugun odatdagidan 30–45 daqiqa ertaroq yoting." : "Uyqu 9 soatdan ko‘p. Bir xil vaqtda uyg‘onishga harakat qiling.");
  if (low("efficiency")) out.push("To‘shakda ko‘p vaqt uyg‘oq o‘tgan. Yotishdan 1 soat oldin telefon va televizorni qo‘ying, xonani qorong‘i va salqin qiling.");
  if (low("stages")) out.push("Chuqur yoki REM uyqu ulushi kam. Kechqurun kofein va og‘ir ovqatdan saqlaning, yotish vaqtini bir xil saqlang.");
  if (low("recovery")) out.push("Tunda puls yetarlicha pasaymagan. Kechki stress, kech mashq va spirtli ichimlik tiklanishni susaytiradi.");
  if (low("quality")) out.push("O‘zingizni yaxshi dam olmagan his qilgansiz. Bu bir necha kun takrorlansa, shifokor bilan maslahatlashing.");
  if (!out.length) out.push("Uyqu ko‘rsatkichlari me’yorda. Shu tartibni saqlang.");
  return out;
}

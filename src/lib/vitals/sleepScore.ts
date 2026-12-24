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

type Entry = { input: SleepNightInput; start: string; end?: string; source?: string };
const MERGE_GAP_MS = 60 * 60000;
const plus = (a?: number, b?: number) => (a == null && b == null ? undefined : (a ?? 0) + (b ?? 0));

/** Joins watch sessions of one night that were split by a short awakening (gap up to 60 minutes). */
function joinSplitSessions(entries: Entry[]): Entry[] {
  const out: Entry[] = [];
  for (const e of [...entries].sort((x, y) => x.start.localeCompare(y.start))) {
    const prev = out[out.length - 1];
    const gap = prev?.end ? new Date(e.start).getTime() - new Date(prev.end).getTime() : NaN;
    if (!prev || !e.end || !prev.source || prev.source === "manual" || prev.source !== e.source || !(gap >= 0 && gap <= MERGE_GAP_MS)) { out.push(e); continue; }
    const longer = prev.input.asleepMin >= e.input.asleepMin ? prev.input : e.input;
    const gapMin = Math.round(gap / 60000);
    const staged = prev.input.deepMin != null || e.input.deepMin != null;
    out[out.length - 1] = {
      start: prev.start, end: e.end, source: prev.source,
      input: {
        asleepMin: prev.input.asleepMin + e.input.asleepMin,
        inBedMin: Math.round((new Date(e.end).getTime() - new Date(prev.start).getTime()) / 60000),
        deepMin: plus(prev.input.deepMin, e.input.deepMin), remMin: plus(prev.input.remMin, e.input.remMin), lightMin: plus(prev.input.lightMin, e.input.lightMin),
        awakeMin: staged ? (plus(prev.input.awakeMin, e.input.awakeMin) ?? 0) + gapMin : undefined,
        nightPulse: longer.nightPulse, dayPulse: longer.dayPulse,
      },
    };
  }
  return out;
}

/** One scored night per wake-up date (the longest session wins over naps), newest first. */
export function nightsFromRecords(rows: { recorded_at: string; value: unknown }[]): SleepNight[] {
  const entries: Entry[] = [];
  for (const r of rows) {
    const v = (r.value ?? {}) as Record<string, unknown>;
    const asleepMin = num(v.asleepMin) ?? (num(v.hours) ? Math.round((v.hours as number) * 60) : undefined);
    if (!asleepMin) continue;
    entries.push({
      input: {
        asleepMin, inBedMin: num(v.inBedMin), deepMin: num(v.deepMin), remMin: num(v.remMin), lightMin: num(v.lightMin),
        awakeMin: num(v.awakeMin), nightPulse: num(v.nightPulse), dayPulse: num(v.dayPulse), quality: num(v.quality),
      },
      start: typeof v.start === "string" ? v.start : r.recorded_at,
      end: typeof v.end === "string" ? v.end : undefined,
      source: typeof v.source === "string" ? v.source : undefined,
    });
  }
  const byDate = new Map<string, SleepNight>();
  for (const e of joinSplitSessions(entries)) {
    const scored = sleepScore(e.input);
    if (!scored) continue;
    const date = localDate(e.end ?? e.start);
    const prev = byDate.get(date);
    if (!prev || prev.asleepMin < e.input.asleepMin) byDate.set(date, { ...e.input, ...scored, date, start: e.start, end: e.end, source: e.source });
  }
  return [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date));
}

/** Raw sleep sample as the health plugin returns it (one session on Android, one stage segment on iOS). */
export type SleepSample = { startDate: string; endDate: string; sourceName?: string; stages?: { stage: string; durationMinutes: number }[] };
export type SleepSession = {
  start: string; end: string; device?: string; asleepMin: number;
  /** Present only when time awake in bed was really measured. */
  inBedMin?: number;
  /** Present only when the watch reported deep, REM or light stages. */
  stages?: { deepMin: number; remMin: number; lightMin: number; awakeMin: number };
};

/**
 * Builds one session per night from raw samples: pieces from the same app separated by up to
 * 60 minutes are joined, awake time is never counted as sleep, and when two apps recorded the
 * same night only the more detailed record is kept.
 */
export function sessionsFromSamples(samples: SleepSample[]): SleepSession[] {
  const ms = (iso: string) => new Date(iso).getTime();
  const bySource = new Map<string, SleepSample[]>();
  for (const s of samples) {
    if (!(ms(s.endDate) > ms(s.startDate))) continue;
    const key = s.sourceName ?? "";
    bySource.set(key, [...(bySource.get(key) ?? []), s]);
  }
  const all: SleepSession[] = [];
  for (const [source, list] of bySource) {
    const groups: SleepSample[][] = [];
    let groupEnd = 0;
    for (const s of list.sort((a, b) => ms(a.startDate) - ms(b.startDate))) {
      if (!groups.length || ms(s.startDate) - groupEnd > MERGE_GAP_MS) groups.push([]);
      groups[groups.length - 1].push(s);
      groupEnd = Math.max(groupEnd, ms(s.endDate));
    }
    for (const g of groups) {
      const start = Math.min(...g.map((s) => ms(s.startDate))), end = Math.max(...g.map((s) => ms(s.endDate)));
      const span = Math.round((end - start) / 60000);
      const m = { deep: 0, rem: 0, light: 0, asleep: 0, awake: 0 } as Record<string, number>;
      let unstaged = 0;
      for (const s of g) {
        if (!s.stages?.length) { unstaged += (ms(s.endDate) - ms(s.startDate)) / 60000; continue; }
        for (const st of s.stages) if (st.stage in m && st.durationMinutes > 0) m[st.stage] += st.durationMinutes;
      }
      const measured = m.deep + m.rem + m.light + m.asleep + unstaged;
      // Only awake / in-bed segments were written: the rest of the span is the sleep.
      const asleepMin = Math.min(span, Math.round(measured > 0 ? measured : span - m.awake));
      if (asleepMin <= 0) continue;
      const session: SleepSession = { start: new Date(start).toISOString(), end: new Date(end).toISOString(), device: source || undefined, asleepMin };
      if (span > asleepMin && (measured > unstaged || m.awake > 0 || g.length > 1)) session.inBedMin = span;
      if (m.deep + m.rem + m.light > 0) session.stages = { deepMin: Math.round(m.deep), remMin: Math.round(m.rem), lightMin: Math.round(m.light), awakeMin: Math.round(m.awake) };
      all.push(session);
    }
  }
  // The same night written by two apps: keep the record with stages, then the longer one.
  const rank = (s: SleepSession) => (s.stages ? 1e6 : 0) + s.asleepMin;
  const kept: SleepSession[] = [];
  for (const s of all.sort((a, b) => rank(b) - rank(a))) {
    if (!kept.some((k) => ms(s.start) < ms(k.end) && ms(k.start) < ms(s.end))) kept.push(s);
  }
  return kept.sort((a, b) => a.start.localeCompare(b.start));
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

export type SleepAutoState = "web" | "not_installed" | "no_permission" | "ready" | "error";
/** Why automatic sleep import can or cannot run, from the health store probe. */
export const sleepAutoState = (d: { detail?: string; pluginLoaded: boolean; status: string; granted: string[] }): SleepAutoState =>
  d.detail === "web" ? "web"
    : d.detail === "authorization_check_failed" ? "error"
    : !d.pluginLoaded ? "error"
    : d.status === "not_installed" ? "not_installed"
    : d.status !== "available" ? "error"
    : d.granted.includes("sleep") ? "ready" : "no_permission";

export type SleepWeekSummary = {
  nights: number;
  avgScore: number;
  avgMin: number;
  /** Change of the average index against the 7 days before; null without earlier nights. */
  trend: number | null;
  /** Minutes missing to 7 hours, summed over recorded nights only. */
  debtMin: number;
  /** Average distance of bedtime from the usual bedtime, minutes; null with fewer than 3 known bedtimes. */
  bedtimeSpreadMin: number | null;
  best: SleepNight;
  worst: SleepNight;
};

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Week summary from recorded nights only; nights without data are not counted as zero. */
export function sleepWeekSummary(nights: SleepNight[], today = new Date()): SleepWeekSummary | null {
  const keys = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => { const d = new Date(today); d.setDate(d.getDate() - from - i); return dayKey(d); });
  const pick = (set: string[]) => nights.filter((n) => set.includes(n.date));
  const week = pick(keys(0, 7));
  if (!week.length) return null;
  const prev = pick(keys(7, 14));
  const avg = (list: SleepNight[], f: (n: SleepNight) => number) => list.reduce((a, n) => a + f(n), 0) / list.length;
  const avgScore = Math.round(avg(week, (n) => n.score));
  // Bedtime on a clock that starts at noon, so 23:30 and 00:30 are one hour apart.
  const bed = week.filter((n) => n.start).map((n) => { const d = new Date(n.start!); return (d.getHours() * 60 + d.getMinutes() + 720) % 1440; });
  const mean = bed.reduce((a, b) => a + b, 0) / (bed.length || 1);
  return {
    nights: week.length,
    avgScore,
    avgMin: Math.round(avg(week, (n) => n.asleepMin)),
    trend: prev.length ? avgScore - Math.round(avg(prev, (n) => n.score)) : null,
    debtMin: Math.round(week.reduce((a, n) => a + Math.max(0, 420 - n.asleepMin), 0)),
    bedtimeSpreadMin: bed.length >= 3 ? Math.round(bed.reduce((a, b) => a + Math.abs(b - mean), 0) / bed.length) : null,
    best: week.reduce((a, n) => (n.score > a.score ? n : a)),
    worst: week.reduce((a, n) => (n.score < a.score ? n : a)),
  };
}

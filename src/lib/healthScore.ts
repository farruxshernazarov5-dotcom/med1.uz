/** Simple wellness score from recent Health Connect / manual values. Not a diagnosis. */
export type ScoreInput = { sleepHours?: number; pulse?: number; steps?: number };

export function wellnessScore(i: ScoreInput): number | null {
  const parts: number[] = [];
  if (i.sleepHours != null) parts.push(i.sleepHours >= 7 && i.sleepHours <= 9 ? 100 : Math.max(0, 100 - Math.abs(8 - i.sleepHours) * 18));
  if (i.pulse != null) parts.push(i.pulse >= 55 && i.pulse <= 85 ? 100 : Math.max(0, 100 - Math.abs(70 - i.pulse) * 3));
  if (i.steps != null) parts.push(Math.min(100, (i.steps / 8000) * 100));
  if (!parts.length) return null;
  return Math.round(parts.reduce((a, b) => a + b, 0) / parts.length);
}
export function scoreLabel(s: number) { return s >= 80 ? "A’lo" : s >= 65 ? "Yaxshi" : s >= 45 ? "O‘rtacha" : "E’tibor bering"; }

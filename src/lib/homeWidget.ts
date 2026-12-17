/**
 * Android home screen widget ("Med ALL" 4×2): health score, next medicine time
 * and today's visit time. The widget itself is native code in
 * resources/android/widget; this module only hands it numbers and times.
 * Medicine and doctor names are never sent, because a home screen is visible
 * to anyone holding the phone.
 */
import { isNativeApp } from "./nativeApp";
import type { PendingReminder } from "./nativeHealth";

export type WidgetPayload = {
  v: 1;
  signedIn: boolean;
  score: number | null;
  /** Daily doses: an opaque key and HH:MM. */
  meds: { k: string; t: string }[];
  /** Start times of open visits, in epoch milliseconds. */
  appts: number[];
  updatedAt: number;
};

type WidgetPlugin = {
  setData(o: { data: string }): Promise<void>;
  getData(): Promise<{ data: string }>;
  getTaken(): Promise<{ day: string; keys: string }>;
  setTaken(o: { key: string; taken: boolean }): Promise<void>;
  status(): Promise<{ placed: boolean; canPin: boolean }>;
  requestPin(): Promise<{ started: boolean }>;
};

const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const REFRESH_EVENT = "med1:widget-refresh";

/** Identifies one daily dose in the shared "taken" store used by the widget and the reminders list. */
export const doseKey = (r: Pick<PendingReminder, "id" | "time">) => `${r.id}@${r.time}`;

export function buildWidgetPayload(i: {
  signedIn: boolean;
  score: number | null;
  reminders: Pick<PendingReminder, "id" | "kind" | "time">[];
  visits: Date[];
  now?: number;
}): WidgetPayload {
  const now = i.now ?? Date.now();
  if (!i.signedIn) return { v: 1, signedIn: false, score: null, meds: [], appts: [], updatedAt: now };
  const dayStart = new Date(now);
  dayStart.setHours(0, 0, 0, 0);
  return {
    v: 1,
    signedIn: true,
    score: i.score == null || !Number.isFinite(i.score) ? null : Math.max(0, Math.min(100, Math.round(i.score))),
    meds: i.reminders
      .filter((r) => r.kind === "med" && !!r.time && TIME.test(r.time))
      .map((r) => ({ k: doseKey(r), t: r.time as string }))
      .sort((a, b) => a.t.localeCompare(b.t) || a.k.localeCompare(b.k))
      .slice(0, 24),
    appts: i.visits
      .map((d) => d.getTime())
      .filter((t) => Number.isFinite(t) && t >= dayStart.getTime() && t <= now + 60 * 864e5)
      .sort((a, b) => a - b)
      .slice(0, 12),
    updatedAt: now,
  };
}

// A Capacitor plugin proxy must not be returned from an async function directly (see AGENTS.md), hence the holder.
let holder: { p: WidgetPlugin } | null | undefined;
async function widget(): Promise<{ p: WidgetPlugin } | null> {
  if (holder !== undefined) return holder;
  if (!isNativeApp()) return (holder = null);
  try {
    const { Capacitor, registerPlugin } = await import("@capacitor/core");
    // Older installed builds have no widget; they simply skip all of this.
    holder = Capacitor.getPlatform() === "android" && Capacitor.isPluginAvailable("MedAllWidget")
      ? { p: registerPlugin<WidgetPlugin>("MedAllWidget") }
      : null;
  } catch {
    holder = null;
  }
  return holder;
}

/** Sends fresh times and the score to the widget. Returns false when this build has no widget. */
export async function refreshHomeWidget(userId: string | null): Promise<boolean> {
  const w = await widget();
  if (!w) return false;
  if (!userId) {
    await w.p.setData({ data: JSON.stringify(buildWidgetPayload({ signedIn: false, score: null, reminders: [], visits: [] })) });
    return true;
  }
  const [{ listReminders }, records, { fetchHomeVitals }, { wellnessScore }] = await Promise.all([
    import("./nativeHealth"), import("./patientRecords"), import("./homeVitals"), import("./healthScore"),
  ]);
  const [reminders, visitsResult, vitals] = await Promise.all([
    listReminders(),
    records.fetchPatientVisits(userId).catch(() => null),
    fetchHomeVitals(userId).catch(() => null),
  ]);
  // Offline or a failed read keeps what the widget already shows instead of blanking it.
  let previous: Partial<WidgetPayload> = {};
  const visitsFailed = !visitsResult || (visitsResult.failed > 0 && !visitsResult.visits.length);
  if (visitsFailed || !vitals) {
    try { previous = JSON.parse((await w.p.getData()).data || "{}") as Partial<WidgetPayload>; } catch { previous = {}; }
    if (!previous.signedIn) previous = {};
  }
  const payload = buildWidgetPayload({
    signedIn: true,
    score: vitals ? wellnessScore(vitals) : previous.score ?? null,
    reminders,
    visits: visitsFailed
      ? (previous.appts ?? []).map((t) => new Date(t))
      : visitsResult.visits.filter(records.isVisitOpen).map(records.visitDate),
  });
  await w.p.setData({ data: JSON.stringify(payload) });
  return true;
}

/** Doses marked as taken today, from the store the widget's "Ichdim" button writes; null without widget support. */
export async function getTakenToday(): Promise<Set<string> | null> {
  const w = await widget();
  if (!w) return null;
  try {
    const keys = JSON.parse((await w.p.getTaken()).keys || "[]");
    return new Set(Array.isArray(keys) ? keys.filter((k): k is string => typeof k === "string") : []);
  } catch {
    return new Set();
  }
}

export async function setDoseTaken(key: string, taken: boolean): Promise<void> {
  const w = await widget();
  if (w) await w.p.setTaken({ key, taken });
}

export async function widgetStatus(): Promise<{ placed: boolean; canPin: boolean } | null> {
  const w = await widget();
  if (!w) return null;
  try { return await w.p.status(); } catch { return null; }
}

/** Asks the launcher to place the widget; false when the launcher does not support it. */
export async function requestWidgetPin(): Promise<boolean> {
  const w = await widget();
  if (!w) return false;
  try { return (await w.p.requestPin()).started; } catch { return false; }
}

/** Call after reminders change so the widget does not wait for the next app start. */
export const requestWidgetRefresh = () => { window.dispatchEvent(new Event(REFRESH_EVENT)); };
export const onWidgetRefreshRequest = (cb: () => void) => {
  window.addEventListener(REFRESH_EVENT, cb);
  return () => window.removeEventListener(REFRESH_EVENT, cb);
};

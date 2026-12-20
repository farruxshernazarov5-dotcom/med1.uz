// Health Connect (Android) / Apple Health import via @capgo/capacitor-health.
// Native only; every call no-ops on web. Imported data goes to the user's own
// `health_records` rows — only the on/off preference lives in local storage.
import { Capacitor } from "@capacitor/core";
import { supabase } from "@/integrations/supabase/client";
import type { HealthDataType } from "@capgo/capacitor-health";
import { sessionsFromSamples } from "./sleepScore";

const READ: HealthDataType[] = ["heartRate", "oxygenSaturation", "sleep", "steps", "calories", "bloodPressure", "heartRateVariability"];
const PREF = "med1.healthAutoSync";
export const SOURCE = "health_connect";

// Wrapped so the plugin proxy is never a Promise resolution value (Android `.then()` crash).
const plugin = async () => ({ p: (await import("@capgo/capacitor-health")).Health });

export const healthStoreName = () => (Capacitor.getPlatform() === "ios" ? "Apple Health" : "Health Connect");
export const healthSupportedPlatform = () => Capacitor.isNativePlatform();
export const isAutoSyncOn = () => localStorage.getItem(PREF) === "1";
export const setAutoSync = (on: boolean) => (on ? localStorage.setItem(PREF, "1") : localStorage.removeItem(PREF));

export type HealthStatus = "unsupported" | "not_installed" | "available";

export async function healthStatus(): Promise<HealthStatus> {
  if (!Capacitor.isNativePlatform()) return "unsupported";
  try {
    const { p } = await plugin();
    const r: any = await p.isAvailable();
    return r.available ? "available" : "not_installed";
  } catch { return "unsupported"; }
}

/** Opens the Health Connect permission sheet. Returns the granted types. */
export async function requestHealthAccess(): Promise<HealthDataType[]> {
  const { p } = await plugin();
  (await import("@/lib/resumeHome")).beginExternalFlow();
  const s = await p.requestAuthorization({ read: READ });
  return s.readAuthorized ?? [];
}

export async function openHealthSettings() {
  try { const { p } = await plugin(); (await import("@/lib/resumeHome")).beginExternalFlow(); await (p as any).openHealthConnectSettings?.(); } catch { /* ignore */ }
}

export type HealthDiagnostics = {
  platform: string;
  pluginLoaded: boolean;
  status: HealthStatus;
  granted: string[];
  detail?: string;
};

/** Detailed probe used by the Vital AI wearables panel to explain why a watch is not syncing. */
export async function healthDiagnostics(): Promise<HealthDiagnostics> {
  const platform = Capacitor.getPlatform();
  const base: HealthDiagnostics = { platform, pluginLoaded: false, status: "unsupported", granted: [] };
  if (!Capacitor.isNativePlatform()) return { ...base, detail: "web" };
  try {
    const { p } = await plugin();
    base.pluginLoaded = true;
    const r: any = await p.isAvailable();
    base.status = r?.available ? "available" : "not_installed";
    if (base.status === "available") {
      try {
        const auth: any = await (p as any).checkAuthorization?.({ read: READ });
        base.granted = auth?.readAuthorized ?? [];
      } catch { base.detail = "authorization_check_failed"; }
    }
  } catch (e: any) {
    base.detail = e?.message?.slice?.(0, 120) ?? "plugin_error";
  }
  return base;
}

type Row = { user_id: string; record_type: string; value: Record<string, unknown>; recorded_at: string };

async function lastImport(userId: string, type: string): Promise<Date> {
  const { data, error } = await supabase.from("health_records").select("recorded_at")
    .eq("user_id", userId).eq("record_type", type).eq("value->>source", SOURCE)
    .order("recorded_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error("read_failed");
  const fallback = new Date(Date.now() - 7 * 864e5);
  return data?.recorded_at ? new Date(new Date(data.recorded_at).getTime() + 1000) : fallback;
}

export type SyncResult = { imported: number; /** Nights found in this import; 0 with "sleep" absent from `failed` means the store holds no new sleep. */ sleepFound: number; latest: { bpm?: number; spo2?: number; sleepHours?: number; steps?: number; calories?: number; hrv?: number; systolic?: number; diastolic?: number }; failed: string[] };

/** Imports new samples since the previous import (first run: last 7 days). */
const imports = new Map<string, Promise<SyncResult>>();
export function syncHealthData(userId: string): Promise<SyncResult> {
  if (!Capacitor.isNativePlatform()) return Promise.resolve({ imported: 0, sleepFound: 0, latest: {}, failed: ["unsupported"] });
  const running = imports.get(userId);
  if (running) return running;
  const task = importHealthData(userId).finally(() => imports.delete(userId));
  imports.set(userId, task);
  return task;
}
async function importHealthData(userId: string): Promise<SyncResult> {
  const { p } = await plugin();
  const end = new Date().toISOString();
  const rows: Row[] = [];
  const latest: SyncResult["latest"] = {};
  // One denied/unavailable data type must not abort the whole import.
  const failed: string[] = [];
  let sleepFound = 0;
  // Daily totals are re-read for the last 7 local calendar days and replace the stored ones,
  // so a growing day is never stored twice and a day always starts at local midnight.
  const dayStart = new Date(); dayStart.setHours(0, 0, 0, 0); dayStart.setDate(dayStart.getDate() - 6);
  const replaced: string[] = [];
  const sleepStart = new Date(Date.now() - 14 * 864e5);

  // Heart rate: hourly averages keep the history readable instead of thousands of beats.
  try {
    // Whole clock hours only: the next unread hour, never the hour still in progress.
    const hrFrom = new Date(Math.ceil((await lastImport(userId, "vital_pulse")).getTime() / 3600e3) * 3600e3);
    const hr = await p.queryAggregated({ dataType: "heartRate", startDate: hrFrom.toISOString(), endDate: end, bucket: "hour", aggregation: ["average", "min", "max"] });
    for (const s of hr.samples ?? []) {
      const avg = Math.round(s.values?.average ?? s.value);
      if (!avg) continue;
      latest.bpm = avg;
      if (new Date(s.startDate).getTime() + 3600e3 > Date.now()) continue;
      rows.push({ user_id: userId, record_type: "vital_pulse", recorded_at: s.startDate,
        value: { pulse: avg, min: s.values?.min, max: s.values?.max, source: SOURCE } });
      latest.bpm = avg;
    }
  } catch { failed.push("heartRate"); }

  try {
    const spFrom = await lastImport(userId, "vital_spo2");
    const sp = await p.readSamples({ dataType: "oxygenSaturation", startDate: spFrom.toISOString(), endDate: end, limit: 200, ascending: true });
    for (const s of sp.samples ?? []) {
      const v = Math.round(s.value <= 1 ? s.value * 100 : s.value);
      rows.push({ user_id: userId, record_type: "vital_spo2", recorded_at: s.startDate, value: { spo2: v, source: SOURCE, device: s.sourceName } });
      latest.spo2 = v;
    }
  } catch { failed.push("oxygenSaturation"); }

  try {
    const bpFrom = await lastImport(userId, "vital_bp");
    const bp = await p.readSamples({ dataType: "bloodPressure", startDate: bpFrom.toISOString(), endDate: end, limit: 100, ascending: true });
    for (const s of bp.samples ?? []) {
      const systolic = Math.round(s.systolic ?? 0), diastolic = Math.round(s.diastolic ?? 0);
      if (!systolic || !diastolic) continue;
      rows.push({ user_id: userId, record_type: "vital_bp", recorded_at: s.startDate, value: { systolic, diastolic, source: SOURCE, device: s.sourceName } });
      latest.systolic = systolic; latest.diastolic = diastolic;
    }
  } catch { failed.push("bloodPressure"); }

  try {
    const hrvFrom = await lastImport(userId, "vital_hrv");
    const hrv = await p.readSamples({ dataType: "heartRateVariability", startDate: hrvFrom.toISOString(), endDate: end, limit: 100, ascending: true });
    for (const s of hrv.samples ?? []) {
      const rmssd = Math.round(s.value);
      if (!rmssd) continue;
      rows.push({ user_id: userId, record_type: "vital_hrv", recorded_at: s.startDate, value: { rmssd, source: SOURCE, device: s.sourceName } });
      latest.hrv = rmssd;
    }
  } catch { failed.push("heartRateVariability"); }

  for (const [dataType, recordType, key] of [["steps", "activity_steps", "steps"], ["calories", "activity_calories", "calories"]] as const) {
    try {
      const r = await p.queryAggregated({ dataType, startDate: dayStart.toISOString(), endDate: end, bucket: "day", aggregation: "sum" });
      const days = (r.samples ?? []).map((s: any) => ({ at: s.startDate as string, v: Math.round(s.values?.sum ?? s.value) })).filter((d) => d.v > 0);
      if (!days.length) continue;
      replaced.push(recordType);
      for (const d of days) rows.push({ user_id: userId, record_type: recordType, recorded_at: d.at, value: { [key]: d.v, source: SOURCE } });
      latest[key] = days[days.length - 1].v;
    } catch { failed.push(dataType); }
  }

  try {
    // Re-read the recent window: watches may add stages after the first morning sync.
    const slFrom = sleepStart;
    const sl = await p.readSamples({ dataType: "sleep", startDate: slFrom.toISOString(), endDate: end, limit: 1000, ascending: true });
    if ((sl.samples ?? []).length >= 1000) throw new Error("sleep_window_incomplete");
    const fresh = (sl.samples ?? []).filter((s: any) => new Date(s.startDate).getTime() >= slFrom.getTime() && new Date(s.endDate).getTime() <= Date.now());
    if (fresh.length) replaced.push("sleep_session");
    for (const s of sessionsFromSamples(fresh as any)) {
      const hours = Math.round((s.asleepMin / 60) * 10) / 10;
      if (hours < 0.5) continue;
      const value: Record<string, unknown> = { hours, asleepMin: s.asleepMin, start: s.start, end: s.end, source: SOURCE, device: s.device };
      // Time in bed and stage minutes are stored only when the watch really reported them.
      if (s.inBedMin) value.inBedMin = s.inBedMin;
      if (s.stages) Object.assign(value, s.stages);
      // Night recovery: pulse during sleep against the 12 hours before it. Skipped when either is missing.
      if (s.asleepMin >= 180) {
        try {
          const avg = async (from: string, to: string) => {
            const r = await p.queryAggregated({ dataType: "heartRate", startDate: from, endDate: to, bucket: "hour", aggregation: "average" });
            const values = (r.samples ?? []).map((x: any) => Number(x.values?.average ?? x.value)).filter((n: number) => n > 0);
            return values.length ? Math.round(values.reduce((a: number, n: number) => a + n, 0) / values.length) : 0;
          };
          const nightPulse = await avg(s.start, s.end);
          const dayPulse = await avg(new Date(new Date(s.start).getTime() - 12 * 3600e3).toISOString(), s.start);
          if (nightPulse && dayPulse) Object.assign(value, { nightPulse, dayPulse });
        } catch { /* heart rate not shared */ }
      }
      rows.push({ user_id: userId, record_type: "sleep_session", recorded_at: s.start, value });
      latest.sleepHours = hours;
      sleepFound++;
    }
  } catch { failed.push("sleep"); }

  const { data: imported, error } = await supabase.rpc("save_health_import", {
    p_rows: rows.map(({ record_type, recorded_at, value }) => ({ record_type, recorded_at, value })) as any,
    p_replace_types: replaced, p_day_start: dayStart.toISOString(), p_sleep_start: sleepStart.toISOString(),
  });
  if (error) throw new Error("save_failed");
  return { imported: imported ?? 0, sleepFound, latest, failed };
}

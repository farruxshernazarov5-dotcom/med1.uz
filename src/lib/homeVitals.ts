import { supabase } from "@/integrations/supabase/client";
import { nightsFromRecords } from "@/lib/vitals/sleepScore";
import type { HomeVitals } from "@/components/mobile/home/HealthMetricsGrid";

// Local calendar day: daily totals are stored at local midnight.
const day = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const isToday = (iso: string) => day(new Date(iso)) === day(new Date());

/** Latest value of each home-screen health metric from the last 7 days; null when the read failed. */
export async function fetchHomeVitals(userId: string): Promise<HomeVitals | null> {
  const since = new Date(Date.now() - 7 * 864e5).toISOString();
  // Sleep is read on its own: frequent pulse/SpO₂ rows would otherwise push last night out of the limit.
  const base = () => supabase.from("health_records").select("record_type,recorded_at,value").eq("user_id", userId).gte("recorded_at", since).order("recorded_at", { ascending: false });
  const [{ data, error }, { data: sleepRows, error: sleepError }] = await Promise.all([
    base().in("record_type", ["vital_pulse", "activity_steps", "vital_spo2", "vital_bp", "blood_pressure", "vital_hrv", "activity_calories"]).limit(200),
    base().eq("record_type", "sleep_session").limit(30),
  ]);
  if (error && sleepError) return null;
  const out: HomeVitals = {};
  const night = nightsFromRecords(sleepRows ?? [])[0];
  if (night) { out.sleepScore = night.score; out.sleepHours = Math.round((night.asleepMin / 60) * 10) / 10; }
  for (const r of data ?? []) {
    const val = r.value as Record<string, number>;
    if (r.record_type === "vital_pulse" && out.pulse == null) out.pulse = Number(val.pulse);
    if (r.record_type === "vital_pulse" && out.hrv == null && Number(val.rmssd) > 0) out.hrv = Number(val.rmssd);
    if (r.record_type === "vital_spo2" && out.spo2 == null) out.spo2 = Number(val.spo2);
    if (["vital_bp", "blood_pressure"].includes(r.record_type) && out.bloodPressure == null && Number(val.systolic) > 0 && Number(val.diastolic) > 0) out.bloodPressure = `${Math.round(Number(val.systolic))}/${Math.round(Number(val.diastolic))}`;
    if (r.record_type === "vital_hrv" && out.hrv == null) out.hrv = Number(val.rmssd ?? val.hrv);
    if (r.record_type === "activity_calories" && out.calories == null && isToday(r.recorded_at)) out.calories = Number(val.calories);
    if (r.record_type === "activity_steps" && out.steps == null && isToday(r.recorded_at)) out.steps = Number(val.steps);
  }
  return out;
}

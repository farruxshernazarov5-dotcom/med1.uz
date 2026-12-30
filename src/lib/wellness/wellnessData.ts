import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { listReminders } from "@/lib/nativeHealth";
import { loadHomeLocation } from "@/lib/homeLocation";
import { fetchHealthWeather, type HealthWeather } from "@/lib/healthWeather";
import { dayKey, parseLog, sum, type MealItem, type MealType } from "./nutrition";
import { baseNo, suggestDietTable, tableCode, type DietReason, type LabValue } from "./dietTable";
import { ageFrom, sportPlan } from "./sportPlan";

const LOG_TYPES = ["nutrition_meal", "nutrition_water", "workout_session"];
const LOG_DAYS = 30;
const r1 = (v: number) => Math.round(v * 10) / 10;

/** Meals, water and workouts of the last 30 days; one cache for the home block and every diary page. */
export function useWellnessLog() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["wellness-log", user?.id], enabled: !!user, staleTime: 30_000,
    queryFn: async () => {
      const since = new Date(); since.setHours(0, 0, 0, 0); since.setDate(since.getDate() - (LOG_DAYS - 1));
      const { data, error } = await supabase.from("health_records").select("id,record_type,recorded_at,value").eq("user_id", user!.id).in("record_type", LOG_TYPES).gte("recorded_at", since.toISOString()).order("recorded_at").limit(1000);
      if (error) throw error;
      return parseLog(data ?? []);
    },
  });
}

export type BodyRow = { id: string; log_date: string; weight_kg: number | null; glucose: number | null; systolic: number | null; diastolic: number | null };
/** The person's own weight, glucose and pressure entries (not family members') of the last 90 days. */
export function useBodyLog() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["wellness-body", user?.id], enabled: !!user, staleTime: 30_000,
    queryFn: async () => {
      const since = new Date(); since.setDate(since.getDate() - 90);
      const { data, error } = await supabase.from("patient_health_logs").select("id,log_date,weight_kg,glucose,systolic,diastolic").eq("user_id", user!.id).is("family_member_id", null).gte("log_date", dayKey(since)).order("log_date").order("created_at").limit(500);
      if (error) throw error;
      return (data ?? []) as BodyRow[];
    },
  });
}
export const latestOf = (rows: BodyRow[] | undefined, key: "weight_kg" | "glucose" | "systolic") => [...(rows ?? [])].reverse().find((r) => r[key] != null) ?? null;

export type DietPlan = { id: string; table_no: number; table_code: string | null; source: string; reasons: DietReason[]; status: "suggested" | "pending_doctor" | "confirmed" | "declined"; doctor_name: string | null; doctor_note: string | null; requested_at: string | null; reviewed_at: string | null; created_at: string };

/** Analyses, diagnoses, age and medicines the recommendations rely on; each source may be empty. */
export function useMedicalContext() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["wellness-medical", user?.id], enabled: !!user, staleTime: 5 * 60_000,
    queryFn: async () => {
      const uid = user!.id;
      const [labs, diag, profile, rx, reminders] = await Promise.all([
        supabase.from("health_records").select("record_type,recorded_at,value").eq("user_id", uid).like("record_type", "lab\\_%").order("recorded_at", { ascending: false }).limit(300),
        supabase.from("medical_records").select("title,description").eq("user_id", uid).eq("record_type", "diagnosis").limit(50),
        supabase.from("profiles").select("date_of_birth").eq("user_id", uid).maybeSingle(),
        supabase.from("doctor_prescriptions").select("medications").eq("patient_id", uid).order("created_at", { ascending: false }).limit(5),
        listReminders().catch(() => []),
      ]);
      const labValues: LabValue[] = (labs.data ?? []).flatMap((row) => {
        const v = row.value as { numericValue?: number; unit?: string } | null;
        return Number.isFinite(Number(v?.numericValue)) ? [{ name: row.record_type.slice(4).replace(/_/g, " "), value: Number(v!.numericValue), unit: String(v?.unit ?? ""), date: row.recorded_at.slice(0, 10) }] : [];
      });
      const meds = [
        ...reminders.filter((r) => r.kind === "med").map((r) => r.title.replace(/^💊\s*/, "")),
        ...(rx.data ?? []).flatMap((p) => (Array.isArray(p.medications) ? p.medications.map((m) => (typeof m === "string" ? m : String((m as { name?: string })?.name ?? ""))) : [])),
      ].filter(Boolean);
      return {
        labs: labValues, labsFailed: !!labs.error,
        diagnoses: (diag.data ?? []).map((d) => `${d.title ?? ""} ${d.description ?? ""}`.trim()).filter(Boolean),
        age: ageFrom(profile.data?.date_of_birth), meds,
      };
    },
  });
}

/** The diet table in force: the person's saved plan, otherwise the current suggestion from their analyses. */
export function useDiet() {
  const { user } = useAuth();
  const medical = useMedicalContext();
  const body = useBodyLog();
  const plan = useQuery({
    queryKey: ["wellness-diet", user?.id], enabled: !!user, staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("diet_plans").select("id,table_no,table_code,source,reasons,status,doctor_name,doctor_note,requested_at,reviewed_at,created_at").eq("user_id", user!.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (error) throw error;
      return data as unknown as DietPlan | null;
    },
  });
  const pressure = latestOf(body.data, "systolic");
  const suggestion = useMemo(() => (medical.data ? suggestDietTable({ labs: medical.data.labs, diagnoses: medical.data.diagnoses, systolic: pressure?.systolic, diastolic: pressure?.diastolic }) : null), [medical.data, pressure?.systolic, pressure?.diastolic]);
  /** Variant code in force ("9", "5p"); `tableNo` is its base number, which may be 0. */
  const code = plan.data ? tableCode(plan.data.table_code ?? plan.data.table_no) : tableCode(suggestion?.tableNo);
  const tableNo = baseNo(code);
  const conditions = [...new Set([...(tableNo != null ? [tableNo] : []), ...(suggestion ? [suggestion.tableNo, ...suggestion.also] : [])])];
  return { plan: plan.data ?? null, suggestion, code, tableNo, conditions, isLoading: !!user && (plan.isLoading || medical.isLoading), error: plan.error, refetch: plan.refetch };
}

/** Weather and air quality for the place chosen on the home screen. */
export function useHereWeather() {
  const loc = loadHomeLocation();
  return useQuery({ queryKey: ["wellness-weather", loc.lat, loc.lng], staleTime: 10 * 60_000, retry: 1, queryFn: () => fetchHealthWeather(loc.lat, loc.lng) });
}

export function useSportPlan(weather: HealthWeather | null | undefined) {
  const medical = useMedicalContext();
  const { conditions } = useDiet();
  const key = conditions.join(",");
  return useMemo(() => sportPlan({ aqi: weather?.aqi, tempC: weather?.temp, weatherCode: weather?.weatherCode, age: medical.data?.age, meds: medical.data?.meds ?? [], conditions }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [weather?.aqi, weather?.temp, weather?.weatherCode, medical.data, key]);
}

export function useWellnessActions() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const uid = () => { if (!user) throw new Error("Avval hisobga kiring"); return user.id; };
  const insert = async (record_type: string, value: Record<string, unknown>) => {
    const { error } = await supabase.from("health_records").insert({ user_id: uid(), record_type, recorded_at: new Date().toISOString(), value: value as never });
    if (error) throw error;
    await qc.invalidateQueries({ queryKey: ["wellness-log"] });
  };
  return {
    addMeal: (meal: MealType, items: MealItem[], source: string) => {
      const t = sum(items);
      return insert("nutrition_meal", { meal, source, name: items.map((i) => i.name).join(", ").slice(0, 120), kcal: Math.round(t.kcal), protein: r1(t.protein), fat: r1(t.fat), carbs: r1(t.carbs), sugar: r1(t.sugar), salt: r1(t.salt),
        items: items.map((i) => ({ name: i.name, portion: i.portion, kcal: Math.round(i.kcal), protein: r1(i.protein), fat: r1(i.fat), carbs: r1(i.carbs), sugar: r1(i.sugar), salt: r1(i.salt) })) });
    },
    addWater: (ml: number) => insert("nutrition_water", { ml }),
    saveWorkout: (value: Record<string, unknown>) => insert("workout_session", value),
    remove: async (id: string) => {
      const { error } = await supabase.from("health_records").delete().eq("id", id).eq("user_id", uid());
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["wellness-log"] });
    },
    addBody: async (fields: { weight_kg?: number; glucose?: number }) => {
      const { error } = await supabase.from("patient_health_logs").insert({ user_id: uid(), log_date: dayKey(new Date()), ...fields });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["wellness-body"] });
    },
    setBirthDate: async (date: string) => {
      const { error } = await supabase.from("profiles").update({ date_of_birth: date }).eq("user_id", uid());
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["wellness-medical"] });
    },
    savePlan: async (table: string | number, source: "ai" | "manual", reasons: DietReason[]) => {
      const code = tableCode(table);
      if (!code) throw new Error("Parhez stoli topilmadi");
      const { data, error } = await supabase.from("diet_plans").insert({ user_id: uid(), table_no: baseNo(code)!, table_code: code, source, reasons: reasons as never }).select("id").single();
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["wellness-diet"] });
      return data.id as string;
    },
    askDoctor: async (planId: string, doctorId: string) => {
      const { error } = await supabase.rpc("request_diet_confirmation", { p_plan: planId, p_doctor: doctorId });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["wellness-diet"] });
    },
  };
}

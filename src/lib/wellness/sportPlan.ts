export type SportInput = { aqi?: number | null; tempC?: number | null; weatherCode?: number | null; age?: number | null; meds: string[]; conditions: number[] };
export type Factor = { id: "aqi" | "weather" | "age" | "med"; title: string; value: string; note: string; tone: "bad" | "cool" | "calm" | "gold" | "ok" };
export type Exercise = { id: string; name: string; minutes: number | null; tone: "ok" | "warn" | "bad"; badge: string; met: number };
export type SportPlan = { minutes: number; title: string; indoor: boolean; headline: string; factors: Factor[]; zone: { low: number; high: number } | null; maxPulse: number | null; zoneNote: string; exercises: Exercise[] };

const BETA_BLOCKERS = ["bisoprolol", "metoprolol", "atenolol", "nebivolol", "karvedilol", "carvedilol", "propranolol", "betaksolol", "konkor", "concor", "egilok", "betalok", "nebilet", "anaprilin", "koronal", "бисопролол", "метопролол", "конкор"];
/** Name of a pulse-slowing medicine found in the list, as the person wrote it. */
export function findBetaBlocker(meds: string[]): string | null {
  for (const med of meds) { const hit = BETA_BLOCKERS.find((b) => med.toLowerCase().includes(b)); if (hit) return hit[0].toUpperCase() + hit.slice(1); }
  return null;
}
const round5 = (v: number) => Math.round(v / 5) * 5;
const WET = (code?: number | null) => code != null && ((code >= 51 && code <= 67) || (code >= 71 && code <= 86) || code >= 95);

/** Today's safe activity: air quality and weather decide where, age and medicines decide how hard. */
export function sportPlan(i: SportInput): SportPlan {
  const beta = findBetaBlocker(i.meds);
  const heart = i.conditions.includes(10);
  const chronic = i.conditions.length > 0;
  const age = i.age && i.age >= 14 && i.age <= 100 ? Math.floor(i.age) : null;
  const maxPulse = age ? 220 - age : null;
  const zone = maxPulse ? { low: round5(maxPulse * (beta ? 0.5 : 0.55)), high: round5(maxPulse * (beta ? 0.65 : 0.7)) } : null;
  const dirtyAir = (i.aqi ?? 0) > 150 || ((i.aqi ?? 0) > 100 && (chronic || (age ?? 0) >= 60));
  const ice = i.tempC != null && i.tempC <= 0;
  const heat = i.tempC != null && i.tempC >= 35;
  const wet = WET(i.weatherCode);
  const indoor = dirtyAir || ice || heat || wet;
  const minutes = (age ?? 0) >= 65 ? 20 : heart || beta || (age ?? 0) >= 50 ? 25 : 30;
  const why = dirtyAir ? "AQI" : ice || heat || wet ? "ob-havo" : "";

  const factors: Factor[] = [];
  if (i.aqi != null) factors.push({ id: "aqi", title: `AQI · ${i.aqi > 150 ? "Zararli" : i.aqi > 100 ? "Sezgirlar uchun zararli" : i.aqi > 50 ? "O‘rtacha" : "Toza"}`, value: String(Math.round(i.aqi)), note: dirtyAir ? "tashqarida mashq qilmang" : i.aqi > 50 ? "yengil mashq mumkin" : "tashqarida mashq mumkin", tone: dirtyAir ? "bad" : "ok" });
  if (i.tempC != null) factors.push({ id: "weather", title: `Ob-havo · ${ice ? "muz" : heat ? "jazirama" : wet ? "yog‘ingarchilik" : "qulay"}`, value: `${i.tempC < 0 ? "−" : i.tempC > 0 ? "+" : ""}${Math.abs(Math.round(i.tempC))}°`, note: ice ? "sirpanish xavfi" : heat ? "issiq urishi xavfi" : wet ? "yo‘l sirpanchiq" : "sayr uchun mos", tone: "cool" });
  factors.push(age ? { id: "age", title: "Yosh", value: String(age), note: `maks. puls ${maxPulse}`, tone: "calm" } : { id: "age", title: "Yosh", value: "—", note: "tug‘ilgan sanani kiriting", tone: "calm" });
  factors.push(beta ? { id: "med", title: "Dori", value: beta, note: "puls sekin ko‘tariladi — his qilishga tayaning", tone: "gold" } : { id: "med", title: "Dori", value: i.meds.length ? `${i.meds.length} ta` : "—", note: i.meds.length ? "pulsga ta’sir qiluvchi dori topilmadi" : "dori eslatmalari kiritilmagan", tone: "gold" });

  const walk = indoor ? "Uyda tez yurish" : "Tez yurish";
  const careful = chronic || !!beta || (age ?? 0) >= 50;
  const exercises: Exercise[] = [
    { id: "walk", name: walk, minutes, tone: "ok", badge: "Mos", met: indoor ? 3.5 : 4.3 },
    { id: "stretch", name: "Cho‘zilish", minutes: 10, tone: "ok", badge: "Mos", met: 2.3 },
    indoor ? { id: "run", name: "Yugurish", minutes: null, tone: "bad", badge: `Bugun tavsiya etilmaydi · ${why}`, met: 8 }
      : careful ? { id: "run", name: "Yugurish", minutes: null, tone: "warn", badge: "Shifokor bilan", met: 8 } : { id: "run", name: "Yengil yugurish", minutes: 15, tone: "ok", badge: "Mos", met: 7 },
    careful ? { id: "strength", name: "Og‘ir kuch mashqi", minutes: null, tone: "warn", badge: "Shifokor bilan", met: 5 } : { id: "strength", name: "Kuch mashqi", minutes: 15, tone: "ok", badge: "Mos", met: 5 },
  ];
  const zoneNote = !zone ? "Yoshingiz ma’lum bo‘lsa, xavfsiz puls zonasi hisoblanadi" : beta ? `${heart ? "Gipertoniya va beta-bloker" : "Beta-bloker"} bo‘yicha` : heart ? "Gipertoniya bo‘yicha, o‘rtacha yuklama" : "O‘rtacha yuklama: maksimal pulsning 55–70%";
  return {
    minutes, indoor, title: indoor ? "Uyda yurish mashqi" : "Ochiq havoda tez yurish",
    headline: dirtyAir ? `AQI ${Math.round(i.aqi!)} — bugun uyda` : ice ? "Muz — bugun uyda" : heat ? "Jazirama — bugun uyda" : wet ? "Yog‘ingarchilik — bugun uyda" : "Bugun tashqarida sayr",
    factors, zone, maxPulse, zoneNote, exercises,
  };
}

export type PulseState = { tone: "idle" | "low" | "ok" | "near" | "high"; text: string };
export function pulseState(bpm: number | null, zone: { low: number; high: number } | null): PulseState {
  if (!bpm) return { tone: "idle", text: "Puls manbai ulanmagan — nafasingiz bo‘yicha boring: gaplasha oladigan tezlik xavfsiz" };
  if (!zone) return { tone: "ok", text: "Gaplasha oladigan tezlikda davom eting" };
  if (bpm > zone.high) return { tone: "high", text: `Puls ${zone.high} dan oshdi — to‘xtab, nafasni rostlang` };
  if (bpm >= zone.high - 5) return { tone: "near", text: `Puls ${zone.high} ga yaqinlashdi — tezlikni pasaytiring` };
  if (bpm < zone.low) return { tone: "low", text: "Puls zonadan past — xohlasangiz biroz tezlashing" };
  return { tone: "ok", text: "Xavfsiz zonadasiz" };
}
/** Energy estimate from MET; 70 kg is assumed when the weight is unknown. */
export const estimateKcal = (met: number, seconds: number, weightKg?: number | null) => Math.round((met * 3.5 * (weightKg && weightKg > 25 ? weightKg : 70) / 200) * (seconds / 60));
export const ageFrom = (birth?: string | null, now = new Date()) => { if (!birth) return null; const b = new Date(birth); if (Number.isNaN(+b)) return null; let a = now.getFullYear() - b.getFullYear(); if (now.getMonth() < b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() < b.getDate())) a--; return a; };

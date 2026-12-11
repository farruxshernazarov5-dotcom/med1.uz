/** Health weather: Open-Meteo (temp, UV, AQI) + NOAA SWPC planetary Kp. Free, keyless. */
export type HealthWeather = { temp?: number; uv?: number; aqi?: number; kp?: number };

export function aqiLevel(aqi: number): { label: string; tone: "good" | "warn" | "bad" } {
  if (aqi <= 50) return { label: "toza havo", tone: "good" };
  if (aqi <= 100) return { label: "o‘rtacha", tone: "warn" };
  return { label: "zararli", tone: "bad" };
}
export function kpLevel(kp: number): { label: string; tone: "good" | "warn" | "bad" } {
  if (kp < 4) return { label: "tinch", tone: "good" };
  if (kp < 5) return { label: "faol", tone: "warn" };
  return { label: "magnit bo‘roni", tone: "bad" };
}

export async function fetchHealthWeather(lat: number, lng: number): Promise<HealthWeather> {
  const q = `latitude=${lat.toFixed(3)}&longitude=${lng.toFixed(3)}`;
  const [w, a, k] = await Promise.allSettled([
    fetch(`https://api.open-meteo.com/v1/forecast?${q}&current=temperature_2m,uv_index&timezone=auto`).then((r) => r.json()),
    fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&current=us_aqi`).then((r) => r.json()),
    fetch("https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json").then((r) => r.json()),
  ]);
  const out: HealthWeather = {};
  if (w.status === "fulfilled") { out.temp = w.value?.current?.temperature_2m; out.uv = w.value?.current?.uv_index; }
  if (a.status === "fulfilled") out.aqi = a.value?.current?.us_aqi;
  if (k.status === "fulfilled" && Array.isArray(k.value) && k.value.length > 1) {
    const last = k.value[k.value.length - 1];
    const kp = Number(Array.isArray(last) ? last[1] : last?.Kp ?? last?.kp_index);
    if (Number.isFinite(kp)) out.kp = Math.round(kp);
  }
  return out;
}

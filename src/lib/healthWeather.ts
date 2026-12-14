/** Health weather: keyless Open-Meteo forecasts/air quality + NOAA SWPC planetary Kp. */
export type WeatherHour = {
  time: string;
  temp: number;
  weatherCode: number;
  uv?: number;
  precipitationProbability?: number;
};
export type WeatherDay = {
  date: string;
  min: number;
  max: number;
  weatherCode: number;
  sunrise?: string;
  sunset?: string;
  uvMax?: number;
};
export type KpPoint = { time: string; kp: number; observed: boolean };
export type HealthWeather = {
  temp?: number;
  apparentTemp?: number;
  uv?: number;
  aqi?: number;
  kp?: number;
  humidity?: number;
  pressure?: number;
  windSpeed?: number;
  windGust?: number;
  weatherCode?: number;
  currentTime?: string;
  pm25?: number;
  pm10?: number;
  ozone?: number;
  nitrogenDioxide?: number;
  hourly: WeatherHour[];
  daily: WeatherDay[];
  kpForecast: KpPoint[];
};

export const emptyHealthWeather = (): HealthWeather => ({ hourly: [], daily: [], kpForecast: [] });

const number = (value: unknown): number | undefined => {
  const parsed = Number(value);
  return value != null && value !== "" && Number.isFinite(parsed) ? parsed : undefined;
};

export function aqiLevel(aqi: number): { label: string; tone: "good" | "warn" | "bad" } {
  if (aqi <= 50) return { label: "toza havo", tone: "good" };
  if (aqi <= 100) return { label: "o‘rtacha", tone: "warn" };
  if (aqi <= 150) return { label: "sezgir guruhlar uchun zararli", tone: "bad" };
  if (aqi <= 200) return { label: "zararli", tone: "bad" };
  if (aqi <= 300) return { label: "juda zararli", tone: "bad" };
  return { label: "xavfli", tone: "bad" };
}

export function kpLevel(kp: number): { label: string; tone: "good" | "warn" | "bad" } {
  if (kp < 4) return { label: "tinch", tone: "good" };
  if (kp < 5) return { label: "faol", tone: "warn" };
  return { label: "magnit bo‘roni", tone: "bad" };
}

export function uvLevel(uv: number): string {
  if (uv < 3) return "past";
  if (uv < 6) return "o‘rtacha";
  if (uv < 8) return "yuqori";
  if (uv < 11) return "juda yuqori";
  return "ekstremal";
}

export type WeatherAdvice = {
  metric: "weather" | "aqi" | "kp";
  title: string;
  text: string;
};

/** Every abnormal current indicator gets advice; higher-priority alerts never hide the rest. */
export function healthWeatherAdvice(weather: HealthWeather): WeatherAdvice[] {
  const advice: WeatherAdvice[] = [];
  if (weather.temp != null && weather.temp <= 0) advice.push({ metric: "weather", title: "Sovuqdan himoyalaning", text: "Issiq kiyining, shamol va namkiyadan saqlaning. Yurak yoki nafas kasalligida tashqarida uzoq qolmang." });
  else if (weather.temp != null && weather.temp >= 30) advice.push({ metric: "weather", title: "Issiqda suyuqlik va soyani tanlang", text: "Suv iching, 11:00–16:00 da uzoq jismoniy yuklamani kamaytiring. Bosh aylanishi yoki holsizlik kuchaysa salqin joyga o‘ting." });
  if (weather.uv != null && weather.uv >= 3) advice.push({ metric: "weather", title: `UV himoyasi kerak · ${weather.uv.toFixed(1)}`, text: "Quyoshdan himoyalovchi kiyim, shlyapa va kremdan foydalaning; UV yuqori bo‘lsa tush paytidagi bevosita quyoshni qisqartiring." });
  if (weather.aqi != null && weather.aqi > 50) advice.push({ metric: "aqi", title: `Havo sifati pasaygan · AQI ${Math.round(weather.aqi)}`, text: weather.aqi > 100 ? "Tashqaridagi uzoq va og‘ir faollikni kamaytiring. Astma yoki allergiyada shifokor tavsiya qilgan dorilarni yoningizda saqlang." : "Sezgir odamlar uzoq va og‘ir tashqi faollikni qisqartirishi, xonani havo toza paytda shamollatishi mumkin." });
  if (weather.kp != null && weather.kp >= 4) advice.push({ metric: "kp", title: weather.kp >= 5 ? `Geomagnit bo‘ron · Kp ${weather.kp.toFixed(1)}` : `Magnit maydon faol · Kp ${weather.kp.toFixed(1)}`, text: "Meteosezgir bo‘lsangiz dam olish va uyqu rejimiga rioya qiling, holatingizni kuzating. Kuchli yoki yangi simptomlar bo‘lsa shifokorga murojaat qiling." });
  return advice;
}

export function weatherLabel(code?: number): string {
  if (code == null) return "Ob-havo ma’lumoti yo‘q";
  if (code === 0) return "Ochiq osmon";
  if ([1, 2].includes(code)) return "Qisman bulutli";
  if (code === 3) return "Bulutli";
  if ([45, 48].includes(code)) return "Tumanli";
  if ([51, 53, 55, 56, 57].includes(code)) return "Mayda yomg‘ir";
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "Yomg‘irli";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "Qorli";
  if ([95, 96, 99].includes(code)) return "Momaqaldiroq";
  return "O‘zgaruvchan ob-havo";
}

export function parseWeather(payload: any): Partial<HealthWeather> {
  const c = payload?.current ?? {};
  const h = payload?.hourly ?? {};
  const d = payload?.daily ?? {};
  const times: string[] = Array.isArray(h.time) ? h.time : [];
  const days: string[] = Array.isArray(d.time) ? d.time : [];
  return {
    temp: number(c.temperature_2m),
    apparentTemp: number(c.apparent_temperature),
    humidity: number(c.relative_humidity_2m),
    pressure: number(c.pressure_msl),
    windSpeed: number(c.wind_speed_10m),
    windGust: number(c.wind_gusts_10m),
    uv: number(c.uv_index),
    weatherCode: number(c.weather_code),
    currentTime: typeof c.time === "string" ? c.time : undefined,
    hourly: times.flatMap((time, i) => {
      const temp = number(h.temperature_2m?.[i]);
      const weatherCode = number(h.weather_code?.[i]);
      return temp == null || weatherCode == null ? [] : [{
        time,
        temp,
        weatherCode,
        uv: number(h.uv_index?.[i]),
        precipitationProbability: number(h.precipitation_probability?.[i]),
      }];
    }),
    daily: days.flatMap((date, i) => {
      const min = number(d.temperature_2m_min?.[i]);
      const max = number(d.temperature_2m_max?.[i]);
      const weatherCode = number(d.weather_code?.[i]);
      return min == null || max == null || weatherCode == null ? [] : [{
        date,
        min,
        max,
        weatherCode,
        sunrise: d.sunrise?.[i],
        sunset: d.sunset?.[i],
        uvMax: number(d.uv_index_max?.[i]),
      }];
    }),
  };
}

export function parseAirQuality(payload: any): Partial<HealthWeather> {
  const c = payload?.current ?? {};
  return {
    aqi: number(c.us_aqi),
    pm25: number(c.pm2_5),
    pm10: number(c.pm10),
    ozone: number(c.ozone),
    nitrogenDioxide: number(c.nitrogen_dioxide),
  };
}

export function parseKpForecast(payload: unknown): KpPoint[] {
  if (!Array.isArray(payload)) return [];
  return payload.flatMap((row) => {
    const time = row?.time_tag;
    const kp = number(row?.kp ?? row?.kp_index ?? row?.estimated_kp);
    return typeof time !== "string" || kp == null ? [] : [{
      time,
      kp,
      observed: row?.observed !== "predicted",
    }];
  }).sort((a, b) => a.time.localeCompare(b.time));
}

async function fetchJson(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Weather source returned ${response.status}`);
  return response.json();
}

export async function fetchHealthWeather(lat: number, lng: number): Promise<HealthWeather> {
  const q = `latitude=${lat.toFixed(3)}&longitude=${lng.toFixed(3)}`;
  const [weather, air, kp] = await Promise.allSettled([
    fetchJson(`https://api.open-meteo.com/v1/forecast?${q}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,pressure_msl,wind_speed_10m,wind_gusts_10m,uv_index&hourly=temperature_2m,weather_code,uv_index,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max&forecast_days=10&timezone=auto`),
    fetchJson(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&current=us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide&timezone=auto`),
    fetchJson("https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json"),
  ]);
  const out = emptyHealthWeather();
  if (weather.status === "fulfilled") Object.assign(out, parseWeather(weather.value));
  if (air.status === "fulfilled") Object.assign(out, parseAirQuality(air.value));
  if (kp.status === "fulfilled") {
    out.kpForecast = parseKpForecast(kp.value);
    out.kp = [...out.kpForecast].reverse().find((point) => point.observed)?.kp
      ?? out.kpForecast.at(-1)?.kp;
  }
  return out;
}

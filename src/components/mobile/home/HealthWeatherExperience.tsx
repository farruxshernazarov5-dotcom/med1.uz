import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowLeft, Cloud, CloudRain, CloudSun, Droplets, ExternalLink, Gauge,
  Info, Magnet, MapPin, Snowflake, Sun, Wind,
} from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { aqiLevel, kpLevel, uvLevel, weatherLabel, type HealthWeather, type KpPoint } from "@/lib/healthWeather";
import { shortLabel, type HomeLocation } from "@/lib/homeLocation";
import { HealthWeatherAdviceList } from "./HealthWeatherAdviceList";

export type WeatherMetric = "weather" | "aqi" | "kp" | "forecast";

const TABS: { id: WeatherMetric; label: string }[] = [
  { id: "weather", label: "Bugun" },
  { id: "aqi", label: "Havo sifati" },
  { id: "kp", label: "Magnit maydon" },
  { id: "forecast", label: "10 kun" },
];
const WEEKDAYS = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];
const uzbekWeekday = (date: string) => WEEKDAYS[new Date(`${date}T12:00:00`).getDay()];

function WeatherIcon({ code, className = "h-8 w-8" }: { code?: number; className?: string }) {
  if (code == null) return <CloudSun className={className} />;
  if ([71, 73, 75, 77, 85, 86].includes(code)) return <Snowflake className={className} />;
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)) return <CloudRain className={className} />;
  if (code === 0) return <Sun className={className} />;
  if ([1, 2].includes(code)) return <CloudSun className={className} />;
  return <Cloud className={className} />;
}

function AqiScale({ value }: { value?: number }) {
  const position = Math.max(0, Math.min(100, ((value ?? 0) / 350) * 100));
  const bands = [
    ["bg-medical-green", 1], ["bg-medical-orange", 1], ["bg-medical-red", 1],
    ["bg-destructive", 1], ["bg-accent", 2], ["bg-destructive", 1],
  ];
  return (
    <div className="mt-7">
      <div className="relative flex h-3 gap-0.5 overflow-visible">
        {bands.map(([color, width], i) => (
          <span key={i} className={`${color} h-full first:rounded-l-full last:rounded-r-full`} style={{ flexGrow: Number(width), flexBasis: 0 }} />
        ))}
        <span className="absolute -top-2 h-7 w-7 -translate-x-1/2 rounded-full border-4 border-primary-foreground bg-primary-foreground/30 shadow-lg transition-[left] duration-1000" style={{ left: `${position}%` }} />
      </div>
      <div className="mt-2 flex justify-between text-xs text-primary-foreground/60"><span>0</span><span>300+</span></div>
    </div>
  );
}

function SourceLinks({ metric }: { metric: WeatherMetric }) {
  return (
    <footer className="mt-6 rounded-3xl border border-primary-foreground/15 bg-primary-foreground/5 p-4 text-xs leading-relaxed text-primary-foreground/65">
      <p className="font-semibold text-primary-foreground">Ma’lumot manbalari</p>
      {metric === "kp" ? (
        <a href="https://www.swpc.noaa.gov/products/planetary-k-index" target="_blank" rel="noopener noreferrer" className="mt-2 flex items-center justify-between gap-3 text-primary-foreground">NOAA Space Weather Prediction Center <ExternalLink className="h-4 w-4 shrink-0" /></a>
      ) : metric === "aqi" ? (
        <>
          <a href="https://open-meteo.com/en/docs/air-quality-api" target="_blank" rel="noopener noreferrer" className="mt-2 flex items-center justify-between gap-3 text-primary-foreground">Open-Meteo Air Quality <ExternalLink className="h-4 w-4 shrink-0" /></a>
          <a href="https://www.airnow.gov/aqi/aqi-basics/" target="_blank" rel="noopener noreferrer" className="mt-2 flex items-center justify-between gap-3 text-primary-foreground">US EPA · AirNow AQI skalasi <ExternalLink className="h-4 w-4 shrink-0" /></a>
        </>
      ) : (
        <a href="https://open-meteo.com/en/docs" target="_blank" rel="noopener noreferrer" className="mt-2 flex items-center justify-between gap-3 text-primary-foreground">Open-Meteo Weather Forecast <ExternalLink className="h-4 w-4 shrink-0" /></a>
      )}
      <p className="mt-3">Prognoz va kuzatuv ma’lumotlari taxminiy. Bu tibbiy tashxis emas; og‘ir simptomlarda shifokorga murojaat qiling.</p>
    </footer>
  );
}

function KpChart({ points }: { points: KpPoint[] }) {
  if (!points.length) return <p className="rounded-3xl bg-primary-foreground/10 p-5 text-sm text-primary-foreground/70">NOAA prognozi hozircha olinmadi.</p>;
  const days = new Map<string, KpPoint[]>();
  for (const point of points) {
    const day = point.time.slice(0, 10);
    days.set(day, [...(days.get(day) ?? []), point]);
  }
  const labels = [...days.entries()].slice(0, 3);
  return (
    <div className="rounded-3xl border border-primary-foreground/15 bg-primary-foreground/10 p-4">
      <div className="flex items-center justify-between"><p className="font-semibold">Keyingi 3 kun</p><span className="text-xs text-primary-foreground/60">3 soatlik Kp</span></div>
      <div className="mt-6 flex h-28 items-end gap-1 border-b border-dashed border-medical-orange/70 pb-1">
        {points.slice(0, 24).map((point) => (
          <span key={point.time} title={`${point.time.slice(5, 16).replace("T", " ")} · Kp ${point.kp}`} className={`min-w-1 flex-1 rounded-t-sm transition-[height] duration-700 ${point.kp >= 5 ? "bg-destructive" : point.kp >= 4 ? "bg-medical-orange" : "bg-medical-green"}`} style={{ height: `${Math.max(10, Math.min(100, point.kp / 9 * 100))}%`, opacity: point.observed ? 1 : 0.75 }} />
        ))}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
        {labels.map(([day, values]) => <div key={day}><p className="text-primary-foreground/60">{day.slice(5).split("-").reverse().join(".")}</p><p className="mt-0.5 font-semibold">Kp {Math.max(...values.map((p) => p.kp)).toFixed(1)} gacha</p></div>)}
      </div>
    </div>
  );
}

function WeatherHero({ weather, metric }: { weather: HealthWeather; metric: WeatherMetric }) {
  const aq = weather.aqi != null ? aqiLevel(weather.aqi) : null;
  const kp = weather.kp != null ? kpLevel(weather.kp) : null;
  if (metric === "aqi") return (
    <div className="mt-6">
      <div className="flex items-start justify-between gap-4">
        <div><p className="text-sm text-primary-foreground/70">US AQI · {weather.currentTime?.slice(11, 16) ?? "hozir"}</p><p className="mt-1 text-7xl font-extrabold tracking-tighter">{weather.aqi ?? "—"}</p><p className="mt-1 text-2xl font-bold capitalize">{aq?.label ?? "Ma’lumot yo‘q"}</p></div>
        <div className="relative mt-3 flex h-24 w-24 items-center justify-center rounded-full bg-primary-foreground/15"><span className="absolute inset-0 rounded-full border border-primary-foreground/25 motion-safe:animate-ping" /><Activity className="h-11 w-11" /></div>
      </div>
      <AqiScale value={weather.aqi} />
      <p className="mt-5 text-lg leading-relaxed text-primary-foreground/85">{weather.aqi == null ? "Havo sifati ma’lumoti olinmadi." : weather.aqi > 100 ? "Tashqaridagi uzoq va og‘ir jismoniy faollikni kamaytiring. Allergiya yoki astmada shifokor tavsiya qilgan himoya vositalarini yoningizda saqlang." : "Havo ko‘pchilik uchun qulay. Sayr va jismoniy faollik uchun og‘ir cheklov talab qilinmaydi."}</p>
    </div>
  );
  if (metric === "kp") return (
    <div className="mt-6">
      <div className="flex items-start justify-between gap-4"><div><p className="text-sm text-primary-foreground/70">Planetar Kp indeksi</p><p className="mt-1 text-7xl font-extrabold tracking-tighter">Kp {weather.kp ?? "—"}</p><p className="mt-1 text-2xl font-bold capitalize">{kp?.label ?? "Ma’lumot yo‘q"}</p></div><div className="relative mt-3 flex h-24 w-24 items-center justify-center rounded-full bg-primary-foreground/15"><span className="absolute inset-0 rounded-full border border-primary-foreground/25 motion-safe:animate-ping" /><Magnet className="h-11 w-11" /></div></div>
      <p className="mt-5 text-lg leading-relaxed text-primary-foreground/85">{weather.kp != null && weather.kp >= 5 ? "Geomagnit bo‘ron kuzatilmoqda. Meteosezgir odamlar uyqu, dam olish va bosim nazoratiga e’tibor berishi mumkin." : "Hozir kuchli geomagnit bo‘ron qayd etilmagan. NOAA uch soatlik kuzatuv va prognozlarni yangilaydi."}</p>
    </div>
  );
  return (
    <div className="mt-5">
      <div className="flex items-start justify-between gap-4"><div><p className="text-7xl font-extrabold tracking-tighter">{weather.temp != null ? `${Math.round(weather.temp)}°` : "—"}</p><p className="mt-2 text-primary-foreground/70">{weather.apparentTemp != null ? `${Math.round(weather.apparentTemp)}° kabi seziladi` : "Harorat ma’lumoti yo‘q"}</p><p className="mt-1 text-2xl font-bold">{weatherLabel(weather.weatherCode)}</p></div><WeatherIcon code={weather.weatherCode} className="mt-3 h-24 w-24 text-medical-orange motion-safe:animate-float" /></div>
      <p className="mt-3 text-primary-foreground/70">Tanlangan joylashuv bo‘yicha soatlik prognoz va sog‘liq uchun qulay tavsiyalar.</p>
    </div>
  );
}

export function HealthWeatherExperience({ open, onOpenChange, weather, location, initialMetric }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  weather: HealthWeather;
  location: HomeLocation;
  initialMetric: WeatherMetric;
}) {
  const [metric, setMetric] = useState<WeatherMetric>(initialMetric);
  useEffect(() => { if (open) setMetric(initialMetric); }, [open, initialMetric]);
  const upcoming = useMemo(() => {
    const hours = weather.currentTime ? weather.hourly.filter((h) => h.time >= weather.currentTime!) : weather.hourly;
    return hours.slice(0, 12);
  }, [weather]);
  const kpUpcoming = useMemo(() => weather.kpForecast.filter((p) => new Date(p.time).getTime() >= Date.now() - 3 * 3600_000).slice(0, 24), [weather]);
  const aq = weather.aqi != null ? aqiLevel(weather.aqi) : null;
  const theme = metric === "aqi" && aq?.tone === "bad"
    ? "from-destructive via-medical-red to-medical-navy"
    : metric === "kp" ? "from-secondary via-medical-teal to-medical-navy" : "from-secondary via-primary to-medical-navy";
  const title = metric === "aqi" ? "Havo sifati" : metric === "kp" ? "Magnit maydon" : metric === "forecast" ? "10 kunlik prognoz" : "Sog‘liq ob-havosi";
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className={`inset-0 z-[80] h-[100dvh] max-h-none w-screen max-w-none gap-0 overflow-y-auto rounded-none border-0 bg-gradient-to-b p-0 text-primary-foreground ${theme} [&>button]:hidden`}>
        <SheetHeader className="sticky top-0 z-20 space-y-0 border-b border-primary-foreground/10 bg-primary/20 app-safe-top backdrop-blur-xl">
          <div className="flex items-center gap-3 px-4 py-3">
            <button onClick={() => onOpenChange(false)} aria-label="Orqaga" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-foreground/15 active:scale-95"><ArrowLeft /></button>
            <div className="min-w-0 flex-1 text-center"><SheetTitle className="truncate text-lg text-primary-foreground">{title}</SheetTitle><SheetDescription className="mt-0.5 flex items-center justify-center gap-1 truncate text-xs text-primary-foreground/65"><MapPin className="h-3 w-3" />{shortLabel(location)}</SheetDescription></div>
            <span className="w-11" aria-hidden />
          </div>
          <div className="grid grid-cols-4 gap-1 px-3 pb-3">
            {TABS.map((tab) => <button key={tab.id} onClick={() => setMetric(tab.id)} className={`min-w-0 rounded-2xl px-1 py-2.5 text-[11px] leading-tight font-semibold transition-colors min-h-11 ${metric === tab.id ? "bg-primary-foreground text-primary" : "bg-primary-foreground/10 text-primary-foreground"}`}>{tab.label}</button>)}
          </div>
        </SheetHeader>

        <div className="mx-auto w-full max-w-xl px-4 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-1">
          {metric !== "forecast" && <WeatherHero weather={weather} metric={metric} />}
          <div className="mt-5"><HealthWeatherAdviceList weather={weather} inverse /></div>

          {metric === "weather" && (
            <>
              <div className="mt-6 flex snap-x gap-2 overflow-x-auto pb-2 [scrollbar-width:none]">
                {upcoming.length ? upcoming.map((hour, i) => <div key={hour.time} className="flex min-w-[72px] snap-start flex-col items-center rounded-3xl bg-primary-foreground/10 px-3 py-4"><WeatherIcon code={hour.weatherCode} className="h-7 w-7 text-medical-orange" /><p className="mt-3 text-xs text-primary-foreground/65">{i === 0 ? "Hozir" : hour.time.slice(11, 16)}</p><p className="mt-1 text-xl font-bold">{Math.round(hour.temp)}°</p>{hour.precipitationProbability != null && <p className="mt-1 text-[10px] text-secondary-foreground">{hour.precipitationProbability}%</p>}</div>) : <p className="rounded-3xl bg-primary-foreground/10 p-5 text-sm">Soatlik prognoz olinmadi.</p>}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {[
                  [Wind, "Shamol", weather.windSpeed != null ? `${Math.round(weather.windSpeed)} km/soat` : "—", weather.windGust != null ? `Shamol zarbasi ${Math.round(weather.windGust)} km/soat` : "Ma’lumot yo‘q"],
                  [Droplets, "Namlik", weather.humidity != null ? `${Math.round(weather.humidity)}%` : "—", "Havodagi nisbiy namlik"],
                  [Gauge, "Havo bosimi", weather.pressure != null ? `${Math.round(weather.pressure)} gPa` : "—", "Dengiz sathiga keltirilgan"],
                  [Sun, "UV indeksi", weather.uv != null ? `${weather.uv.toFixed(1)} · ${uvLevel(weather.uv)}` : "—", weather.uv != null && weather.uv >= 3 ? "Quyoshdan himoyalaning" : "Himoya darajasi past"],
                ].map(([Icon, label, value, hint]) => { const I = Icon as typeof Wind; return <div key={label as string} className="rounded-3xl border border-primary-foreground/15 bg-primary-foreground/10 p-4"><I className="h-7 w-7 text-secondary-foreground" /><p className="mt-4 text-sm text-primary-foreground/65">{label as string}</p><p className="mt-1 text-xl font-bold">{value as string}</p><p className="mt-1 text-xs text-primary-foreground/60">{hint as string}</p></div>; })}
              </div>
            </>
          )}

          {metric === "aqi" && (
            <>
              <div className="mt-6 grid grid-cols-2 gap-3">
                {[ ["PM2.5", weather.pm25, "µg/m³"], ["PM10", weather.pm10, "µg/m³"], ["Ozon", weather.ozone, "µg/m³"], ["NO₂", weather.nitrogenDioxide, "µg/m³"] ].map(([label, value, unit]) => <div key={label as string} className="rounded-3xl bg-primary-foreground/10 p-4"><p className="text-sm text-primary-foreground/65">{label as string}</p><p className="mt-1 text-2xl font-bold">{value != null ? Number(value).toFixed(1) : "—"}</p><p className="text-xs text-primary-foreground/55">{unit as string}</p></div>)}
              </div>
              <div className="mt-5 rounded-3xl border border-primary-foreground/15 bg-primary-foreground/10 p-4"><p className="flex items-center gap-2 font-semibold"><Info className="h-5 w-5" />US AQI skalasi</p><div className="mt-3 space-y-2 text-sm">{[["0–50", "Yaxshi", "bg-medical-green"], ["51–100", "O‘rtacha", "bg-medical-orange"], ["101–150", "Sezgir guruhlar uchun zararli", "bg-medical-red"], ["151–200", "Zararli", "bg-destructive"], ["201–300", "Juda zararli", "bg-accent"], ["301+", "Xavfli", "bg-destructive"]].map(([range, label, color]) => <div key={range} className="flex items-center gap-3"><span className={`h-3 w-3 shrink-0 rounded-full ${color}`} /><span className="flex-1">{label}</span><span className="text-primary-foreground/65">{range}</span></div>)}</div></div>
            </>
          )}

          {metric === "kp" && <div className="mt-6"><KpChart points={kpUpcoming} /><p className="mt-3 text-xs text-primary-foreground/60">Kp 0–9 skalada o‘lchanadi. Kp 5 va undan yuqori qiymat geomagnit bo‘ron deb ataladi.</p></div>}

          {metric === "forecast" && (
            <div className="mt-4 rounded-3xl border border-primary-foreground/15 bg-primary-foreground/10 p-4">
              <div className="grid grid-cols-[1fr_auto_auto] gap-4 border-b border-primary-foreground/15 pb-3 text-xs text-primary-foreground/60"><span>Sana</span><span>Kunduz</span><span>Tun</span></div>
              {weather.daily.length ? weather.daily.map((day, i) => <div key={day.date} className="grid grid-cols-[1fr_auto_auto] items-center gap-4 border-b border-primary-foreground/10 py-4 last:border-0"><div><p className="text-xs text-primary-foreground/55">{day.date.split("-").reverse().join(".")}</p><p className="mt-0.5 font-semibold">{i === 0 ? "Bugun" : i === 1 ? "Ertaga" : uzbekWeekday(day.date)}</p><p className="mt-0.5 flex items-center gap-1 text-xs text-primary-foreground/60"><WeatherIcon code={day.weatherCode} className="h-4 w-4" />{weatherLabel(day.weatherCode)}</p></div><span className="text-xl font-bold">{Math.round(day.max)}°</span><span className="w-9 text-xl text-primary-foreground/60">{Math.round(day.min)}°</span></div>) : <p className="py-6 text-sm">10 kunlik prognoz olinmadi.</p>}
            </div>
          )}
          <SourceLinks metric={metric} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

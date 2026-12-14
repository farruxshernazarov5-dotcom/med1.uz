import { AlertTriangle, ChevronRight } from "lucide-react";
import { healthWeatherAdvice, type HealthWeather } from "@/lib/healthWeather";
import type { WeatherMetric } from "./HealthWeatherExperience";

export function HealthWeatherAdviceList({ weather, onSelect, inverse = false }: {
  weather: HealthWeather;
  onSelect?: (metric: WeatherMetric) => void;
  inverse?: boolean;
}) {
  const advice = healthWeatherAdvice(weather);
  if (!advice.length) return null;
  return (
    <section aria-label="Normadan tashqari ko‘rsatkichlar uchun tavsiyalar" className={`rounded-3xl border p-4 ${inverse ? "border-primary-foreground/20 bg-primary-foreground/10 text-primary-foreground" : "border-medical-orange/25 bg-medical-orange/10 text-foreground"}`}>
      <h2 className="flex items-center gap-2 text-sm font-bold"><AlertTriangle className="h-5 w-5 shrink-0 text-medical-orange" />Sog‘liq uchun tavsiyalar</h2>
      <div className="mt-3 space-y-2">
        {advice.map((item) => {
          const content = <><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{item.title}</span><span className={`mt-0.5 block text-xs leading-relaxed ${inverse ? "text-primary-foreground/75" : "text-muted-foreground"}`}>{item.text}</span></span>{onSelect && <ChevronRight className="mt-1 h-4 w-4 shrink-0" />}</>;
          return onSelect ? <button key={`${item.metric}-${item.title}`} onClick={() => onSelect(item.metric)} className={`flex w-full items-start gap-2 rounded-2xl p-2 text-left active:scale-[0.99] ${inverse ? "bg-primary-foreground/5" : "bg-card/60"}`}>{content}</button> : <div key={`${item.metric}-${item.title}`} className="flex items-start gap-2 rounded-2xl bg-card/60 p-2">{content}</div>;
        })}
      </div>
      <p className={`mt-3 text-[11px] leading-relaxed ${inverse ? "text-primary-foreground/60" : "text-muted-foreground"}`}>Bu umumiy tavsiya, tashxis emas. Og‘ir yoki kuchaygan simptomlarda shifokorga murojaat qiling.</p>
    </section>
  );
}

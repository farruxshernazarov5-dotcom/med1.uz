import { useEffect, useState } from "react";

function animatedValue(target: number) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    let frame = 0;
    const started = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / 1100);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}

/** Full-width animated wellness gauge; the needle and value share the real score. */
export function HealthScoreGauge({ score }: { score: number | null }) {
  const target = score ?? 0;
  const value = animatedValue(target);
  const angle = -90 + value * 1.8;
  const ticks = Array.from({ length: 41 }, (_, i) => {
    const a = (-180 + i * 4.5) * Math.PI / 180;
    const major = i % 10 === 0;
    const outer = 161;
    const inner = major ? 143 : 151;
    return {
      x1: 180 + Math.cos(a) * inner,
      y1: 170 + Math.sin(a) * inner,
      x2: 180 + Math.cos(a) * outer,
      y2: 170 + Math.sin(a) * outer,
      major,
    };
  });
  return (
    <div className="relative mx-auto w-full" role="img" aria-label={score == null ? "Salomatlik bali hali yo‘q" : `Salomatlik bali ${score} dan 100`}>
      <svg viewBox="0 0 360 210" className="block h-auto w-full overflow-visible" aria-hidden="true">
        <path d="M20 170 A160 160 0 0 1 340 170" fill="none" className="stroke-primary-foreground/15" strokeWidth="12" strokeLinecap="round" />
        <path d="M20 170 A160 160 0 0 1 340 170" fill="none" className="stroke-secondary transition-[stroke-dashoffset] duration-1000 ease-out" strokeWidth="12" strokeLinecap="round" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - value} />
        {ticks.map((tick, i) => <line key={i} x1={tick.x1} y1={tick.y1} x2={tick.x2} y2={tick.y2} className={tick.major ? "stroke-primary-foreground/65" : "stroke-primary-foreground/30"} strokeWidth={tick.major ? 2 : 1.2} />)}
        <g className="transition-transform duration-1000 ease-out" style={{ transform: `rotate(${angle}deg)`, transformOrigin: "180px 170px" }}>
          <line x1="180" y1="170" x2="180" y2="45" className="stroke-accent" strokeWidth="4" strokeLinecap="round" />
          <circle cx="180" cy="170" r="10" className="fill-accent stroke-primary-foreground" strokeWidth="4" />
        </g>
        <text x="180" y="124" textAnchor="middle" className="fill-primary-foreground text-[58px] font-extrabold tracking-tight">{score == null ? "—" : value}</text>
        <text x="180" y="147" textAnchor="middle" className="fill-primary-foreground/60 text-[11px] font-semibold uppercase tracking-[3px]">100 balldan</text>
        <text x="12" y="197" className="fill-primary-foreground/55 text-[12px]">0</text>
        <text x="326" y="197" className="fill-primary-foreground/55 text-[12px]">100</text>
      </svg>
      <span className="pointer-events-none absolute left-1/2 top-[58%] h-20 w-20 -translate-x-1/2 rounded-full bg-accent/20 blur-2xl" />
    </div>
  );
}

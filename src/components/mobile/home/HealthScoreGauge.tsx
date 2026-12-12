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

/** Animated semicircular wellness gauge; the needle and value use the same real score. */
export function HealthScoreGauge({ score }: { score: number | null }) {
  const target = score ?? 0;
  const value = animatedValue(target);
  const angle = -90 + value * 1.8;
  const ticks = Array.from({ length: 21 }, (_, i) => {
    const a = (-180 + i * 9) * Math.PI / 180;
    const major = i % 5 === 0;
    const outer = 101;
    const inner = major ? 90 : 95;
    return {
      x1: 120 + Math.cos(a) * inner,
      y1: 116 + Math.sin(a) * inner,
      x2: 120 + Math.cos(a) * outer,
      y2: 116 + Math.sin(a) * outer,
      major,
    };
  });
  return (
    <div className="relative mx-auto w-full max-w-[144px]" role="img" aria-label={score == null ? "Salomatlik bali hali yo‘q" : `Salomatlik bali ${score} dan 100`}>
      <svg viewBox="0 0 240 150" className="block w-full overflow-visible">
        <path d="M24 116 A96 96 0 0 1 216 116" fill="none" className="stroke-primary-foreground/15" strokeWidth="12" strokeLinecap="round" />
        <path d="M24 116 A96 96 0 0 1 216 116" fill="none" className="stroke-secondary transition-[stroke-dashoffset] duration-1000 ease-out" strokeWidth="12" strokeLinecap="round" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - value} />
        {ticks.map((tick, i) => <line key={i} x1={tick.x1} y1={tick.y1} x2={tick.x2} y2={tick.y2} className={tick.major ? "stroke-primary-foreground/60" : "stroke-primary-foreground/25"} strokeWidth={tick.major ? 1.8 : 1} />)}
        <g className="transition-transform duration-1000 ease-out" style={{ transform: `rotate(${angle}deg)`, transformOrigin: "120px 116px" }}>
          <line x1="120" y1="116" x2="120" y2="40" className="stroke-accent" strokeWidth="3" strokeLinecap="round" />
          <circle cx="120" cy="116" r="8" className="fill-accent stroke-primary-foreground" strokeWidth="3" />
        </g>
        <text x="120" y="91" textAnchor="middle" className="fill-primary-foreground text-[38px] font-extrabold tracking-tight">{score == null ? "—" : value}</text>
        <text x="120" y="108" textAnchor="middle" className="fill-primary-foreground/60 text-[9px] font-semibold uppercase tracking-[2px]">100 balldan</text>
        <text x="16" y="137" className="fill-primary-foreground/50 text-[9px]">0</text>
        <text x="214" y="137" className="fill-primary-foreground/50 text-[9px]">100</text>
      </svg>
      <span className="pointer-events-none absolute left-1/2 top-[58%] h-16 w-16 -translate-x-1/2 rounded-full bg-accent/20 blur-2xl" />
    </div>
  );
}

import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronLeft, Loader2, WifiOff, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { goBackSafe } from "@/lib/safeBack";

export const pnBtn = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition active:scale-[0.97] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pn-ink/70";
export const pnGhost = `${pnBtn} border border-pn-ink/15 bg-pn-ink/5 text-pn-ink`;

/** Navy page frame shared by the diet, water and sport screens. */
export function PnPage({ title, children, fallback = "/", close, right, deep }: { title: ReactNode; children: ReactNode; fallback?: string; close?: boolean; right?: ReactNode; deep?: boolean }) {
  const navigate = useNavigate();
  return (
    <div className={`pn-page ${deep ? "!bg-pn-deep" : ""}`}>
      <div className="mx-auto w-full max-w-md px-4 pb-28 app-safe-top">
        <header className="flex min-h-14 items-center gap-3 pt-2">
          <button type="button" aria-label={close ? "Yopish" : "Orqaga"} onClick={() => goBackSafe(navigate, fallback)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-pn-ink/10 bg-pn-ink/5 active:scale-95">
            {close ? <X className="h-[18px] w-[18px]" /> : <ChevronLeft className="h-5 w-5" />}
          </button>
          <h1 className="min-w-0 flex-1 text-[22px] font-bold leading-tight tracking-tight">{title}</h1>
          {right}
        </header>
        {children}
      </div>
    </div>
  );
}

export const PnLoading = () => (
  <div role="status" aria-label="Yuklanmoqda" className="mt-4 space-y-3">
    {[160, 120, 220].map((h) => <div key={h} className="animate-pulse rounded-[24px] bg-pn-ink/5" style={{ height: h }} />)}
  </div>
);

export const PnError = ({ retry }: { retry: () => void }) => (
  <div role="alert" className="pn-glass mt-6 p-6 text-center">
    <WifiOff className="mx-auto h-8 w-8 text-pn-gold" />
    <p className="mt-3 font-semibold">Ma’lumot yuklanmadi</p>
    <p className="mt-1 text-sm text-pn-mute">Internetni tekshirib, qayta urinib ko‘ring. Kiritgan yozuvlaringiz saqlangan.</p>
    <button type="button" onClick={retry} className={`${pnGhost} mt-4`}>Qayta urinish</button>
  </div>
);

/** The diary belongs to an account, so signed-out visitors get a sign-in prompt instead of empty charts. */
export function PnGate({ next, children }: { next: string; children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <PnLoading />;
  if (!user) return (
    <div className="pn-glass mt-6 p-6 text-center">
      <p className="text-lg font-bold">Hisobga kiring</p>
      <p className="mt-1 text-sm text-pn-mute">Ovqat, suv va mashq yozuvlari faqat sizning hisobingizda saqlanadi.</p>
      <Link to={`/auth?next=${encodeURIComponent(next)}`} className={`${pnBtn} mt-4 bg-pn-food text-pn-ink`}>Kirish</Link>
    </div>
  );
  return <>{children}</>;
}

export function Ring({ value, max, size = 104, stroke = 7, className = "text-pn-ink", children }: { value: number; max: number; size?: number; stroke?: number; className?: string; children?: ReactNode }) {
  const r = 40 - stroke / 2, c = 2 * Math.PI * r, p = Math.min(1, max > 0 ? value / max : 0);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 80 80" className={`h-full w-full -rotate-90 ${className}`} aria-hidden>
        <circle cx="40" cy="40" r={r} fill="none" stroke="currentColor" strokeOpacity=".18" strokeWidth={stroke} />
        <circle cx="40" cy="40" r={r} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} className="transition-all duration-700" />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">{children}</div>
    </div>
  );
}

export function Bar({ label, value, max, text, color = "bg-pn-ink", track = "bg-pn-ink/20", note, big }: { label: string; value: number; max: number; text: ReactNode; color?: string; track?: string; note?: ReactNode; big?: boolean }) {
  const over = value > max;
  return (
    <div>
      <div className={`flex justify-between gap-2 ${big ? "text-sm" : "text-xs"}`}><span className={big ? "font-medium" : "opacity-80"}>{label}</span><span className={`font-semibold ${over ? "text-pn-sugar" : ""}`}>{text}</span></div>
      <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(value * 10) / 10} className={`${big ? "mt-2 h-2" : "mt-1 h-1.5"} overflow-hidden rounded-full ${track}`}>
        <div className={`h-full rounded-full transition-all duration-700 ${over ? "bg-pn-sugar" : color}`} style={{ width: `${Math.min(100, max > 0 ? (value / max) * 100 : 0)}%` }} />
      </div>
      {note && <p className="mt-1.5 text-xs">{note}</p>}
    </div>
  );
}

export const Disclaimer = ({ children = "Tavsiya tashxis emas. Yakuniy parhez va yuklamani shifokor belgilaydi." }: { children?: ReactNode }) => (
  <p className="mt-5 px-2 text-center text-xs text-pn-mute">{children} Ahvolingiz keskin yomonlashsa — <a href="tel:103" className="font-bold text-pn-sugar underline">103</a>.</p>
);

/** One-number entry (weight, glucose, pulse) with range checking. */
export function NumberDialog({ open, onOpenChange, title, hint, unit, min, max, step = 0.1, onSave }: { open: boolean; onOpenChange: (v: boolean) => void; title: string; hint: string; unit: string; min: number; max: number; step?: number; onSave: (v: number) => Promise<void> | void }) {
  const [raw, setRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const value = Number(raw.replace(",", "."));
  const valid = raw.trim() !== "" && Number.isFinite(value) && value >= min && value <= max;
  const submit = async () => { if (!valid) return; setBusy(true); try { await onSave(value); setRaw(""); onOpenChange(false); } finally { setBusy(false); } };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-[24px] border-pn-ink/10 bg-pn-card text-pn-ink">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className="text-pn-mute">{hint}</DialogDescription>
        <form onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <label className="flex items-center gap-3 rounded-2xl border border-pn-ink/15 bg-pn-ink/5 px-4">
            <span className="sr-only">{title}</span>
            <input autoFocus inputMode="decimal" value={raw} onChange={(e) => setRaw(e.target.value)} placeholder={`${min}–${max}`} step={step} className="h-14 min-w-0 flex-1 bg-transparent text-2xl font-bold outline-none placeholder:text-pn-mute/60" />
            <span className="text-sm text-pn-mute">{unit}</span>
          </label>
          {raw && !valid && <p role="alert" className="mt-2 text-xs text-pn-sugar">{min} dan {max} gacha qiymat kiriting.</p>}
          <button type="submit" disabled={!valid || busy} className={`${pnBtn} mt-4 w-full bg-pn-food text-pn-ink`}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Saqlash</button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Scrolls to the section named in the link (#suv, #menyu) once the page content exists. */
export function useHashScroll(ready: boolean) {
  const { hash } = useLocation();
  useEffect(() => { if (ready && hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" }); }, [ready, hash]);
}

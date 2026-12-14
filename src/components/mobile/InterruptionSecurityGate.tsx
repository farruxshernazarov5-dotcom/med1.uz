import { useEffect, useRef, useState } from "react";
import { PhoneCall, ShieldAlert, Video } from "lucide-react";
import { isNativeApp } from "@/lib/nativeApp";
import { registerInterruptionSecurity } from "@/lib/interruptionSecurity";

export function InterruptionSecurityGate() {
  const [phase, setPhase] = useState<"hidden" | "paused" | "resuming">("hidden");
  const pausedMedia = useRef<HTMLMediaElement[]>([]);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!isNativeApp()) return;
    let dispose = () => {};
    const pause = () => {
      window.clearTimeout(timer.current);
      pausedMedia.current = Array.from(document.querySelectorAll<HTMLMediaElement>("audio,video")).filter((media) => !media.paused);
      pausedMedia.current.forEach((media) => media.pause());
      window.speechSynthesis?.cancel();
      navigator.vibrate?.([150, 80, 150]);
      window.dispatchEvent(new Event("med1:security-pause"));
      setPhase("paused");
    };
    const resume = () => {
      setPhase("resuming");
      timer.current = window.setTimeout(() => {
        for (const media of pausedMedia.current) void media.play().catch(() => {});
        pausedMedia.current = [];
        window.dispatchEvent(new Event("med1:security-resume"));
        setPhase("hidden");
      }, 1100);
    };
    void registerInterruptionSecurity(pause, resume).then((next) => { dispose = next; });
    return () => { dispose(); window.clearTimeout(timer.current); };
  }, []);

  if (phase === "hidden") return null;
  return (
    <div role="alertdialog" aria-modal="true" aria-label="Ilova xavfsizlik uchun vaqtincha to‘xtatildi" className="fixed inset-0 z-[300] flex items-center justify-center overflow-hidden bg-destructive px-6 text-center text-primary-foreground app-safe-top">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-medical-orange/50 blur-3xl motion-safe:animate-pulse" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-accent/35 blur-3xl motion-safe:animate-pulse" />
      <div className="relative w-full max-w-sm">
        <div className="relative mx-auto flex h-28 w-28 items-center justify-center">
          <span className="absolute inset-0 rounded-full border-2 border-primary-foreground/35 motion-safe:animate-ping" />
          <span className="flex h-24 w-24 items-center justify-center rounded-[2rem] bg-primary-foreground text-destructive shadow-2xl"><ShieldAlert className="h-12 w-12" /></span>
          <PhoneCall className="absolute -left-3 top-0 h-7 w-7" />
          <Video className="absolute -right-3 bottom-1 h-7 w-7" />
        </div>
        <h2 className="mt-8 text-2xl font-extrabold">Xavfsizlik uchun pauza</h2>
        <p className="mt-3 text-base leading-relaxed text-primary-foreground/85">Telefon/video qo‘ng‘iroq yoki ekran almashish paytida Med ALL vaqtincha to‘xtatildi.</p>
        <p role="status" className="mt-6 rounded-2xl border border-primary-foreground/20 bg-primary-foreground/10 px-4 py-3 text-sm font-semibold">{phase === "resuming" ? "Sahifangiz saqlandi · avtomatik davom etilmoqda…" : "Shaxsiy ma’lumotlar himoyalangan"}</p>
      </div>
    </div>
  );
}

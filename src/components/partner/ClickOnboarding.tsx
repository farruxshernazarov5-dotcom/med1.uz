import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import s1 from "@/assets/click_onb_doctor.webp";
import s2 from "@/assets/click_onb_vitals.webp";
import s3 from "@/assets/click_onb_lab.webp";
import s4 from "@/assets/click_onb_family.webp";
import partnershipLogo from "@/assets/click_med_all_logo_header.webp";

const KEY = "med1.clickTerms.v1";
const slides = [
  { img: s1, title: "Med AI shifokor yordamchisi", text: "Shikoyatingizni yozing — AI 24/7 javob beradi va mutaxassisni tavsiya qiladi." },
  { img: s2, title: "Vital AI: puls va stress", text: "Telefon kamerasi orqali yurak ritmi, nafas va stressni tekshiring." },
  { img: s3, title: "Tahlillarni AI o'qiydi", text: "Laboratoriya natijasini rasmga oling — tushunarli xulosa oling." },
  { img: s4, title: "Oila uchun AI xizmatlar", text: "Homiladorlik, bola parvarishi, dietolog va farmatsevt AI bir joyda." },
];

/** True once this device accepted the terms on the last onboarding step. */
export function clickTermsAccepted() {
  try { return !!localStorage.getItem(KEY); } catch { return false; }
}

/** Four steps; a first-time visitor must accept the terms on the last one, a replay from Help can be closed freely.
 * `hidden` keeps the step while a legal document opened from the last step is on screen. */
export default function ClickOnboarding({ onDone, mustAccept = false, hidden = false }: { onDone: () => void; mustAccept?: boolean; hidden?: boolean }) {
  const [i, setI] = useState(0);
  const [accepted, setAccepted] = useState(false);
  const firstRef = useRef<HTMLButtonElement>(null);
  const termsId = useId();
  useEffect(() => {
    if (hidden) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    firstRef.current?.focus();
    return () => { document.body.style.overflow = overflow; };
  }, [hidden]);
  useEffect(() => { const next = slides[i + 1]; if(next) { const image = new Image(); image.src = next.img; } }, [i]);
  const s = slides[i];
  const last = i === slides.length - 1;
  const finish = () => {
    if (mustAccept) { if (!accepted) return; try { localStorage.setItem(KEY, new Date().toISOString()); } catch { /* ignore */ } }
    onDone();
  };
  const skip = () => (mustAccept ? setI(slides.length - 1) : onDone());
  if (hidden) return null;
  return (
    <div className="fixed inset-0 z-[100] flex h-[100dvh] flex-col overflow-y-auto bg-background" role="dialog" aria-modal="true" aria-label="Click × MED ALL tanishuv" onKeyDown={event => { if(event.key==='Escape' && !mustAccept) onDone(); if(event.key==='Tab') { const controls=event.currentTarget.querySelectorAll<HTMLElement>('button, a[href]'); const first=controls[0]; const lastControl=controls[controls.length-1]; if(event.shiftKey&&document.activeElement===first){event.preventDefault();lastControl?.focus();}else if(!event.shiftKey&&document.activeElement===lastControl){event.preventDefault();first?.focus();} } }}>
      <header className="flex shrink-0 items-center justify-between gap-3 bg-card px-5 py-4"><img src={partnershipLogo} alt="Click × MED ALL hamkorligi" width={700} height={90} fetchPriority="high" className="h-auto w-56 max-w-[75%] rounded bg-white p-1" />
        {mustAccept ? <span className="text-xs text-muted-foreground" aria-label={`${i + 1}-bosqich, jami ${slides.length}`}>{i + 1} / {slides.length}</span> : <Button ref={firstRef} variant="ghost" size="icon" aria-label="Tanishtiruvni yopish" onClick={onDone}><X/></Button>}</header>
      <div className="relative mx-auto min-h-0 w-full max-w-3xl flex-1 overflow-hidden">
        <img key={s.img} src={s.img} alt={s.title} width={768} height={1024} fetchPriority="high" loading="eager" decoding="async" className="h-full min-h-40 w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/10 to-transparent" />
        {!last && <Button ref={mustAccept ? firstRef : undefined} variant="secondary" size="sm" onClick={skip} className="absolute right-4 top-4">O'tkazib yuborish</Button>}
      </div>
      <div className="mx-auto w-full max-w-md px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-2 text-center">
        <h2 className="text-2xl font-semibold">{s.title}</h2>
        <p className="mt-2 text-muted-foreground">{s.text}</p>
        {last && mustAccept && <div className="mt-4 flex items-start gap-3 rounded-xl border border-border bg-card p-3 text-left">
          <Checkbox id={termsId} checked={accepted} onCheckedChange={value => setAccepted(value === true)} className="mt-0.5" />
          <label htmlFor={termsId} className="text-xs leading-relaxed text-muted-foreground">
            Men <Link to="/click/legal/terms" className="font-medium text-primary underline">Foydalanuvchi shartnomasi</Link>, <Link to="/click/legal/privacy" className="font-medium text-primary underline">Maxfiylik siyosati</Link> va <Link to="/click/legal/disclaimer" className="font-medium text-primary underline">Tibbiy ogohlantirish</Link> bilan tanishdim va ularni qabul qilaman.
          </label>
        </div>}
        <div className="my-3 flex justify-center gap-2">
          {slides.map((_, k) => (
            <Button key={k} variant="ghost" size="icon" aria-label={`${k + 1}-bosqich`} aria-pressed={k===i} onClick={() => setI(k)} className="h-6 w-6 p-0"><span className={`h-2 rounded-full transition-all ${k === i ? "w-6 bg-primary" : "w-2 bg-muted"}`} /></Button>
          ))}
        </div>
        <div className="flex gap-2">{i > 0 && <Button variant="outline" size="icon" className="h-12 w-12 shrink-0" aria-label="Oldingi bosqich" onClick={() => setI(i-1)}><ArrowLeft/></Button>}<Button className="h-12 w-full" disabled={last && mustAccept && !accepted} onClick={() => (last ? finish() : setI(i + 1))}>{last ? (mustAccept ? "Qabul qilaman va boshlayman" : "Boshlash") : "Keyingi"}</Button></div>
      </div>
    </div>
  );
}

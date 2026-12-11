import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ClipboardCheck, LifeBuoy, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { HEALTH_TESTS, scoreTest, needsSafetyNotice, type HealthTest } from "@/lib/healthTests";

const TONE = { good: "bg-medical-green/15 text-medical-green", warn: "bg-medical-orange/15 text-medical-orange", bad: "bg-destructive/15 text-destructive" };

function Runner({ test, onExit }: { test: HealthTest; onExit: () => void }) {
  const [answers, setAnswers] = useState<number[]>([]);
  const q = answers.length;
  if (q >= test.questions.length) {
    const { score, band } = scoreTest(test, answers);
    return (
      <div className="space-y-4">
        <div className="rounded-3xl border border-border bg-card p-6 text-center">
          <p className="text-sm text-muted-foreground">{test.title}</p>
          <p className="mt-2 text-5xl font-bold text-primary">{score}</p>
          <span className={`mt-3 inline-block rounded-full px-3 py-1 text-sm font-semibold ${TONE[band.tone]}`}>{band.label}</span>
          <p className="mt-3 text-sm">{band.advice}</p>
        </div>
        {needsSafetyNotice(test, answers) && (
          <div role="alert" className="flex gap-3 rounded-2xl border border-destructive/40 bg-destructive/5 p-4 text-sm">
            <LifeBuoy className="h-5 w-5 shrink-0 text-destructive" />
            <p>O‘zingizga zarar yetkazish fikrlari bo‘lsa, darhol yaqinlaringizga ayting yoki <a className="font-bold underline" href="tel:103">103</a> raqamiga qo‘ng‘iroq qiling.</p>
          </div>
        )}
        <p className="text-xs text-muted-foreground">Bu skrining testi tashxis emas. Natijani shifokor bilan muhokama qiling.</p>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => setAnswers([])}><RotateCcw />Qayta</Button>
          <Button asChild><Link to="/doctors">Shifokor topish</Link></Button>
        </div>
        <Button variant="ghost" className="w-full" onClick={onExit}>Boshqa testlar</Button>
      </div>
    );
  }
  const cur = test.questions[q];
  return (
    <div className="space-y-4">
      <Progress value={(q / test.questions.length) * 100} />
      <p className="text-xs text-muted-foreground">{q + 1} / {test.questions.length}{test.id !== "findrisc" ? " · So‘nggi 2 hafta davomida" : ""}</p>
      <h2 className="text-lg font-bold">{cur.text}</h2>
      <div className="space-y-2">
        {cur.options.map((o, i) => (
          <button key={o.label} onClick={() => setAnswers((a) => [...a, i])} className="w-full rounded-2xl border border-border bg-card p-4 text-left text-sm active:scale-[0.98] active:border-primary">{o.label}</button>
        ))}
      </div>
      {q > 0 && <Button variant="ghost" onClick={() => setAnswers((a) => a.slice(0, -1))}>Orqaga</Button>}
    </div>
  );
}

export default function MobileHealthTestsPage() {
  const [params] = useSearchParams();
  const [active, setActive] = useState<HealthTest | null>(() => HEALTH_TESTS.find((t) => t.id === params.get("test")) ?? null);
  return (
    <main className="mx-auto min-h-screen max-w-2xl bg-background pb-28">
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-card/95 px-3 py-2 app-safe-top backdrop-blur-xl">
        {active ? <Button variant="ghost" size="icon" onClick={() => setActive(null)} aria-label="Orqaga"><ArrowLeft /></Button>
          : <Button asChild variant="ghost" size="icon"><Link to="/" aria-label="Bosh sahifa"><ArrowLeft /></Link></Button>}
        <div><p className="text-xs text-primary">Med ALL</p><h1 className="text-lg font-bold">Salomatlik testlari</h1></div>
      </header>
      <section className="p-4">
        {active ? <Runner test={active} onExit={() => setActive(null)} /> : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Xalqaro tasdiqlangan so‘rovnomalar. Javoblaringiz saqlanmaydi.</p>
            {HEALTH_TESTS.map((t) => (
              <button key={t.id} onClick={() => setActive(t)} className="flex w-full items-center gap-3 rounded-3xl border border-border bg-card p-4 text-left active:scale-[0.98]">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><ClipboardCheck /></span>
                <span className="flex-1"><span className="block font-bold">{t.title}</span><span className="text-xs text-muted-foreground">{t.subtitle} · {t.questions.length} savol · ~{t.minutes} daq</span></span>
              </button>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

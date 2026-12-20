import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw, Watch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { healthDiagnostics, healthStoreName, openHealthSettings, requestHealthAccess, setAutoSync, syncHealthData } from "@/lib/vitals/healthConnect";
import { sleepAutoState, type SleepAutoState } from "@/lib/vitals/sleepScore";

const TITLE: Record<SleepAutoState, string> = {
  web: "Avtomatik aniqlash Med ALL ilovasida ishlaydi",
  not_installed: "Health Connect o‘rnatilmagan",
  no_permission: "Uyqu ruxsati berilmagan",
  ready: "Avtomatik aniqlash yoqilgan",
  error: "Soat ma’lumotini o‘qib bo‘lmadi",
};

/** Shows why sleep is or is not imported automatically and lets the user fix it on the spot. */
export function SleepAutoCard({ userId, hasAuto }: { userId: string; hasAuto: boolean }) {
  const qc = useQueryClient();
  const store = healthStoreName();
  const diag = useQuery({ queryKey: ["sleep-auto-status", userId], queryFn: healthDiagnostics, staleTime: 0 });
  const state = diag.data ? sleepAutoState(diag.data) : null;
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const ran = useRef<string | null>(null);

  const load = async (ask: boolean) => {
    setBusy(true);
    setNote("");
    try {
      if (ask) {
        const granted = await requestHealthAccess();
        await diag.refetch();
        if (!granted.includes("sleep")) {
          setNote(`Uyqu ruxsati yoqilmadi. “Sozlamalar” tugmasi orqali ${store}’da Med ALL uchun “Uyqu”ni yoqing.`);
          return;
        }
      }
      const r = await syncHealthData(userId);
      if (!r.failed.includes("sleep")) setAutoSync(true);
      if (r.failed.includes("sleep")) setNote(`${store} uyqu ma’lumotini bermadi. Sozlamalarda “Uyqu” ruxsatini tekshiring.`);
      else if (r.sleepFound > 0) {
        setNote(`${r.sleepFound} ta kecha yuklandi va indeks hisoblandi.`);
        await qc.invalidateQueries({ queryKey: ["sleep-nights"] });
        await qc.invalidateQueries({ queryKey: ["home-health"] });
      } else if (hasAuto) setNote("Yangi kecha yo‘q — hammasi yuklangan.");
      else setNote(`${store}’da uyqu yozuvi topilmadi. Soat yoki braslet ilovasining sozlamalarida ${store} bilan sinxronlashni va “Uyqu”ni yoqing, so‘ng soatni taqib uxlang — ertalab indeks o‘zi chiqadi.`);
    } catch {
      setNote("Yuklab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.");
    } finally {
      setBusy(false);
    }
  };

  // Opening the page is itself a request for the newest night.
  useEffect(() => {
    if (state !== "ready" || ran.current === userId) return;
    ran.current = userId;
    void load(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, userId]);

  const text = state === "web" ? "Telefon brauzeri soat ma’lumotini o‘qiy olmaydi. Ilovani oching yoki pastda kechagi uyquni qo‘lda kiriting."
    : state === "not_installed" ? "Play Market’dan “Health Connect” ilovasini o‘rnating, so‘ng shu sahifaga qayting."
    : state === "no_permission" ? `${store}’da Med ALL uchun “Uyqu” va “Puls” ruxsatini yoqing — shundan keyin uyqu har kuni o‘zi yuklanadi.`
    : state === "ready" ? "Ilovani har ochganingizda soat yozgan yangi kecha o‘zi yuklanadi."
    : state === "error" ? "Ilovani yangilab, qayta urinib ko‘ring. Hozircha pastda qo‘lda kiritishingiz mumkin."
    : "";

  return (
    <section className="rounded-3xl border border-border bg-card p-4" aria-labelledby="sleep-auto" data-testid="sleep-auto">
      <div className="flex items-start gap-3">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${state === "ready" ? "bg-medical-green/15 text-medical-green" : "bg-medical-purple/10 text-medical-purple"}`}><Watch className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <h2 id="sleep-auto" className="font-bold">{state ? TITLE[state] : "Soat ulanishi tekshirilmoqda…"}</h2>
          {text && <p className="mt-0.5 text-xs text-muted-foreground">{text}</p>}
        </div>
      </div>
      {(state === "ready" || state === "no_permission" || state === "error") && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" className="h-10" disabled={busy} onClick={() => void load(state !== "ready")}>
            <RefreshCw className={`mr-1.5 h-4 w-4 ${busy ? "animate-spin" : ""}`} />
            {busy ? "Yuklanmoqda…" : state === "ready" ? "Hozir tekshirish" : "Ruxsat berish"}
          </Button>
          <Button size="sm" variant="outline" className="h-10" onClick={() => void openHealthSettings()}>Sozlamalar</Button>
        </div>
      )}
      {note && <p role="status" className="mt-3 rounded-xl bg-muted p-3 text-xs">{note}</p>}
    </section>
  );
}

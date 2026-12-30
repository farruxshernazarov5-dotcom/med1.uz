import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Apple, Loader2, Moon, Soup, Sun } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { Disclaimer, PnError, PnGate, PnLoading, PnPage, pnBtn, pnGhost, useHashScroll } from "@/components/mobile/wellness/pn";
import { DIET_TABLES, TABLE_NUMBERS, tableCode, type TableNo } from "@/lib/wellness/dietTable";

/** The plain variant of a base table number (№0 opens as "0a"). */
const tableOf = (n: TableNo) => DIET_TABLES[tableCode(n)!];
import { MEAL_LABEL, MEAL_ORDER, dayKey, onDay } from "@/lib/wellness/nutrition";
import { useDiet, useMedicalContext, useWellnessActions, useWellnessLog } from "@/lib/wellness/wellnessData";

const CHIP: Record<number, string> = { 1: "border-pn-water/35 bg-pn-water/15 text-pn-water", 5: "border-pn-xe/35 bg-pn-xe/15 text-pn-xe", 7: "border-pn-protein/35 bg-pn-protein/15 text-pn-protein", 9: "border-pn-food-2/35 bg-pn-food-2/15 text-pn-food-2", 10: "border-pn-sport/35 bg-pn-sport/15 text-pn-sport" };
const MEAL_ICON = [[Sun, "bg-pn-gold/20 text-pn-gold"], [Soup, "bg-pn-ok/20 text-pn-ok"], [Apple, "bg-pn-protein/20 text-pn-protein"], [Moon, "bg-pn-water/20 text-pn-water"]] as const;
const date = (iso: string) => new Date(iso).toLocaleDateString("uz", { day: "numeric", month: "long" });

function DoctorPicker({ open, onOpenChange, onPick, busy }: { open: boolean; onOpenChange: (v: boolean) => void; onPick: (id: string) => void; busy: boolean }) {
  const doctors = useQuery({
    queryKey: ["diet-doctors"], enabled: open, staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("doctors").select("id,full_name,specialty").eq("is_active", true).not("user_id", "is", null).order("full_name").limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[80dvh] max-w-sm overflow-y-auto rounded-[24px] border-pn-ink/10 bg-pn-card text-pn-ink">
        <DialogTitle>Qaysi shifokor tasdiqlasin?</DialogTitle>
        <DialogDescription className="text-pn-mute">Shifokor parhez stoli raqami, ismingiz va sabab bo‘lgan ko‘rsatkichlarni ko‘radi. Boshqa ma’lumot yuborilmaydi.</DialogDescription>
        {doctors.isLoading ? <Loader2 className="mx-auto h-6 w-6 animate-spin text-pn-mute" /> : doctors.error ? <p role="alert" className="text-sm text-pn-sugar">Shifokorlar ro‘yxati yuklanmadi. Qayta urinib ko‘ring.</p>
          : !doctors.data?.length ? <p className="text-sm text-pn-mute">Hozircha ilovada hisobi bor shifokor topilmadi. Tavsiyani qabulda o‘z shifokoringizga ko‘rsating.</p> : (
            <ul className="space-y-2">
              {doctors.data.map((d) => (
                <li key={d.id}><button type="button" disabled={busy} onClick={() => onPick(d.id)} className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border border-pn-ink/10 bg-pn-ink/5 px-4 text-left disabled:opacity-50">
                  <span><span className="block text-sm font-semibold">{d.full_name}</span><span className="block text-xs text-pn-mute">{d.specialty}</span></span>{busy && <Loader2 className="h-4 w-4 animate-spin" />}
                </button></li>
              ))}
            </ul>
          )}
      </DialogContent>
    </Dialog>
  );
}

function Table() {
  const diet = useDiet();
  const medical = useMedicalContext();
  const log = useWellnessLog();
  const actions = useWellnessActions();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [picker, setPicker] = useState(false);
  const [busy, setBusy] = useState(false);
  useHashScroll(!diet.isLoading && !diet.error);
  if (diet.isLoading) return <PnLoading />;
  if (diet.error) return <PnError retry={() => void diet.refetch()} />;

  const { plan, suggestion } = diet;
  const asked = Number(params.get("table")) as TableNo;
  const viewNo = (params.get("table") != null && TABLE_NUMBERS.includes(asked) ? asked : diet.tableNo) as TableNo | null;
  const previewing = viewNo != null && viewNo !== diet.tableNo;
  const view = (n: TableNo | null) => setParams((prev) => { const next = new URLSearchParams(prev); if (n != null && n !== diet.tableNo) next.set("table", String(n)); else next.delete("table"); return next; }, { replace: true });
  const others = (
    <>
      <div className="flex items-baseline justify-between px-1 pb-2 pt-5"><h2 className="text-sm font-semibold uppercase tracking-wide">{viewNo ? "Boshqa stollar" : "Parhez stollari"}</h2></div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
        {TABLE_NUMBERS.filter((n) => n !== viewNo).map((n) => <button key={n} type="button" onClick={() => view(n)} aria-label={`Parhez stoli №${n}: ${tableOf(n).organ}`} className={`w-24 shrink-0 rounded-[24px] border p-3 text-left ${CHIP[n] ?? "border-pn-gold/35 bg-pn-gold/15 text-pn-gold"}`}><span className="block text-xl font-bold">№{n}</span><span className="block text-xs text-pn-ink/70">{tableOf(n).organ}</span></button>)}
      </div>
    </>
  );

  if (viewNo == null) return (
    <>
      <section className="pn-glass mt-4 p-5">
        <h2 className="text-base font-semibold">{medical.data?.labs.length ? "Tahlillaringiz maxsus parhezni ko‘rsatmadi" : "Tahlil natijalari hali yo‘q"}</h2>
        <p className="mt-2 text-sm text-pn-mute">{medical.data?.labsFailed ? "Tahlillar yuklanmadi — keyinroq qayta urinib ko‘ring." : medical.data?.labs.length ? "Glyukoza, jigar, buyrak va xolesterin ko‘rsatkichlari me’yorda yoki kiritilmagan. Umumiy me’yorlar bo‘yicha yuritishingiz yoki shifokor aytgan stolni tanlashingiz mumkin." : "Tahlil qog‘ozini yuklasangiz, Med AI ko‘rsatkichlarni o‘qiydi va mos parhez stolini taklif qiladi."}</p>
        <Link to="/ai-report-analysis" className={`${pnBtn} mt-4 bg-gradient-to-r from-pn-food to-pn-food-2 text-pn-ink`}>Tahlilni yuklash</Link>
      </section>
      {others}
      <Disclaimer />
    </>
  );

  const table = tableOf(viewNo);
  const reasons = previewing ? [] : plan?.reasons?.length ? plan.reasons : plan ? [] : suggestion?.reasons ?? [];
  const labDate = !previewing && !plan ? suggestion?.labDate : reasons.find((r) => r.date)?.date;
  const status = previewing ? "Ko‘rib chiqilmoqda · tanlanmagan" : plan?.status === "confirmed" ? `Shifokor tasdiqlagan ✓ ${plan.doctor_name ?? ""}` : plan?.status === "pending_doctor" ? "Shifokor tasdiqlashi kutilmoqda" : plan?.status === "declined" ? "Shifokor tasdiqlamadi" : plan?.source === "manual" ? "O‘zingiz tanlagansiz · Shifokor tasdiqlamagan" : "AI tavsiyasi · Shifokor tasdiqlashi kutilmoqda";
  const newer = !previewing && plan && suggestion && suggestion.tableNo !== plan.table_no && plan.status !== "pending_doctor" ? suggestion : null;
  const run = async (job: () => Promise<void>, fail: string) => { setBusy(true); try { await job(); } catch (e) { toast.error(/too_many/.test(String((e as Error)?.message)) ? "Bugun 3 marta so‘rov yuborildi. Ertaga qayta urinib ko‘ring." : /doctor_unavailable/.test(String((e as Error)?.message)) ? "Bu shifokor hozir so‘rov qabul qilmaydi. Boshqasini tanlang." : fail); } finally { setBusy(false); } };
  const choose = (n: TableNo, source: "ai" | "manual", why = suggestion?.tableNo === n ? suggestion.reasons : []) => run(async () => { await actions.savePlan(n, why.length ? "ai" : source, why); view(null); toast.success(`Parhez stoli №${n} tanlandi`); }, "Saqlanmadi. Internetni tekshirib, qayta urinib ko‘ring.");
  const ask = (doctorId: string) => run(async () => {
    const id = plan && ["suggested", "declined"].includes(plan.status) ? plan.id : await actions.savePlan(viewNo, suggestion?.tableNo === viewNo ? "ai" : "manual", suggestion?.tableNo === viewNo ? suggestion.reasons : []);
    await actions.askDoctor(id, doctorId); setPicker(false); toast.success("So‘rov shifokorga yuborildi");
  }, "So‘rov yuborilmadi. Qayta urinib ko‘ring.");
  const today = onDay(log.data?.meals ?? [], dayKey(new Date()));
  const question = `Menga parhez stoli №${viewNo} (${table.purpose.toLowerCase()}) ${plan?.status === "confirmed" ? "shifokor tomonidan tasdiqlangan" : "tavsiya etilgan, shifokor hali tasdiqlamagan"}.${reasons.length ? ` Sabab: ${reasons.map((r) => r.label).join(", ")}.` : ""}${today.length ? ` Bugun yeganlarim: ${today.map((m) => `${MEAL_LABEL[m.meal]} — ${m.name}`).join("; ")}.` : ""} Savolim: `;

  return (
    <>
      <section className="pn-food relative mt-4 overflow-hidden rounded-[24px] p-5" aria-label={`Parhez stoli №${viewNo}`}>
        <span className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-pn-ink/20 blur-2xl" aria-hidden />
        <span className="relative inline-flex items-center gap-1.5 rounded-full border border-pn-gold/60 bg-pn-navy/40 px-2.5 py-1 text-[11px] font-semibold text-pn-gold"><span className="h-1.5 w-1.5 rounded-full bg-pn-gold" />{status}</span>
        <p className="relative mt-4 text-[64px] font-bold leading-none tracking-tight drop-shadow-[0_0_18px_hsl(var(--pn-ink)/0.6)]">№{viewNo}</p>
        <p className="relative mt-2 text-[15px] font-medium leading-snug">{table.purpose}</p>
      </section>

      {previewing && <button type="button" disabled={busy || plan?.status === "pending_doctor"} onClick={() => choose(viewNo, "manual")} className={`${pnBtn} mt-3 w-full bg-pn-ink text-pn-navy`}>{plan?.status === "pending_doctor" ? "Shifokor javobini kuting" : `№${viewNo} stolni tanlash`}</button>}
      {plan?.status === "declined" && !previewing && <p role="status" className="mt-3 rounded-[20px] border border-pn-sugar/40 bg-pn-sugar/10 p-4 text-sm"><b>{plan.doctor_name}</b> bu stolni tasdiqlamadi.{plan.doctor_note ? ` Izoh: ${plan.doctor_note}` : ""}</p>}
      {plan?.status === "confirmed" && plan.doctor_note && !previewing && <p className="mt-3 rounded-[20px] border border-pn-ok/40 bg-pn-ok/10 p-4 text-sm"><b>Shifokor izohi:</b> {plan.doctor_note}</p>}
      {newer && <div className="mt-3 rounded-[20px] border border-pn-gold/40 bg-pn-gold/10 p-4 text-sm"><p>So‘nggi tahlillar bo‘yicha <b>№{newer.tableNo}</b> stol mosroq ko‘rinmoqda.</p><button type="button" disabled={busy} onClick={() => choose(newer.tableNo, "ai", newer.reasons)} className="mt-2 min-h-9 font-semibold text-pn-gold underline">№{newer.tableNo} stolga o‘tish</button></div>}

      {!previewing && (
        <section className="mt-3 rounded-[24px] border border-pn-ink/10 bg-gradient-to-b from-pn-ink/10 to-pn-ink/[0.03] p-4">
          <h2 className="text-base font-semibold">Nega bu stol?</h2>
          {reasons.length ? <>
            <ul className="mt-3 flex flex-wrap gap-2">{reasons.map((r) => <li key={r.label} className="inline-flex min-h-9 items-center rounded-full border border-pn-sugar/40 bg-pn-sugar/15 px-3 text-xs font-medium text-pn-sugar">{r.label}</li>)}</ul>
            {labDate && <p className="mt-3 text-xs text-pn-mute">Tahlil: {date(labDate)}, tibbiy kartangizdagi natijalar</p>}
          </> : <p className="mt-2 text-sm text-pn-mute">Bu stolni o‘zingiz tanlagansiz; tahlil natijalaringiz uni ko‘rsatmagan. Shifokor bilan kelishib oling.</p>}
        </section>
      )}

      <div className="mt-3 grid grid-cols-2 gap-3">
        <section className="rounded-[24px] border border-pn-ok/30 bg-gradient-to-b from-pn-ok/15 to-pn-ink/[0.03] p-4 shadow-[0_0_28px_-8px_hsl(var(--pn-ok)/0.4)]">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-pn-ok"><span className="h-2.5 w-2.5 rounded-full bg-pn-ok shadow-[0_0_8px_hsl(var(--pn-ok))]" />Mumkin</h2>
          <ul className="mt-3 space-y-2 text-sm">{table.allowed.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>
        <section className="rounded-[24px] border border-pn-sport/30 bg-gradient-to-b from-pn-sport/15 to-pn-ink/[0.03] p-4 shadow-[0_0_28px_-8px_hsl(var(--pn-sport)/0.4)]">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-pn-sugar"><span className="h-2.5 w-2.5 rounded-full bg-pn-sport shadow-[0_0_8px_hsl(var(--pn-sport))]" />Cheklang</h2>
          <ul className="mt-3 space-y-2 text-sm">{table.limited.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>
      </div>

      <section id="menyu" className="mt-3 scroll-mt-20 overflow-hidden rounded-[24px] border border-pn-ink/15 bg-pn-ink/[0.07]">
        <h2 className="px-4 pb-1 pt-4 text-base font-semibold">Bugungi menyu</h2>
        <ul>{MEAL_ORDER.map((m, i) => { const [Icon, tone] = MEAL_ICON[i]; return (
          <li key={m} className="flex min-h-14 items-center gap-3 border-b border-pn-ink/10 px-4 py-3 last:border-0"><span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${tone}`}><Icon className="h-4 w-4" /></span><span className="w-16 shrink-0 text-xs font-medium text-pn-mute">{MEAL_LABEL[m].split(" ")[0]}</span><span className="text-sm">{table.menu[m]}</span></li>
        ); })}</ul>
      </section>

      {others}

      <div className="mt-6 grid gap-2">
        {!previewing && (plan?.status === "confirmed"
          ? <p className="grid min-h-12 place-items-center rounded-[24px] border border-pn-ok/40 bg-pn-ok/10 text-sm font-semibold text-pn-ok">Tasdiqlangan ✓ {plan.reviewed_at ? date(plan.reviewed_at) : ""}</p>
          : plan?.status === "pending_doctor"
            ? <p className="grid min-h-12 place-items-center rounded-[24px] border border-pn-gold/40 bg-pn-gold/10 px-4 text-center text-sm font-semibold text-pn-gold">So‘rov yuborilgan · {plan.doctor_name}</p>
            : <button type="button" disabled={busy} onClick={() => setPicker(true)} className="h-12 w-full rounded-[24px] bg-gradient-to-r from-pn-food to-pn-food-2 text-sm font-semibold text-pn-ink shadow-[0_8px_24px_-8px_hsl(var(--pn-food-2)/0.7)] disabled:opacity-50">{plan?.status === "declined" ? "Boshqa shifokorga tasdiqlatish" : "Shifokorga tasdiqlatish"}</button>)}
        <button type="button" onClick={() => navigate("/ai-dietolog", { state: { homeSymptomDraft: question } })} className={`${pnGhost} h-12 w-full !rounded-[24px]`}>AI Dietologga savol</button>
      </div>
      <Disclaimer>Tavsiya tashxis emas. Yakuniy parhezni shifokor belgilaydi.</Disclaimer>
      <DoctorPicker open={picker} onOpenChange={setPicker} onPick={ask} busy={busy} />
    </>
  );
}

export default function DietTablePage() {
  return <PnPage title="Parhez stoli" fallback="/nutrition"><PnGate next="/nutrition/diet-table"><Table /></PnGate></PnPage>;
}

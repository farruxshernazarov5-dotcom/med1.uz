import { usePaymentLegalGate } from "@/hooks/usePaymentLegalGate";
import DoctorDialogContent from "./DoctorDialogContent";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { Dialog, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { isNativeApp, openCheckout, publicOrigin } from "@/lib/nativeApp";
import CalendarEventButton from "./CalendarEventButton";
import { appointmentCalendarEvent } from "@/lib/calendarEvent";
import { getClickMiniAppState, installClickMiniApp } from "@/lib/clickMiniApp";
import { formatUzs } from "@/data/doctorServiceTemplates";
import NasiyaPaymentPanel from "@/components/payments/NasiyaPaymentPanel";
import { formatUzumPaymentError } from "@/lib/paymentStatus";
import DoctorDatePicker from "./DoctorDatePicker";
import { fetchDoctorCalendar, type DayAvailability } from "@/lib/doctorAvailability";
import {
  Calendar, Clock, CreditCard, CheckCircle2, Loader2, ChevronRight, ChevronLeft,
  Banknote, Smartphone, QrCode, Download,
} from "lucide-react";

export interface BookableService {
  id?: string | null;
  name: string;
  description?: string | null;
  price: number;
  duration_minutes: number;
  is_package?: boolean;
  sessions_count?: number;
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  doctorId: string;
  doctorName: string;
  doctorSlug: string;
  services: BookableService[];
  initialService?: BookableService | null;
  initialDate?: string;
  initialTime?: string;
}

const PAY_METHODS = [
  { id: "cash", label: "Klinikada naqd/karta", icon: Banknote, hint: "Qabul kuni to'lanadi" },
  { id: "click", label: "Click", icon: Smartphone, hint: "Onlayn to'lov havolasi yuboriladi" },
  { id: "payme", label: "Payme", icon: CreditCard, hint: "Onlayn to'lov havolasi yuboriladi" },
  { id: "uzum", label: "Uzum Bank", icon: CreditCard, hint: "Uzum Bank orqali tezkor onlayn to'lov" },
  { id: "paynet", label: "Paynet (naqd / bankomat / ilova)", icon: Banknote, hint: "Bankomat, infokiosk yoki Paynet ilovasida telefon raqami orqali" },
  { id: "uzum_nasiya", label: "Uzum Nasiya", icon: CreditCard, hint: "3, 6 yoki 12 oy · bank jadvali bo‘yicha" },
];

export default function DoctorBookingWizard({ open, onOpenChange, doctorId, doctorName, doctorSlug, services, initialService, initialDate = "", initialTime = "" }: Props) {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [service, setService] = useState<BookableService | null>(initialService ?? null);
  const [date, setDate] = useState<string>("");
  const [time, setTime] = useState<string>("");
  const [taken, setTaken] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("+998");
  const [notes, setNotes] = useState("");
  const [pay, setPay] = useState("cash");
  const { requestLegal, legalModal } = usePaymentLegalGate("doctor_appointment");
  const [saving, setSaving] = useState(false);
  const [booking, setBooking] = useState<any>(null);
  const [qr, setQr] = useState<string>("");
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [checkoutUrl, setCheckoutUrl] = useState<string>("");
  const [payState, setPayState] = useState<"idle" | "awaiting" | "paid" | "failed">("idle");
  const [payError, setPayError] = useState<string | null>(null);
  const [nasiyaReady, setNasiyaReady] = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    let active = true;
    void supabase.functions.invoke("uzum-nasiya", { body: { action: "availability" } }).then(({ data }) => {
      if (active) setNasiyaReady(data?.configured === true);
    });
    return () => { active = false; };
  }, [open, user]);

  const [calendarDays, setCalendarDays] = useState<DayAvailability[]>([]);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarError, setCalendarError] = useState(false);
  useEffect(() => {
    if (!open) return;
    let active = true; setCalendarLoading(true); setCalendarError(false);
    void fetchDoctorCalendar(doctorId, 14).then(days => { if (active) setCalendarDays(days); })
      .catch(() => { if (active) { setCalendarDays([]); setCalendarError(true); } })
      .finally(() => { if (active) setCalendarLoading(false); });
    return () => { active = false; };
  }, [open, doctorId]);
  const chosenDay = calendarDays.find(day => day.date === date);

  useEffect(() => {
    if (open) {
      setStep(1);
      setService(initialService ?? null);
      setBooking(null); setQr("");
      setDate(initialDate); setTime(initialTime);
      setPaymentId(null); setCheckoutUrl(""); setPayState("idle");
    }
  }, [open, initialService, initialDate, initialTime]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from("profiles").select("full_name, phone").eq("id", user.id).maybeSingle();
      if (data) {
        setName((prev) => prev || data.full_name || "");
        setPhone((prev) => (prev === "+998" ? data.phone || "+998" : prev));
      }
    })();
  }, [user]);

  useEffect(() => {
    if (!date) { setTaken([]); return; }
    (async () => {
      const { data } = await supabase
        .from("doctor_ext_appointments")
        .select("appointment_time")
        .eq("doctor_id", doctorId)
        .eq("appointment_date", date)
        .neq("status", "cancelled");
      setTaken((data || []).map((r: any) => String(r.appointment_time).slice(0, 5)));
    })();
  }, [date, doctorId]);

  // Poll payment status after redirect to Click/Payme
  useEffect(() => {
    if (!paymentId || payState !== "awaiting") return;
    const t = setInterval(async () => {
      if (pay === "uzum_nasiya") await supabase.functions.invoke("uzum-nasiya", { body: { action: "check", payment_id: paymentId } });
      const { data } = await supabase.from("platform_payments").select("status").eq("id", paymentId).maybeSingle();
      if (data?.status === "paid" || data?.status === "completed") {
        setPayState("paid");
        setBooking((b: any) => (b ? { ...b, payment_status: "paid", status: "confirmed" } : b));
        toast({ title: "To'lov qabul qilindi", description: "Bron tasdiqlandi" });
      } else if (data && ["cancelled", "failed", "expired"].includes(data.status)) {
        setPayState("failed");
        toast({ title: "To'lov amalga oshmadi", description: "Bron bekor qilindi", variant: "destructive" });
      }
    }, 5000);
    return () => clearInterval(t);
  }, [paymentId, payState, pay]);

  const startOnlinePayment = async (appointment: any) => {
    setPayError(null);
    const fn =
      pay === "uzum_nasiya"
        ? "uzum-nasiya"
        : pay === "uzum"
          ? "uzum-create-invoice"
          : pay === "payme"
            ? "payme-create-invoice"
            : "click-create-invoice";
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${fn}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session?.access_token}`,
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      },
      body: JSON.stringify({
        action: "start",
        amount: appointment.price,
        purpose: "doctor_appointment",
        reference_id: appointment.id,
        return_url: `${publicOrigin()}/doctors/ext/${doctorSlug}?booking=${appointment.booking_code}`,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.checkout_url) {
      setPayState("failed");
      const friendly = pay === "uzum" ? formatUzumPaymentError(json.error) : json.error || "Qayta urinib ko'ring";
      setPayError(friendly);
      toast({ title: "To'lov havolasi yaratilmadi", description: friendly, variant: "destructive" });
      return;
    }
    setPaymentId(json.payment?.id ?? null);
    setCheckoutUrl(json.checkout_url);
    setPayState("awaiting");
    await launchCheckout(json.checkout_url);
  };

  const launchCheckout = async (url: string) => {
    try {
      await installClickMiniApp();
      if (isNativeApp() || getClickMiniAppState().active) await openCheckout(url);
      else window.open(url, "_blank", "noopener");
    } catch (error) {
      toast({ title: "To‘lov sahifasi ochilmadi", description: error instanceof Error ? error.message : "Qayta urinib ko‘ring", variant: "destructive" });
    }
  };

  const submit = async () => {
    if (!user) { toast({ title: "Tizimga kirish talab qilinadi", variant: "destructive" }); return; }
    if (!service || !date || !time) return;
    if (!/^\+998\d{9}$/.test(phone.replace(/\s/g, ""))) {
      toast({ title: "Telefon formati: +998XXXXXXXXX", variant: "destructive" }); return;
    }
    if (!name.trim()) { toast({ title: "Ismingizni kiriting", variant: "destructive" }); return; }
    if (!(await requestLegal())) return;

    setSaving(true);
    // Atomic slot booking — prevents double booking at the database level
    const { data, error } = await supabase.rpc("book_doctor_ext_slot", {
      _doctor_id: doctorId,
      _service_id: service.id ?? null,
      _service_name: service.name,
      _appointment_date: date,
      _appointment_time: time,
      _duration_minutes: service.duration_minutes,
      _patient_name: name.trim(),
      _patient_phone: phone.replace(/\s/g, ""),
      _notes: notes.trim(),
      _price: service.price,
      _payment_method: pay,
    });
    setSaving(false);

    if (error) {
      const msg = String(error.message || "");
      if (msg.includes("slot_taken")) {
        toast({ title: "Bu vaqt band qilindi", description: "Boshqa vaqtni tanlang", variant: "destructive" });
        setTaken((t) => Array.from(new Set([...t, time])));
        setTime("");
        setStep(2);
        return;
      }
      toast({ title: "Bron qilinmadi", description: msg.includes("past_date") ? "O'tgan sana tanlab bo'lmaydi" : msg, variant: "destructive" });
      return;
    }

    const appointment: any = Array.isArray(data) ? data[0] : data;
    setBooking(appointment);
    const url = `${publicOrigin()}/doctors/ext/${doctorSlug}?booking=${appointment.booking_code}`;
    setQr(await QRCode.toDataURL(url, { width: 320, margin: 1 }));
    setStep(5);
    toast({ title: "Qabul bron qilindi", description: `Kod: ${appointment.booking_code}` });

    if (pay !== "cash" && pay !== "paynet" && pay !== "uzum_nasiya") await startOnlinePayment(appointment);
  };


  const validTime = chosenDay?.slots.some(slot => slot.time === time && !slot.taken && !slot.past && !taken.includes(time));
  const canNext = step === 1 ? !!service : step === 2 ? !calendarLoading && !calendarError && validTime : step === 3 ? !!name.trim() && !!phone : true;

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DoctorDialogContent className="max-w-lg max-h-[92vh] overflow-y-auto max-sm:block max-sm:space-y-4">
        <DialogHeader>
          <DialogTitle className="text-base">Onlayn qabulga yozilish — {doctorName}</DialogTitle>
        </DialogHeader>

        {step < 5 && (
          <div className="flex items-center gap-1 mb-2">
            {["Xizmat", "Sana/vaqt", "Ma'lumot", "To'lov"].map((s, i) => (
              <div key={s} className="flex-1">
                <div className={`h-1.5 rounded-full ${i + 1 <= step ? "bg-primary" : "bg-muted"}`} />
                <p className={`text-[10px] mt-1 ${i + 1 === step ? "text-primary font-semibold" : "text-muted-foreground"}`}>{s}</p>
              </div>
            ))}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-2">
            {services.map((s, i) => (
              <Button variant="outline" key={s.id ?? i} onClick={() => setService(s)}
                className={`block h-auto w-full whitespace-normal text-left p-3 rounded-lg border transition ${service?.name === s.name ? "border-primary bg-primary/5" : "hover:bg-muted/50"}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{s.name}</p>
                    {s.description && <p className="text-xs text-muted-foreground mt-0.5">{s.description}</p>}
                    <div className="flex gap-2 mt-1.5">
                      <Badge variant="outline" className="text-[10px]"><Clock className="w-3 h-3 mr-1" />{s.duration_minutes} min</Badge>
                      {s.is_package && <Badge className="text-[10px]">Paket · {s.sessions_count} seans</Badge>}
                    </div>
                  </div>
                  <span className="text-sm font-bold text-primary whitespace-nowrap">{formatUzs(s.price)}</span>
                </div>
              </Button>
            ))}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold mb-2 flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Sanani tanlang</p>
              {calendarLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : calendarError ? <p role="alert" className="text-sm text-destructive">Qabul vaqtlari yuklanmadi. Oynani qayta oching.</p> : <DoctorDatePicker value={date} dates={calendarDays.filter(day => !day.closed).map(day => day.date)} onChange={value => { setDate(value); setTime(""); }} />}
            </div>
            {date && (
              <div>
                <p className="text-xs font-semibold mb-2 flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Vaqtni tanlang</p>
                <div className="grid grid-cols-3 min-[400px]:grid-cols-4 gap-2">
                  {chosenDay?.slots.map((slot) => {
                    const t = slot.time;
                    const busy = slot.taken || slot.past || taken.includes(t);
                    return (
                      <Button variant="outline" key={t} disabled={busy} onClick={() => setTime(t)}
                        className={`min-h-11 py-2 rounded-lg border text-xs ${busy ? "opacity-40 line-through cursor-not-allowed" : time === t ? "border-primary bg-primary/10 font-bold" : "hover:bg-muted/50"}`}>
                        {t}
                      </Button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold">Bemor F.I.SH.</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ism Familiya" />
            </div>
            <div>
              <label className="text-xs font-semibold">Telefon</label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+998901234567" />
            </div>
            <div>
              <label className="text-xs font-semibold">Shikoyat / izoh (ixtiyoriy)</label>
              <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Qisqa shikoyatingiz..." />
            </div>
          </div>
        )}

        {step === 5 && booking && pay === "uzum_nasiya" && <NasiyaPaymentPanel amount={Number(booking.price)} purpose="doctor_appointment" referenceId={booking.id} onPaid={() => { setPayState("paid"); setBooking((b: any) => b ? { ...b, payment_status: "paid", status: "confirmed" } : b); }} />}

        {step === 4 && service && (
          <div className="space-y-3">
            <div className="p-3 rounded-lg bg-muted/40 text-sm space-y-2 [&>div]:grid [&>div]:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] [&>div]:gap-3 [&>div>span:last-child]:break-words [&>div>span:last-child]:text-right">
              <div className="flex justify-between"><span className="text-muted-foreground">Xizmat</span><span className="font-medium">{service.name}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Sana</span><span className="font-medium">{date} {time}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Bemor</span><span className="font-medium">{name}</span></div>
              <div className="flex justify-between border-t pt-1 mt-1"><span className="text-muted-foreground">{pay === "uzum_nasiya" ? "Xizmat narxi" : "Jami"}</span><span className="font-bold text-primary">{formatUzs(service.price)}</span></div>
            </div>
            <div className="space-y-2">
              {PAY_METHODS.map((m) => (
                <Button key={m.id} variant="outline" disabled={m.id === "uzum_nasiya" && !nasiyaReady} onClick={() => setPay(m.id)}
                  className={`w-full h-auto whitespace-normal flex items-center gap-3 p-3 rounded-lg border text-left ${pay === m.id ? "border-primary bg-primary/5" : "hover:bg-muted/50"}`}>
                  <m.icon className="w-4 h-4 text-primary" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{m.label}</p>
                    <p className="text-[11px] text-muted-foreground">{m.id === "uzum_nasiya" && !nasiyaReady ? "Uzum ulanishi kutilmoqda" : m.hint}</p>
                  </div>
                </Button>
              ))}
            </div>
            {pay === "uzum_nasiya" && <p className="text-xs text-muted-foreground">Bron saqlangach muddat va bankning yakuniy summasi tanlanadi.</p>}
            {pay === "paynet" && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/25 p-3 text-xs space-y-1">
                <p className="font-semibold text-emerald-900 dark:text-emerald-200">Paynet bankomat (naqd pul) yoki ilova orqali to'lash</p>
                <p className="text-muted-foreground">Xizmat: <b className="text-foreground">MED ALL (kod: 10424)</b> · Telefon: <b className="font-mono text-foreground">{phone}</b> · Summa: <b className="text-foreground">{formatUzs(service.price)}</b></p>
              </div>
            )}

          </div>
        )}

        {step === 5 && booking && (
          <div className="text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-medical-green mx-auto" />
            <div>
              <p className="font-bold">Qabul tasdiqlash uchun yuborildi</p>
              <p className="text-xs text-muted-foreground">Klinikada QR kodni ko'rsatasiz</p>
            </div>
            {qr && <img src={qr} alt={`Bron kodi ${booking.booking_code}`} className="w-44 h-44 mx-auto rounded-xl border bg-white p-2" />}
            <p className="text-sm font-mono font-bold tracking-widest">{booking.booking_code}</p>
            <div className="text-xs text-muted-foreground">{booking.service_name} · {booking.appointment_date} {String(booking.appointment_time).slice(0, 5)}</div>
            <CalendarEventButton event={() => appointmentCalendarEvent({ id: booking.id, source: "doctor_ext_appointments", date: booking.appointment_date, time: booking.appointment_time, title: doctorName, subtitle: booking.service_name, duration: booking.duration_minutes })} />
            <Button asChild variant="link"><Link to={`/doctors/ext/${doctorSlug}?booking=${booking.booking_code}`} onClick={() => onOpenChange(false)}>Qabul va to‘lov ma’lumotlari</Link></Button>

            {pay === "paynet" && (
              <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/25 text-xs space-y-1 text-left">
                <p className="font-semibold text-emerald-900 dark:text-emerald-200">Paynet orqali to'lash tartibi</p>
                <p>Paynet bankomati (naqd pul), shoxobcha yoki ilovasida <b>MED ALL (10424)</b> xizmatini tanlab, <b className="font-mono">{phone}</b> raqamiga <b>{formatUzs(booking.price)}</b> to'lang.</p>
              </div>
            )}
            {pay !== "cash" && pay !== "paynet" && pay !== "uzum_nasiya" && (
              <div className={`p-3 rounded-xl border text-sm ${
                payState === "paid" ? "bg-medical-green/10 border-medical-green/20"
                : payState === "failed" ? "bg-destructive/10 border-destructive/20"
                : "bg-yellow-500/10 border-yellow-500/20"}`}>
                {payState === "paid" ? (
                  <div className="space-y-1">
                    <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Muvaffaqiyatli</Badge>
                    <p className="font-medium text-medical-green">To'lov qabul qilindi — bron tasdiqlandi ✓</p>
                  </div>
                ) : payState === "failed" ? (
                  <div className="space-y-2">
                    <Badge variant="destructive">Bekor qilingan</Badge>
                    <p className="font-medium text-destructive">
                      {payError || (pay === "uzum" ? "Uzum Bank to'lovi bekor qilindi yoki amalga oshmadi." : "To'lov amalga oshmadi.")}
                    </p>
                    <Button size="sm" variant="outline" className="gap-2" onClick={() => void startOnlinePayment(booking)}>
                      <CreditCard className="w-4 h-4" /> Qayta urinish
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">Kutilmoqda</Badge>
                    <p className="flex items-center justify-center gap-2 text-yellow-700">
                      <Loader2 className="w-4 h-4 animate-spin" /> To'lov kutilmoqda...
                    </p>
                    {checkoutUrl && (
                        <Button size="sm" variant="outline" className="gap-2" onClick={() => void launchCheckout(checkoutUrl)}>
                          <CreditCard className="w-4 h-4" /> To'lov sahifasini ochish
                        </Button>
                    )}
                  </div>
                )}
              </div>
            )}
            <div className="flex gap-2 justify-center">
              {qr && (
                <a href={qr} download={`med1-bron-${booking.booking_code}.png`}>
                  <Button size="sm" variant="outline" className="gap-2"><Download className="w-4 h-4" /> QR yuklab olish</Button>
                </a>
              )}
              <Button size="sm" onClick={() => onOpenChange(false)} className="gap-2"><QrCode className="w-4 h-4" /> Yopish</Button>
            </div>
          </div>
        )}

        {step < 5 && (
          <div className="relative flex justify-between gap-2 border-t bg-background py-3 [&>button]:min-h-11 [&>button:last-child]:flex-1">
            <Button variant="ghost" size="sm" disabled={step === 1} onClick={() => setStep((s) => s - 1)} className="gap-1">
              <ChevronLeft className="w-4 h-4" /> Orqaga
            </Button>
            {step < 4 ? (
              <Button size="sm" disabled={!canNext} onClick={() => setStep((s) => s + 1)} className="gap-1">
                Keyingi <ChevronRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button size="sm" disabled={saving} onClick={submit} className="gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} Tasdiqlash
              </Button>
            )}
          </div>
        )}
        {!user && step < 5 && (
          <p className="text-xs text-muted-foreground text-center">
            Bron qilish uchun <Link to="/auth" className="text-primary underline">tizimga kiring</Link>.
          </p>
        )}
      </DoctorDialogContent>
    </Dialog>
    {legalModal}
    </>
  );
}

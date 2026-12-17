import { useEffect, useState, useSyncExternalStore } from "react";
import { Bell, CalendarClock, Check, Clock, LayoutGrid, FlaskConical, Fingerprint, Pill, Plus, Smartphone, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { getNativePushStatus, initNativePush, subscribeNativePush } from "@/lib/nativePush";
import { isNativeApp } from "@/lib/nativeApp";
import CalendarEventButton from "@/components/doctors/CalendarEventButton";
import { reminderCalendarEvent } from "@/lib/calendarEvent";
import {
  biometricAvailable, cancelReminder, ensureNotificationPermission, isBiometricLockEnabled, isLabAlertsEnabled,
  listReminders, scheduleMedication, snoozeReminder, scheduleTestReminder, ensureExactAlarms, setBiometricLockEnabled, setLabAlertsEnabled, syncAppointmentReminders,
  verifyBiometric, type PendingReminder, REMINDER_SOUNDS, getReminderSound, setReminderSound, previewReminderSound, ensureReminderChannel, type ReminderSoundId,
} from "@/lib/nativeHealth";

const SoundPicker = () => {
  const [cur, setCur] = useState<ReminderSoundId>(getReminderSound());
  const pick = async (id: ReminderSoundId) => { setCur(id); setReminderSound(id); previewReminderSound(id); await ensureReminderChannel(); };
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Bell className="h-5 w-5 text-primary" /> Eslatma ovozi</CardTitle></CardHeader>
      <CardContent className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {REMINDER_SOUNDS.map((s) => (
          <Button key={s.id} variant={cur === s.id ? "default" : "outline"} className="justify-start" aria-pressed={cur === s.id} onClick={() => void pick(s.id)}>{s.label}</Button>
        ))}
        <p className="text-xs text-muted-foreground sm:col-span-2">Tanlangan ovoz yangi eslatmalarga qo‘llanadi. Tanlaganda namunasi chalinadi.</p>
      </CardContent>
    </Card>
  );
};
import { doseKey, getTakenToday, requestWidgetPin, requestWidgetRefresh, setDoseTaken, widgetStatus } from "@/lib/homeWidget";
import { fetchPatientVisits, isVisitOpen, visitDate } from "@/lib/patientRecords";
import { PermissionDeniedDialog, type PermissionKind } from "@/components/mobile/PermissionDeniedDialog";

const LabAlertsCard = () => {
  const [on, setOn] = useState(isLabAlertsEnabled());
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><FlaskConical className="h-5 w-5 text-medical-green" /> Tahlil natijasi tayyor bo‘lganda</CardTitle></CardHeader>
      <CardContent className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Klinika yoki diagnostika markazi natijani kiritgan zahoti xabar beramiz.</p>
        <Switch checked={on} onCheckedChange={(v) => { setLabAlertsEnabled(v); setOn(v); }} aria-label="Tahlil natijasi bildirishnomasi" />
      </CardContent>
    </Card>
  );
};

/** Medication + appointment push reminders, lab-ready alerts and biometric lock. */
export const NativeHealthSettings = () => {
  const { user } = useAuth();
  const [reminders, setReminders] = useState<PendingReminder[]>([]);
  const [name, setName] = useState("");
  const [dose, setDose] = useState("");
  const [times, setTimes] = useState<string[]>(["08:00"]);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("all");
  const [bio, setBio] = useState({ ok: false, label: "" });
  const [bioOn, setBioOn] = useState(isBiometricLockEnabled());
  const [denied, setDenied] = useState<PermissionKind | null>(null);
  const [retryAction, setRetryAction] = useState<(() => void) | null>(null);
  const native = isNativeApp();
  const pushStatus = useSyncExternalStore(subscribeNativePush, getNativePushStatus);

  const askPermission = (kind: PermissionKind, retry: () => void) => {
    setDenied(kind);
    setRetryAction(() => retry);
  };

  // "Ichdim" marks come from the same store the home screen widget writes; null on builds without the widget.
  const [taken, setTaken] = useState<Set<string> | null>(null);
  const [widget, setWidget] = useState<{ placed: boolean; canPin: boolean } | null>(null);
  const refresh = async () => { setReminders(await listReminders()); setTaken(await getTakenToday()); };
  useEffect(() => {
    if (!native) return;
    void refresh(); void biometricAvailable().then(setBio); void widgetStatus().then(setWidget);
    // The widget may have been pressed while the app was in the background.
    const onVisible = () => { if (document.visibilityState === "visible") { void getTakenToday().then(setTaken); void widgetStatus().then(setWidget); } };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [native]);
  const toggleTaken = async (r: PendingReminder) => {
    const key = doseKey(r);
    const next = !taken?.has(key);
    try { await setDoseTaken(key, next); setTaken(await getTakenToday()); }
    catch { toast({ title: "Belgilab bo‘lmadi", variant: "destructive" }); }
  };
  const addWidget = async () => {
    const started = await requestWidgetPin();
    toast(started
      ? { title: "Vidjetni joylashni tasdiqlang", description: "Telefon so‘ragan oynada “Qo‘shish” ni bosing." }
      : { title: "Vidjetni qo‘lda qo‘shing", description: "Bosh ekranning bo‘sh joyini bosib turing → Vidjetlar → Med ALL." });
  };

  if (!native) {
    return (
      <div className="space-y-4">
        <Card><CardContent className="flex items-start gap-3 p-4 text-sm text-muted-foreground">
          <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <span>Telefonga keladigan dori va qabul eslatmalari hamda Face ID / barmoq izi bilan kirish <b className="text-foreground">MED ALL mobil ilovasida</b> ishlaydi. Saytda esa qabul yaqinlashganda va tahlil tayyor bo‘lganda shu sahifada ogohlantirish chiqadi.</span>
        </CardContent></Card>
        <LabAlertsCard />
      </div>
    );
  }

  const addMed = async () => {
    if (!name.trim() || times.length === 0 || busy) return;
    if (!(await ensureNotificationPermission())) { askPermission("notifications", () => void addMed()); return; }
    setBusy(true);
    try {
      const n = await scheduleMedication(name.trim(), dose.trim(), times);
      toast({ title: "Eslatma qo‘shildi", description: `Har kuni ${n} marta eslatiladi` });
      setName(""); setDose(""); setTimes(["08:00"]); await refresh(); requestWidgetRefresh();
    } catch (e) { toast({ title: e instanceof Error ? e.message : "Eslatma qo‘shilmadi", variant: "destructive" }); }
    finally { setBusy(false); }
  };

  const syncAppts = async () => {
    if (!user) return;
    if (!(await ensureNotificationPermission())) { askPermission("notifications", () => void syncAppts()); return; }
    const { visits, failed } = await fetchPatientVisits(user.id);
    if (failed && !visits.length) { toast({ title: "Qabullarni yuklab bo‘lmadi", variant: "destructive" }); return; }
    const items = visits.filter((v) => isVisitOpen(v) && visitDate(v).getTime() > Date.now()).map((v) => ({ id: v.id, when: visitDate(v), label: v.title }));
    const n = await syncAppointmentReminders(items);
    toast({ title: "Qabul eslatmalari yangilandi", description: items.length ? `${items.length} ta qabul, ${n} ta eslatma` : "Kelgusi qabul topilmadi" });
    void refresh(); requestWidgetRefresh();
  };

  const testReminder = async () => {
    if (!(await ensureNotificationPermission())) { askPermission("notifications", () => void testReminder()); return; }
    const exact = await ensureExactAlarms();
    await scheduleTestReminder();
    toast({ title: "Sinov eslatmasi 10 soniyadan keyin keladi", description: exact ? "Ilovani yopib ham kutib ko‘rishingiz mumkin." : "Sozlamalarda “Signal va eslatmalar” ruxsatini yoqing, aks holda eslatmalar kechikadi." });
  };

  const toggleBio = async (on: boolean) => {
    if (on && !(await verifyBiometric())) { askPermission("biometric", () => void toggleBio(true)); return; }
    setBiometricLockEnabled(on); setBioOn(on);
  };

  return (
    <div className="space-y-4">
      <PermissionDeniedDialog kind={denied} onClose={() => setDenied(null)} onRetry={() => retryAction?.()} />
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="space-y-2 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold"><Bell className="h-4 w-4 text-primary" /> Eslatmalar ovoz bilan keladi</p>
          <p className="text-xs text-muted-foreground">Xiaomi, Samsung va boshqa telefonlarda Sozlamalar → Ilovalar → Med ALL → Batareya bo‘limida “Cheklovsiz” ni tanlang, aks holda tizim eslatmani to‘xtatishi mumkin.</p>
          <Button variant="outline" className="w-full" onClick={testReminder}>Sinov eslatmasini yuborish (10 soniya)</Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Ilova yopiq bo‘lgandagi xabarlar</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p role="status" className="text-sm">{pushStatus === 'ready' ? 'Qurilma xabarlarni qabul qilish uchun ro‘yxatdan o‘tdi.' : pushStatus === 'denied' ? 'Bildirishnoma ruxsati o‘chirilgan. Telefon sozlamalarida Med ALL uchun yoqing.' : pushStatus === 'registering' ? 'Qurilma ulanmoqda…' : 'Qurilma xabarlar xizmatiga ulanmagan. Internetni tekshirib, qayta ulang.'}</p>
          <Button variant="outline" className="w-full" disabled={pushStatus === 'registering'} onClick={() => void initNativePush()}>Bildirishnomalarni qayta ulash</Button>
          <p className="text-xs text-muted-foreground">Gapiradigan xabar uchun telefon sozlamalarida Med ALL → Bildirishnomalar → “Med ALL ovozli xabar” kanalining ovozi yoqilganini tekshiring. Internet va bildirishnoma ruxsati kerak. Batareya cheklovlarini olib tashlang va avtomatik ishga tushishga ruxsat bering. “Majburan to‘xtatish” bosilsa, ilovani qayta ochmaguncha xabar kelmaydi.</p>
        </CardContent>
      </Card>
      <SoundPicker />
      <Card>
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Pill className="h-5 w-5 text-medical-green" /> Dori ichish eslatmasi</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <Input placeholder="Dori nomi" value={name} onChange={(e) => setName(e.target.value)} />
          <Input placeholder="Doza (masalan: 1 tabletka)" value={dose} onChange={(e) => setDose(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            {times.map((t, i) => (
              <div key={i} className="flex items-center gap-1">
                <Input type="time" className="w-28" value={t} onChange={(e) => setTimes(times.map((x, j) => (j === i ? e.target.value : x)))} />
                {times.length > 1 && <Button size="icon" variant="ghost" onClick={() => setTimes(times.filter((_, j) => j !== i))} aria-label="Vaqtni olib tashlash"><X className="h-4 w-4" /></Button>}
              </div>
            ))}
            {times.length < 6 && <Button variant="outline" size="sm" onClick={() => setTimes([...times, "20:00"])}><Plus className="mr-1 h-4 w-4" /> Vaqt</Button>}
          </div>
          <Button className="w-full" onClick={addMed} disabled={!name.trim() || busy}>{busy ? "Saqlanmoqda…" : "Eslatmani yoqish"}</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><CalendarClock className="h-5 w-5 text-primary" /> Shifokor qabuli eslatmasi</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm text-muted-foreground">Qabuldan 1 kun va 1 soat oldin bildirishnoma keladi. Ilova ochilganda avtomatik yangilanadi.</p>
          <Button variant="outline" className="w-full" onClick={syncAppts}>Qabullarimni hozir sinxronlash</Button>
        </CardContent>
      </Card>

      <LabAlertsCard />

      <Card>
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Fingerprint className="h-5 w-5 text-primary" /> Tibbiy kartaga xavfsiz kirish</CardTitle></CardHeader>
        <CardContent className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">{bio.ok ? `Tahlillar, retseptlar va tarixni ${bio.label} bilan himoyalash` : "Qurilmada Face ID yoki barmoq izi sozlanmagan"}</p>
          <Switch checked={bioOn} disabled={!bio.ok} onCheckedChange={toggleBio} aria-label="Biometrik himoya" />
        </CardContent>
      </Card>

      {widget && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><LayoutGrid className="h-5 w-5 text-primary" /> Bosh ekran vidjeti</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm text-muted-foreground">Telefon bosh ekranida salomatlik bali, keyingi dori vaqti va bugungi qabul vaqti ko‘rinadi. Maxfiylik uchun dori va shifokor nomlari ko‘rsatilmaydi. “Ichdim” tugmasi ilovani ochmasdan belgilaydi.</p>
            <Button variant="outline" className="w-full" onClick={() => void addWidget()}>{widget.placed ? "Yana bitta vidjet qo‘shish" : "Vidjetni bosh ekranga qo‘shish"}</Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Bell className="h-5 w-5 text-medical-orange" /> Faol eslatmalar ({reminders.length})</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <label className="flex items-center gap-2 text-sm">Tur<select aria-label="Eslatma turi" className="h-11 min-w-0 flex-1 rounded-md border border-input bg-background px-3" value={filter} onChange={e => setFilter(e.target.value)}><option value="all">Barchasi</option><option value="med">Dorilar</option><option value="appt">Qabullar</option><option value="preg">Homiladorlik</option></select></label>
          {reminders.length === 0 && <p className="text-sm text-muted-foreground">Hozircha faol eslatma yo‘q. Yuqorida dori qo‘shing yoki qabullarni sinxronlang.</p>}
          {reminders.filter(r => filter === "all" || r.kind === filter).map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-2 rounded-lg border border-border p-2 text-sm">
              <div className="min-w-0 flex-1"><p className="break-words font-medium">{r.title}</p><p className="text-xs text-muted-foreground break-words">{r.body}</p><p className="text-xs text-primary">{r.time ? `Har kuni ${r.time}` : r.at ? new Date(r.at).toLocaleString("uz-UZ") : ""}</p>
                {taken && r.kind === "med" && r.time && (
                  <Button size="sm" variant={taken.has(doseKey(r)) ? "secondary" : "default"} className="mt-1.5 h-8 gap-1" aria-pressed={taken.has(doseKey(r))} onClick={() => void toggleTaken(r)}>
                    <Check className="h-3.5 w-3.5" /> {taken.has(doseKey(r)) ? "Bugun ichildi" : "Ichdim"}
                  </Button>
                )}
              </div>
              {(r.time || r.at) && <CalendarEventButton compact event={() => reminderCalendarEvent(r)} />}
              <Button size="icon" variant="ghost" className="shrink-0" title="10 daqiqadan keyin eslatish" aria-label="10 daqiqadan keyin eslatish" onClick={async () => { try { await snoozeReminder(r); await refresh(); toast({ title: "10 daqiqadan keyin eslatiladi" }); } catch { toast({ title: "Eslatma surilmadi", variant: "destructive" }); } }}><Clock className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" className="shrink-0" aria-label="Eslatmani o‘chirish" onClick={async () => { try { await cancelReminder(r.id); await refresh(); requestWidgetRefresh(); } catch { toast({ title: "Eslatma o‘chirilmadi", variant: "destructive" }); } }}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};

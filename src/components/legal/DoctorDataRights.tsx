import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { legalKinds, legalRequestError } from "@/lib/legalRequests";
export default function DoctorDataRights({ doctorId }: { doctorId: string }) {
  const { user } = useAuth();
  const [kind, setKind] = useState<string | null>(null);
  const [name, setName] = useState(""); const [contact, setContact] = useState(""); const [reason, setReason] = useState("");
  const [receipt, setReceipt] = useState("");
  const save = useMutation({ mutationFn: async () => {
    const invalid = legalRequestError(name, contact, reason); if (invalid) throw new Error(invalid);
    const { data, error } = await supabase.rpc("submit_legal_request", { p_doctor_id: doctorId, p_kind: kind!, p_name: name, p_contact: contact, p_reason: reason });
    if (error) throw new Error("Murojaatni yuborib bo‘lmadi. Qayta urinib ko‘ring yoki aloqa sahifasidan foydalaning.");
    return data;
  }, onSuccess: id => setReceipt(id) });
  const open = (value: string) => { setKind(value); setReceipt(""); save.reset(); };
  return <section className="my-6 rounded-3xl border border-primary/20 bg-primary/5 p-5">
    <h2 className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-5 w-5 text-primary" />Profil ma’lumotlari va huquqlaringiz</h2>
    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Katalogdagi ma’lumot yangilanmagan bo‘lishi mumkin. Profilning mavjudligi mutaxassisning hozirgi ish joyi yoki roziligi tasdiqlanganini anglatmaydi. Ochiq manba ma’lumotidan foydalanish rozilik o‘rnini bosmaydi.</p>
    <div className="mt-4 flex flex-wrap gap-2">{Object.entries(legalKinds).map(([key, title]) => <Button key={key} variant="outline" onClick={() => open(key)}>{title}</Button>)}<Button asChild variant="ghost"><Link to="/legal-requests">Murojaatlarim</Link></Button></div>
    <Dialog open={!!kind} onOpenChange={v => { if (!v && !save.isPending) setKind(null); }}><DialogContent className="max-h-[85vh] overflow-y-auto"><DialogHeader><DialogTitle>{receipt ? "Murojaat qabul qilindi" : legalKinds[kind ?? "remove"]}</DialogTitle><DialogDescription>Shaxs va talab tekshiriladi. Yuborishning o‘zi profilni o‘chirmaydi; qidiruv tizimlaridan chiqarish alohida jarayon.</DialogDescription></DialogHeader>
      {receipt ? <div role="status" className="space-y-3"><p className="break-all text-sm">Murojaat raqami: {receipt}</p><p className="text-sm">Holat: tekshiruv kutilmoqda. Bu qabul qaydi, o‘chirish bajarilgani haqidagi tasdiq emas.</p><Button asChild><Link to="/legal-requests">Holatini kuzatish</Link></Button></div> : !user ? <div className="space-y-3 text-sm"><p>So‘rovni xavfsiz qayd qilish va javobni olish uchun hisobga kiring. Hisobingiz bo‘lmasa, aloqa sahifasi orqali murojaat yuborishingiz mumkin.</p><Button asChild><Link to={`/auth?next=${encodeURIComponent(window.location.pathname)}`}>Hisobga kirish</Link></Button><Button asChild variant="outline"><Link to="/contact">Aloqa sahifasi</Link></Button></div> : <form className="space-y-4" onSubmit={e => { e.preventDefault(); save.mutate(); }}>
      <label className="block text-sm font-medium">Ism-familiyangiz<input required maxLength={120} value={name} onChange={e => setName(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-input bg-background px-3" /></label>
      <label className="block text-sm font-medium">Telefon yoki e-mail<input required maxLength={160} value={contact} onChange={e => setContact(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-input bg-background px-3" /></label>
      <label className="block text-sm font-medium">Talab va izoh<textarea required minLength={10} maxLength={2000} value={reason} onChange={e => setReason(e.target.value)} className="mt-1 min-h-28 w-full rounded-xl border border-input bg-background p-3" /></label>
      <p className="text-xs text-muted-foreground">Pasport yoki tibbiy ma’lumot yubormang. Siz kiritgan aloqa ma’lumoti faqat murojaatni ko‘rib chiqish uchun ishlatiladi.</p>
      {save.isError && <p role="alert" className="text-sm text-destructive">{save.error.message}</p>}<Button type="submit" disabled={save.isPending}>{save.isPending ? "Yuborilmoqda…" : "Murojaat yuborish"}</Button>
    </form>}
    </DialogContent></Dialog>
  </section>;
}

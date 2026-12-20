import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { legalKinds, legalStatus } from "@/lib/legalRequests";
function Review({ id }: { id: string }) {
  const qc = useQueryClient(); const [reply, setReply] = useState("");
  const action = useMutation({ mutationFn: async (value: string) => {
    if (reply.trim().length < 10) throw new Error("Tekshiruv natijasi va asosni kamida 10 belgi bilan yozing.");
    const { error } = await supabase.rpc("review_legal_request", { p_id: id, p_action: value, p_reply: reply });
    if (error) throw new Error("Amal bajarilmadi. Ruxsat va profil holatini tekshiring.");
  }, onSuccess: () => { void qc.invalidateQueries({ queryKey: ["admin-legal-requests"] }); } });
  return <div className="mt-4 space-y-3"><label className="block text-sm font-medium">Tekshiruv natijasi va javob<textarea maxLength={2000} value={reply} onChange={e => setReply(e.target.value)} className="mt-1 min-h-24 w-full rounded-xl border border-input bg-background p-3" /></label><p className="text-xs text-muted-foreground">Avval shaxs va huquqiy asosni tekshiring. Yashirish — butunlay o‘chirish emas. Google/Yandex so‘rovini o‘z panelingizda yuboring va holatini javobda qayd qiling.</p><div className="flex flex-wrap gap-2">{[["hide","Profilni yashirish"],["reject","Rad etish"],["verify","Tasdiqlangan deb belgilash"],["restore","Qayta ochish"],["resolve","Javob bilan yakunlash"]].map(([value,label]) => <Button key={value} size="sm" variant={value === "hide" ? "destructive" : "outline"} disabled={action.isPending} onClick={() => { if (window.confirm(`${label}? Shaxs va huquqiy asos tekshirilganini tasdiqlaysizmi?`)) action.mutate(value); }}>{label}</Button>)}</div>{action.isError && <p role="alert" className="text-sm text-destructive">{action.error.message}</p>}</div>;
}
export default function LegalRequestsAdmin() {
  const q = useQuery({ queryKey: ["admin-legal-requests"], queryFn: async () => { const { data,error } = await supabase.from("legal_takedown_requests").select("*").order("created_at",{ ascending:false }).limit(100); if(error) throw error; return data; } });
  return <section className="mb-8 rounded-3xl border border-border bg-card p-5"><h2 className="text-xl font-semibold">Shaxsiy ma’lumotlar bo‘yicha murojaatlar</h2><p className="mt-1 text-sm text-muted-foreground">Faqat tekshirilgan talab bo‘yicha amal bajaring. So‘rovlar va javoblar yopiq saqlanadi.</p>{q.isLoading ? <p className="mt-4">Yuklanmoqda…</p> : q.isError ? <p role="alert">Yuklab bo‘lmadi. <button className="underline" onClick={() => void q.refetch()}>Qayta urinish</button></p> : <div className="mt-5 space-y-5">{!q.data?.length && <p className="text-sm text-muted-foreground">Murojaat yo‘q.</p>}{q.data?.map(r => <article key={r.id} className="rounded-2xl border border-border p-4"><p className="text-xs text-muted-foreground">#{r.id.slice(0,8)} · {legalStatus[r.status]}</p><h3 className="mt-2 font-semibold">{legalKinds[r.request_kind]} · {r.requester_name}</h3><p className="mt-1 text-sm">{r.contact}</p><p className="mt-2 break-all text-xs text-primary">{r.profile_path}</p><p className="mt-2 whitespace-pre-wrap text-sm">{r.reason}</p>{r.admin_reply && <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">Oldingi javob: {r.admin_reply}</p>}<Review id={r.id} /></article>)}</div>}</section>;
}

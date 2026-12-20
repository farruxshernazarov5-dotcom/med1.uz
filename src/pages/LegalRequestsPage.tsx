import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import SEO from "@/components/SEO";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { legalKinds, legalStatus } from "@/lib/legalRequests";
export default function LegalRequestsPage() {
  const { user, loading } = useAuth();
  const q = useQuery({ queryKey: ["my-legal-requests", user?.id], enabled: !!user, queryFn: async () => {
    const { data, error } = await supabase.from("legal_takedown_requests").select("id,profile_path,request_kind,status,created_at,admin_reply").eq("requester_id", user!.id).order("created_at", { ascending: false }).limit(100);
    if (error) throw error; return data;
  }});
  return <div className="min-h-screen bg-background pb-28"><SEO title="Murojaatlarim | Med1.uz" description="Shaxsiy ma’lumotlar bo‘yicha murojaatlar holati." path="/legal-requests" noindex /><Header /><main className="mx-auto max-w-3xl space-y-4 px-4 py-10"><Link to="/legal-center" className="text-sm text-primary">Huquqiy markaz</Link><h1 className="font-serif text-3xl font-semibold">Murojaatlarim</h1>
    {loading || q.isLoading ? <p>Yuklanmoqda…</p> : !user ? <Button asChild><Link to="/auth?next=/legal-requests">Hisobga kirish</Link></Button> : q.isError ? <p role="alert">Murojaatlarni yuklab bo‘lmadi. <button onClick={() => void q.refetch()} className="underline">Qayta urinish</button></p> : <>{!q.data?.length && <p className="rounded-2xl border border-border p-6 text-muted-foreground">Hali murojaat yubormagansiz. Shifokor profilidagi huquqlar bo‘limidan so‘rov yuboring.</p>}{q.data?.map(r => <article key={r.id} className="rounded-3xl border border-border bg-card p-5"><p className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString("uz-UZ")} · #{r.id.slice(0,8)}</p><h2 className="mt-2 font-semibold">{legalKinds[r.request_kind]}</h2><p className="mt-2 text-sm font-medium text-primary">{legalStatus[r.status]}</p><p className="mt-2 break-all text-xs text-muted-foreground">{r.profile_path}</p>{r.admin_reply && <p className="mt-3 whitespace-pre-wrap rounded-xl bg-muted p-3 text-sm">{r.admin_reply}</p>}</article>)}</>}
    <p className="text-xs leading-relaxed text-muted-foreground">Profil yashirilishi ma’lumotning butunlay o‘chirilishi yoki Google/Yandex indeksidan chiqqanini anglatmaydi. Yakuniy javobda bajarilgan amallar alohida qayd etiladi.</p></main></div>;
}

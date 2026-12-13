import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Gift, Share2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { publicOrigin } from "@/lib/nativeApp";
import { Button } from "@/components/ui/button";

const ShareModal = lazy(() => import("@/components/referral/ReferralShareModal"));
export default function ReferralGiftBanner() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const { data: code } = useQuery({ queryKey: ["home-referral-code", user?.id], enabled: !!user, queryFn: async () => {
    const { data, error } = await supabase.from("referral_codes").select("code").eq("owner_id", user!.id).eq("is_active", true).order("created_at", { ascending: false }).limit(1);
    if (error) throw error;
    return data?.[0]?.code ?? null;
  } });
  return <section className="mx-4 overflow-hidden rounded-3xl border border-medical-purple/20 bg-gradient-to-br from-medical-purple/15 via-card to-secondary/15 p-5 shadow-sm">
    <div className="flex items-start gap-3"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-medical-purple/15 text-medical-purple"><Gift className="h-6 w-6" /></span><div><p className="text-[10px] font-bold uppercase tracking-widest text-medical-purple">Birga sog‘lomroq</p><h2 className="mt-1 text-lg font-bold">Do‘stingizni taklif qiling</h2></div></div>
    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Shaxsiy havolangizni ulashing. Avans bonuslari, ularning shartlari va holatini taklif bo‘limida ko‘ring.</p>
    <div className="mt-4 flex flex-wrap gap-2">{user && code ? <Button onClick={() => setOpen(true)} className="flex-1"><Share2 className="h-4 w-4" />Taklifni ulashish</Button> : <Button asChild className="flex-1"><Link to={user ? "/referral" : "/auth?next=/referral"}>Taklif havolam</Link></Button>}<Button asChild variant="outline"><Link to="/referral-terms">Shartlar</Link></Button></div>
    {open && code && <Suspense fallback={<p role="status" className="mt-3 text-xs">Ulashish oynasi ochilmoqda…</p>}><ShareModal open={open} onClose={() => setOpen(false)} code={code} link={`${publicOrigin()}/auth?mode=register&ref=${encodeURIComponent(code)}`} /></Suspense>}
  </section>;
}
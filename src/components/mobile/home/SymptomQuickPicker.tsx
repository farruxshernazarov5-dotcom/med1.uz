import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Brain, ChevronRight, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

const SYMPTOMS = ["Bosh og‘rig‘i", "Isitma", "Shamollash", "Qon bosimi", "Tish og‘rig‘i"];

export default function SymptomQuickPicker() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [symptom, setSymptom] = useState<string | null>(null);
  const [details, setDetails] = useState("");
  return <section className="px-4">
    <div className="rounded-3xl border border-accent/20 bg-gradient-to-br from-accent/10 via-card to-secondary/10 p-4 shadow-sm">
      <div className="flex items-center gap-2"><Brain className="h-5 w-5 text-accent" /><h2 className="text-lg font-bold">Nima bezovta qilyapti?</h2><span className="ml-auto rounded-full bg-accent/10 px-2 py-1 text-[10px] font-bold text-accent">YANGI</span></div>
      <p className="mt-1 text-xs text-muted-foreground">Belgini tanlang — mos AI xizmatini topishga yordam beramiz.</p>
      <div className="mt-3 flex flex-wrap gap-2">{SYMPTOMS.map(s => <button key={s} onClick={() => { setSymptom(s); setDetails(""); }} className="rounded-full border border-accent/20 bg-card px-3 py-2 text-sm font-medium text-foreground active:scale-95">{s}</button>)}</div>
      <Link to="/symptom-checker" className="mt-3 flex items-center gap-1 text-xs font-semibold text-accent">Barcha simptomlar <ChevronRight className="h-3.5 w-3.5" /></Link>
    </div>
    <Dialog open={symptom !== null} onOpenChange={open => { if (!open) setSymptom(null); }}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto rounded-3xl">
        <DialogTitle>{symptom}</DialogTitle>
        <DialogDescription>Qachondan beri va qanday bezovta qilayotganini yozing. Bu tashxis emas; AI xizmatini tanlash uchun so‘rov tayyorlanadi.</DialogDescription>
        <label htmlFor="home-symptom-detail" className="text-sm font-medium">Qo‘shimcha ma’lumot</label>
        <Textarea id="home-symptom-detail" value={details} onChange={e => setDetails(e.target.value)} maxLength={800} placeholder="Masalan, kechadan beri, vaqti-vaqti bilan…" />
        <p className="rounded-2xl bg-destructive/10 p-3 text-xs leading-relaxed text-destructive">Kuchli ko‘krak og‘rig‘i, nafas yetishmasligi yoki hushdan ketishda AI javobini kutmang — <a href="tel:103" className="font-bold underline">103</a> ga qo‘ng‘iroq qiling.</p>
        {user ? <Button onClick={() => navigate("/ai-orchestrator", { state: { homeSymptomDraft: `${symptom}. ${details}` } })}><Sparkles className="h-4 w-4" />AI bilan davom etish</Button> : <Button asChild><Link to="/auth?next=/">Kirish va bosh sahifaga qaytish</Link></Button>}
        <p className="text-xs text-muted-foreground">So‘rov avtomatik yuborilmaydi. AI narxi va ruxsatlari xizmat sahifasida ko‘rsatiladi.</p>
      </DialogContent>
    </Dialog>
  </section>;
}
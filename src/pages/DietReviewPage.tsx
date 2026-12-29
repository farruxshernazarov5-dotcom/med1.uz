import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { PnError, PnGate, PnLoading, PnPage, pnBtn, pnGhost } from "@/components/mobile/wellness/pn";
import { DIET_TABLES, type DietReason, type TableNo } from "@/lib/wellness/dietTable";

type Request = { id: string; table_no: number; reasons: DietReason[]; status: string; patient_name: string | null; requested_at: string | null; doctor_note: string | null };

/** Doctor's side: diet table suggestions patients asked this doctor to confirm. */
function Review() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const list = useQuery({
    queryKey: ["diet-review", user?.id], enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("diet_plans").select("id,table_no,reasons,status,patient_name,requested_at,doctor_note").eq("doctor_user_id", user!.id).order("requested_at", { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []) as unknown as Request[];
    },
  });
  if (list.isLoading) return <PnLoading />;
  if (list.error) return <PnError retry={() => void list.refetch()} />;
  const decide = async (id: string, approve: boolean) => {
    setBusy(id);
    const { error } = await supabase.rpc("review_diet_plan", { p_plan: id, p_approve: approve, p_note: notes[id] ?? null });
    setBusy("");
    if (error) { toast.error("Saqlanmadi. Qayta urinib ko‘ring."); return; }
    toast.success(approve ? "Tasdiqlandi — bemorga xabar yuborildi" : "Rad etildi — bemorga xabar yuborildi");
    await qc.invalidateQueries({ queryKey: ["diet-review"] });
  };
  if (!list.data!.length) return <p className="pn-glass mt-4 p-5 text-sm text-pn-mute">Hozircha sizdan tasdiq so‘ralgan parhez tavsiyasi yo‘q.</p>;
  return (
    <ul className="mt-4 space-y-3">
      {list.data!.map((r) => (
        <li key={r.id} className="pn-glass p-4">
          <div className="flex items-start justify-between gap-3">
            <div><p className="font-semibold">{r.patient_name ?? "Bemor"}</p><p className="text-xs text-pn-mute">{r.requested_at ? new Date(r.requested_at).toLocaleDateString("uz", { day: "numeric", month: "long" }) : ""}</p></div>
            <span className="rounded-full bg-pn-food/20 px-3 py-1 text-sm font-bold text-pn-food-2">№{r.table_no}</span>
          </div>
          <p className="mt-2 text-sm">{DIET_TABLES[r.table_no as TableNo]?.purpose}</p>
          {r.reasons?.length ? <ul className="mt-2 flex flex-wrap gap-2">{r.reasons.map((x) => <li key={x.label} className="rounded-full border border-pn-sugar/40 bg-pn-sugar/15 px-3 py-1 text-xs text-pn-sugar">{x.label}</li>)}</ul> : <p className="mt-2 text-xs text-pn-mute">Bemor bu stolni o‘zi tanlagan; tahlil ko‘rsatkichlari biriktirilmagan.</p>}
          {r.status === "pending_doctor" ? <>
            <label className="mt-3 block text-xs text-pn-mute" htmlFor={`note-${r.id}`}>Bemorga izoh (ixtiyoriy)</label>
            <textarea id={`note-${r.id}`} value={notes[r.id] ?? ""} maxLength={500} onChange={(e) => setNotes((n) => ({ ...n, [r.id]: e.target.value }))} rows={2} className="mt-1 w-full rounded-2xl border border-pn-ink/15 bg-pn-ink/5 p-3 text-sm outline-none" />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" disabled={busy === r.id} onClick={() => decide(r.id, true)} className={`${pnBtn} bg-pn-food text-pn-ink`}>{busy === r.id && <Loader2 className="h-4 w-4 animate-spin" />}Tasdiqlash</button>
              <button type="button" disabled={busy === r.id} onClick={() => decide(r.id, false)} className={pnGhost}>Rad etish</button>
            </div>
          </> : <p className={`mt-3 text-sm font-semibold ${r.status === "confirmed" ? "text-pn-ok" : "text-pn-sugar"}`}>{r.status === "confirmed" ? "Tasdiqlagansiz ✓" : "Rad etgansiz"}{r.doctor_note ? ` · ${r.doctor_note}` : ""}</p>}
        </li>
      ))}
    </ul>
  );
}

export default function DietReviewPage() {
  return <PnPage title="Parhez tasdiqlari" fallback="/dashboard"><PnGate next="/diet-review"><Review /></PnGate></PnPage>;
}

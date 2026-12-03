import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { CreditCard, CheckCircle2, Clock, XCircle, FileText, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import PaymentMethodPicker from "@/components/payments/PaymentMethodPicker";
import LegalAcceptanceModal from "@/components/legal/LegalAcceptanceModal";
import NasiyaContractDocuments from '@/components/payments/NasiyaContractDocuments';

const PatientPayments = () => {
  const { user } = useAuth();
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "paid" | "pending">("all");
  const [payDialog, setPayDialog] = useState<{ open: boolean; item: any | null }>({ open: false, item: null });
  const [legalOpen, setLegalOpen] = useState(false);
  const [pendingPayment, setPendingPayment] = useState<null | (() => void)>(null);
  const [claiming, setClaiming] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const claimPayment = async (paymentId: string) => {
    setClaiming(paymentId);
    try {
      await supabase.rpc("claim_my_payment", { _payment_id: paymentId });
      setReloadKey(k => k + 1);
    } finally {
      setClaiming(null);
    }
  };

  useEffect(() => {
    if (!user) return;
    const fetchAll = async () => {
      const [clinic, dental, online] = await Promise.all([
        supabase.from("clinic_payments").select("*, registered_clinics(name)").eq("patient_id", user.id).order("created_at", { ascending: false }),
        supabase.from("dental_transactions").select("*, registered_dental_clinics(name)").eq("patient_id", user.id).order("created_at", { ascending: false }),
        supabase.from("platform_payments").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      ]);
      const combined = [
        ...(clinic.data || []).map(p => ({ ...p, _src: "Klinika", _name: (p as any).registered_clinics?.name, _amount: p.amount, _status: p.status, _date: p.created_at, _invoice: p.invoice_number })),
        ...(dental.data || []).map(p => ({ ...p, _src: "Stomatologiya", _name: (p as any).registered_dental_clinics?.name, _amount: p.total_amount, _status: p.status, _date: p.created_at, _invoice: p.invoice_number })),
        ...(online.data || []).map(p => ({
          ...p,
          _src: p.provider === "uzum_nasiya" ? "Uzum Nasiya" : p.provider === "payme" ? "Payme" : p.provider === "click" ? "Click" : "Online",
          _name: (p as any).metadata?.product || p.purpose,
          _amount: p.amount,
          _status: p.status,
          _date: p.created_at,
          _invoice: (p as any).metadata?.invoice_number || String(p.id).slice(0, 8),
          _coins: Number((p as any).metadata?.coins_granted || 0),
          _unfulfilled: (p.status === "paid" || p.status === "completed") && !(p as any).fulfilled_at,
          _online: true,
        })),
      ].sort((a, b) => new Date(b._date).getTime() - new Date(a._date).getTime());
      setPayments(combined);
      setLoading(false);
    };
    fetchAll();
  }, [user, reloadKey]);

  const filtered = payments.filter(p => {
    if (filter === "paid") return p._status === "paid" || p._status === "completed";
    if (filter === "pending") return p._status === "pending" || p._status === "unpaid" || p._status === "partial";
    return true;
  });

  const totalPaid = payments.filter(p => p._status === "paid" || p._status === "completed").reduce((s, p) => s + Number(p._amount || 0), 0);
  const totalDebt = payments.filter(p => p._status === "unpaid" || p._status === "pending" || p._status === "partial").reduce((s, p) => s + Number(p._amount || 0), 0);

  const guardPaymentTerms = (continuePayment: () => void) => {
    setPendingPayment(() => continuePayment);
    setLegalOpen(true);
  };

  const statusInfo = (s: string) => {
    if (s === "paid" || s === "completed") return { icon: CheckCircle2, color: "text-green-600 bg-green-500/10", label: "To'langan" };
    if (s === "partial") return { icon: Clock, color: "text-amber-600 bg-amber-500/10", label: "Qisman" };
    if (s === "pending" || s === "unpaid") return { icon: Clock, color: "text-orange-600 bg-orange-500/10", label: "Kutilmoqda" };
    return { icon: XCircle, color: "text-red-600 bg-red-500/10", label: "Bekor qilingan" };
  };

  return (
    <div>
      <h2 className="font-heading text-xl font-bold text-foreground mb-6">💰 To'lovlar</h2>
      <NasiyaContractDocuments />

      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-card rounded-2xl border border-border p-4">
          <div className="flex items-center gap-2 mb-1"><CheckCircle2 className="w-4 h-4 text-green-600" /><span className="text-xs text-muted-foreground">To'langan</span></div>
          <p className="text-xl font-bold text-foreground">{totalPaid.toLocaleString("uz-UZ")} so'm</p>
        </div>
        <div className="bg-card rounded-2xl border border-border p-4">
          <div className="flex items-center gap-2 mb-1"><Clock className="w-4 h-4 text-amber-600" /><span className="text-xs text-muted-foreground">Qarzdorlik</span></div>
          <p className="text-xl font-bold text-foreground">{totalDebt.toLocaleString("uz-UZ")} so'm</p>
        </div>
      </div>

      <div className="flex gap-2 mb-4">
        {(["all", "paid", "pending"] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-full text-xs font-medium ${filter === f ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
            {f === "all" ? "Barchasi" : f === "paid" ? "To'langan" : "Qarz"}
          </button>
        ))}
      </div>

      {loading ? <p className="text-sm text-muted-foreground">Yuklanmoqda...</p> :
        filtered.length === 0 ? (
          <div className="text-center py-12 bg-card rounded-2xl border border-border">
            <CreditCard className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground">To'lovlar tarixi bo'sh</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(p => {
              const s = statusInfo(p._status);
              return (
                <div key={`${p._src}-${p.id}`} className="bg-card rounded-xl border border-border p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${s.color}`}>
                        <s.icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{p._name || "—"}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary">{p._src}</span>
                          {p._invoice && <span className="text-[10px] text-muted-foreground inline-flex items-center gap-0.5"><Receipt className="w-2.5 h-2.5" /> {p._invoice}</span>}
                        </div>
                        <p className="text-[10px] text-muted-foreground mt-0.5">{new Date(p._date).toLocaleDateString("uz-UZ")} • {s.label}</p>
                        {p._coins > 0 && (
                          <span className="inline-block mt-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700">
                            🪙 +{p._coins} Med Coin berildi
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold text-sm text-foreground">{Number(p._amount).toLocaleString("uz-UZ")}</p>
                      <p className="text-[10px] text-muted-foreground">so'm</p>
                      {(p._status === "pending" || p._status === "unpaid" || p._status === "partial") && (
                        <Button
                          size="sm"
                          className="mt-2 h-7 text-xs px-2 bg-[#00B4E5] hover:bg-[#0098C2] text-white"
                          onClick={() => setPayDialog({ open: true, item: p })}
                        >
                          To'lash
                        </Button>
                      )}
                      {p._unfulfilled && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={claiming === p.id}
                          className="mt-2 h-7 text-xs px-2"
                          onClick={() => claimPayment(p.id)}
                        >
                          {claiming === p.id ? "..." : "Xizmatni olish"}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      }

      <Dialog open={payDialog.open} onOpenChange={(o) => setPayDialog({ open: o, item: o ? payDialog.item : null })}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" />
              Invoyni to'lash
            </DialogTitle>
          </DialogHeader>
          {payDialog.item && (
            <div className="space-y-3">
              <div className="bg-muted/50 rounded-lg p-3 text-sm space-y-1">
                <div className="flex justify-between"><span className="text-muted-foreground">Klinika:</span><span className="font-medium">{payDialog.item._name}</span></div>
                {payDialog.item._invoice && <div className="flex justify-between"><span className="text-muted-foreground">Invoys:</span><span className="font-mono text-xs">{payDialog.item._invoice}</span></div>}
                <div className="flex justify-between"><span className="text-muted-foreground">Summa:</span><span className="font-bold text-primary">{Number(payDialog.item._amount).toLocaleString("uz-UZ")} so'm</span></div>
              </div>
              <PaymentMethodPicker
                amount={Number(payDialog.item._amount)}
                purpose={`${payDialog.item._src === "Stomatologiya" ? "dental" : "clinic"}_invoice:${payDialog.item.id}`}
                referenceId={payDialog.item._invoice || payDialog.item.id}
                returnUrl={`${window.location.origin}/dashboard?paid=1`}
                allowed={["click", "payme", "uzum", "paynet", "cash", "bank"]}
                bankDetails={{ recipient: payDialog.item._name }}
                onBeforeConfirm={guardPaymentTerms}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <LegalAcceptanceModal
        open={legalOpen}
        onOpenChange={setLegalOpen}
        variant="saas"
        context="patient_invoice_payment"
        onAccepted={() => {
          pendingPayment?.();
          setPendingPayment(null);
        }}
      />
    </div>
  );
};

export default PatientPayments;

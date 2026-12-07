import NasiyaPaymentPanel from "@/components/payments/NasiyaPaymentPanel";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Loader2, XCircle, Clock, ArrowRight, Download, Home, LayoutDashboard, Receipt, Sparkles, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { getDashboardPath } from "@/lib/dashboard";
import { downloadPaymentReceipt, type ReceiptFormat } from "@/utils/downloadPaymentReceipt";
import { formatUzumPaymentError, getPaymentStatusMeta, normalizePaymentStatus } from "@/lib/paymentStatus";
import { isNativeApp, openCheckout, publicOrigin } from "@/lib/nativeApp";
import { PAYNET_PAY_URL } from "@/lib/paynetCheckout";
import { FileText, Printer } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import ServiceProcessing from "@/components/ServiceProcessing";

type Status = "loading" | "paid" | "pending" | "failed" | "not_found";

interface PaymentRow {
  id: string;
  amount: number;
  currency: string;
  status: string;
  purpose: string;
  reference_id: string | null;
  provider: string;
  paid_at: string | null;
  created_at: string;
  metadata?: any;
}

const PURPOSE_LABEL: Record<string, string> = {
  ai_subscription: "AI obuna",
  saas_dental: "Dental SaaS tarif",
  saas_doctor: "Shifokor SaaS tarif",
  saas_clinic: "Klinika SaaS tarif",
  saas_cosmetology: "Kosmetologiya SaaS tarif",
  hms_invoice: "Klinika xizmati to'lovi",
  ai_credits: "Med Coin to'ldirish",
};

const PaymentSuccessPage = () => {
  const [params] = useSearchParams();
  const { userRole } = useAuth();
  const paymentId = params.get("payment_id") || params.get("merchant_trans_id");
  const provider = (params.get("provider") || "click").toLowerCase();
  const providerLabel = (value: string) => {
    const p = value.toLowerCase();
    if (p === "uzum_nasiya") return "Uzum Nasiya";
    if (p === "uzum") return "Uzum Bank";
    if (p === "payme") return "Payme";
    if (p === "click") return "Click";
    if (p === "paynet") return "Paynet";
    return value;
  };

  const [status, setStatus] = useState<Status>("loading");
  const [payment, setPayment] = useState<PaymentRow | null>(null);
  const [polls, setPolls] = useState(0);

  // Polling: webhook biroz kechikishi mumkin (~3-10s)
  useEffect(() => {
    if (!paymentId) {
      setStatus("not_found");
      return;
    }
    let cancelled = false;
    let timer: number | undefined;

    const fetchOnce = async () => {
      if (provider === "uzum_nasiya") await supabase.functions.invoke("uzum-nasiya", { body: { action: "check", payment_id: paymentId } });
      const { data, error } = await supabase
        .from("platform_payments")
        .select("id, amount, currency, status, purpose, reference_id, provider, paid_at, created_at, metadata, fulfilled_at")
        .eq("id", paymentId)
        .maybeSingle();

      if (cancelled) return;
      if (error || !data) {
        setStatus("not_found");
        return;
      }
      setPayment(data as PaymentRow);

      const paidStatus = data.status === "paid" || data.status === "completed";

      // To'lov o'tgan bo'lsa-yu xizmat berilmagan bo'lsa — darhol talab qilamiz
      if (paidStatus && !(data as any).fulfilled_at) {
        try { await supabase.rpc("claim_my_payment", { _payment_id: data.id }); } catch { /* ignore */ }
        const { data: fresh } = await supabase
          .from("platform_payments")
          .select("id, amount, currency, status, purpose, reference_id, provider, paid_at, created_at, metadata, fulfilled_at")
          .eq("id", paymentId)
          .maybeSingle();
        if (!cancelled && fresh) setPayment(fresh as PaymentRow);
      }

      if (paidStatus) setStatus("paid");
      else if (normalizePaymentStatus(data.status) === "cancelled") setStatus("failed");
      else {
        setStatus("pending");
        // 15 marta * 2s = 30 soniya kutamiz
        if (polls < 15) {
          timer = window.setTimeout(() => setPolls(p => p + 1), 2000);
        }
      }
    };

    fetchOnce();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [paymentId, polls, provider]);

  const [downloading, setDownloading] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const handleRetryPayment = async () => {
    if (!payment) return;
    const prov = payment.provider.toLowerCase();
    if (prov === "uzum_nasiya") { setPolls(p => p + 1); return; }
    const fnName =
      prov === "uzum"
        ? "uzum-create-invoice"
        : prov === "payme"
          ? "payme-create-invoice"
          : "click-create-invoice";
    setRetrying(true);
    try {
      if (prov === "paynet") {
        if (isNativeApp()) {
          await openCheckout(PAYNET_PAY_URL, () => setPolls((value) => value + 1));
        } else {
          const popup = window.open(PAYNET_PAY_URL, "_blank", "noopener,noreferrer");
          if (!popup) throw new Error("Paynet sahifasini ochishga brauzer ruxsat bermadi");
          toast({ title: "Paynet ochildi", description: "To‘lovni yakunlab shu sahifaga qayting, holat qayta tekshiriladi." });
          window.addEventListener("focus", () => setPolls((value) => value + 1), { once: true });
        }
        return;
      }
      const meta = (payment.metadata || {}) as Record<string, unknown>;
      const { data, error } = await supabase.functions.invoke(fnName, {
        body: {
          amount: Number(payment.amount),
          purpose: payment.purpose,
          reference_id: payment.reference_id,
          package_code: typeof meta.package_code === "string" ? meta.package_code : undefined,
          return_url:
            typeof meta.return_url === "string" && meta.return_url
              ? meta.return_url
              : `${publicOrigin()}/payment/success`,
        },
      });
      if (error || !data?.checkout_url) {
        const msg = prov === "uzum" ? formatUzumPaymentError(error?.message || data?.error) : error?.message || data?.error || "Qayta urinishda xatolik";
        throw new Error(msg);
      }
      await openCheckout(String(data.checkout_url));
    } catch (err: any) {
      toast({
        title: "Qayta urinish amalga oshmadi",
        description: err?.message || "Iltimos, birozdan so'ng qayta urinib ko'ring",
        variant: "destructive",
      });
    } finally {
      setRetrying(false);
    }
  };

  const handleDownloadReceipt = async (format: ReceiptFormat = "a4") => {
    if (!payment) return;
    setDownloading(true);
    try {
      const PURPOSE_LABELS: Record<string, string> = {
        ai_subscription: "AI obuna",
        saas_dental: "Dental SaaS tarif",
        saas_doctor: "Shifokor SaaS tarif",
        saas_clinic: "Klinika SaaS tarif",
        saas_cosmetology: "Kosmetologiya SaaS tarif",
        hms_invoice: "Klinika xizmati to'lovi",
        ai_credits: "Med Coin to'ldirish",
      };
      const meta: any = (payment as any).metadata || {};
      const paidAt = payment.paid_at ? new Date(payment.paid_at) : new Date(payment.created_at);
      // Obuna muddatini metadata yoki billing_cycle bo'yicha hisoblash
      const cycle = meta.billing_cycle || (payment.purpose.startsWith("saas_") || payment.purpose === "ai_subscription" ? "monthly" : "one_time");
      let validFrom: Date | undefined = meta.valid_from ? new Date(meta.valid_from) : (cycle !== "one_time" ? paidAt : undefined);
      let validUntil: Date | undefined = meta.valid_until ? new Date(meta.valid_until) : undefined;
      if (!validUntil && validFrom && cycle !== "one_time") {
        validUntil = new Date(validFrom);
        if (cycle === "yearly") validUntil.setFullYear(validUntil.getFullYear() + 1);
        else validUntil.setMonth(validUntil.getMonth() + 1);
      }

      await downloadPaymentReceipt({
        paymentId: payment.id,
        amount: Number(payment.amount),
        currency: payment.currency,
        purpose: payment.purpose,
        purposeLabel: PURPOSE_LABELS[payment.purpose] || payment.purpose,
        provider: payment.provider,
        status: payment.status,
        referenceId: payment.reference_id,
        paidAt,
        serviceName: meta.service_name || meta.plan_name || PURPOSE_LABELS[payment.purpose],
        planName: meta.plan_name,
        billingCycle: cycle,
        validFrom,
        validUntil,
        format,
      });
      toast({ title: "✓ Kvitansiya yuklandi", description: "PDF fayl muvaffaqiyatli saqlandi" });
    } catch (err: any) {
      toast({ title: "Xatolik", description: err?.message || "PDF yaratib bo'lmadi", variant: "destructive" });
    } finally {
      setDownloading(false);
    }
  };


  const dashboardHref = useMemo(() => {
    const base = getDashboardPath(userRole);
    return `${base}?paid=1${paymentId ? `&pid=${paymentId}` : ""}`;
  }, [userRole, paymentId]);

  const purposeLabel = payment ? (PURPOSE_LABEL[payment.purpose] || payment.purpose) : "To'lov";
  const statusMeta = getPaymentStatusMeta(payment?.status ?? (status === "paid" ? "paid" : status === "failed" ? "cancelled" : "pending"));

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30 flex items-center justify-center px-4 py-10">
      <Card className="w-full max-w-lg shadow-xl border-2">
        <CardContent className="p-8 text-center space-y-6">
          {/* Status icon */}
          {status === "loading" && (
            <ServiceProcessing service="payment" compact />
          )}

          {status === "pending" && (
            <>
              {polls < 15 ? <ServiceProcessing service="payment" compact /> : <Clock className="w-16 h-16 mx-auto text-secondary" />}
              <div>
                <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 border-amber-300 mb-3">
                  Kutilmoqda
                </Badge>
                <h1 className="text-2xl font-bold text-foreground">To'lov qayta ishlanmoqda</h1>
                <p className="text-muted-foreground text-sm mt-1">
                  {providerLabel(provider)} tasdig'ini kutmoqdamiz... ({polls + 1}/15)
                </p>
              </div>
            </>
          )}

          {status === "paid" && (
            <>
              <div className="relative inline-block">
                <div className="absolute inset-0 bg-green-500/20 rounded-full blur-2xl animate-pulse" />
                <CheckCircle2 className="w-20 h-20 mx-auto text-green-600 relative" />
              </div>
              <div>
                <Badge className="bg-green-100 text-green-800 hover:bg-green-100 border-green-300 mb-3">
                  ✓ Muvaffaqiyatli
                </Badge>
                <h1 className="text-3xl font-bold text-foreground">To'lov qabul qilindi!</h1>
                <p className="text-muted-foreground text-sm mt-2">
                  Rahmat! {purposeLabel} faollashtirildi.
                </p>
                {Number(payment?.metadata?.coins_granted || 0) > 0 && (
                  <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-amber-100 text-amber-800 px-4 py-1.5 text-sm font-bold">
                    🪙 +{Number(payment?.metadata?.coins_granted)} Med Coin hisobingizga qo'shildi
                  </div>
                )}
              </div>
            </>
          )}

          {status === "failed" && (
            <>
              <XCircle className="w-16 h-16 mx-auto text-destructive" />
              <div>
                <Badge variant="destructive" className="mb-3">
                  Bekor qilingan
                </Badge>
                <h1 className="text-2xl font-bold text-foreground">To'lov amalga oshmadi</h1>
                <p className="text-muted-foreground text-sm mt-1">
                  {(payment?.provider || provider).toLowerCase() === "uzum"
                    ? "Uzum Bank to'lovi bekor qilindi yoki yakunlanmadi. Mablag' yechilmagan bo'lsa, qayta urinib ko'rishingiz mumkin."
                    : "Tranzaksiya bekor qilindi yoki rad etildi. Qayta urinib ko'rishingiz mumkin."}
                </p>
              </div>
            </>
          )}

          {status === "not_found" && (
            <>
              <XCircle className="w-16 h-16 mx-auto text-muted-foreground" />
              <div>
                <h1 className="text-2xl font-bold text-foreground">To'lov topilmadi</h1>
                <p className="text-muted-foreground text-sm mt-1">Noto'g'ri havola yoki tranzaksiya o'chirilgan</p>
              </div>
            </>
          )}

          {/* Tafsilotlar */}
          {payment && status !== "loading" && (
            <div className="bg-muted/50 rounded-xl border p-4 space-y-2 text-left">
              <Row label="Maqsad" value={purposeLabel} />
              <Row
                label="Summa"
                value={
                  <span className="font-bold text-foreground">
                    {Number(payment.amount).toLocaleString("uz-UZ")} {payment.currency}
                  </span>
                }
              />
              <Row label="Provider" value={<span>{providerLabel(payment.provider)}</span>} />
              {payment.provider === "uzum_nasiya" && <Row label="Nasiya jami" value={`${Number(payment.metadata?.nasiya_total || payment.amount).toLocaleString("uz-UZ")} so‘m · ${payment.metadata?.nasiya_period} oy`} />}
              <Row
                label="Holat"
                value={
                  <Badge
                    variant={statusMeta.key === "cancelled" ? "destructive" : "secondary"}
                    className={
                      statusMeta.key === "paid"
                        ? "bg-green-100 text-green-800 hover:bg-green-100"
                        : statusMeta.key === "pending"
                          ? "bg-amber-100 text-amber-800 hover:bg-amber-100"
                          : undefined
                    }
                  >
                    {statusMeta.label}
                  </Badge>
                }
              />
              {payment.reference_id && <Row label="Reference" value={<span className="font-mono text-xs">{payment.reference_id}</span>} />}
              <Row label="Tranzaksiya ID" value={<span className="font-mono text-[10px] break-all">{payment.id}</span>} />
              {payment.paid_at && (
                <Row
                  label="To'langan vaqt"
                  value={new Date(payment.paid_at).toLocaleString("uz-UZ")}
                />
              )}
              {payment.metadata?.invoice_number && (
                <Row label="Chek raqami" value={<span className="font-mono text-xs">{payment.metadata.invoice_number}</span>} />
              )}
            </div>
          )}

          {payment?.provider === "uzum_nasiya" && status === "pending" && <NasiyaPaymentPanel amount={Number(payment.amount)} purpose={payment.purpose} referenceId={payment.reference_id ?? undefined} packageCode={payment.metadata?.package_code} onPaid={() => setPolls(p => p + 1)} />}

          {/* Keyingi qadamlar */}
          {status === "paid" && (
            <div className="space-y-3 pt-2">
              <p className="text-sm font-semibold text-foreground flex items-center justify-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" /> Keyingi qadamlar
              </p>
              <div className="grid gap-2">
                <Button asChild size="lg" className="w-full gap-2">
                  <Link to={dashboardHref}>
                    <LayoutDashboard className="w-5 h-5" /> Shaxsiy kabinetga o'tish
                    <ArrowRight className="w-4 h-4 ml-auto" />
                  </Link>
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    onClick={() => handleDownloadReceipt("a4")}
                    disabled={downloading || !payment}
                    variant="outline"
                    size="lg"
                    className="w-full gap-2 border-primary/30 hover:bg-primary/5"
                  >
                    {downloading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <FileText className="w-4 h-4" />
                    )}
                    A4 kvitansiya
                  </Button>
                  <Button
                    onClick={() => handleDownloadReceipt("thermal")}
                    disabled={downloading || !payment}
                    variant="outline"
                    size="lg"
                    className="w-full gap-2 border-primary/30 hover:bg-primary/5"
                  >
                    {downloading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Printer className="w-4 h-4" />
                    )}
                    Chek (80mm)
                  </Button>
                </div>
                <Button
                  onClick={() => handleDownloadReceipt("both")}
                  disabled={downloading || !payment}
                  variant="ghost"
                  size="sm"
                  className="w-full gap-2 text-primary"
                >
                  <Download className="w-4 h-4" />
                  Ikkalasini birga yuklash
                </Button>
                {payment && (
                  <Button asChild variant="ghost" size="sm" className="w-full gap-2">
                    <Link to={`/verify?payment_id=${payment.id}`}>
                      <Receipt className="w-4 h-4" /> Onlayn tasdiqlash sahifasi
                    </Link>
                  </Button>
                )}
                <Button asChild variant="ghost" size="sm" className="w-full gap-2">
                  <Link to="/">
                    <Home className="w-4 h-4" /> Bosh sahifa
                  </Link>
                </Button>
              </div>
            </div>
          )}

          {status === "pending" && (
            <div className="space-y-3">
              <div className="text-xs text-muted-foreground bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg p-3">
                Agar 30 soniyadan keyin ham holat o'zgarmasa, quyidagi tugma orqali chekni saqlashingiz yoki qayta urinib ko'rishingiz mumkin.
              </div>
              {payment && (
                <div className="grid grid-cols-2 gap-2">
                  <Button onClick={() => handleDownloadReceipt("a4")} disabled={downloading} variant="outline" size="sm" className="gap-1.5">
                    {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                    Chek (Kutilmoqda)
                  </Button>
                  <Button onClick={handleRetryPayment} disabled={retrying} variant="outline" size="sm" className="gap-1.5">
                    {retrying ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    Qayta urinish
                  </Button>
                </div>
              )}
            </div>
          )}

          {(status === "failed" || status === "not_found") && (
            <div className="grid gap-2">
              {status === "failed" && payment && (
                <>
                  <Button
                    onClick={handleRetryPayment}
                    disabled={retrying}
                    size="lg"
                    className={
                      payment.provider.toLowerCase() === "uzum"
                        ? "w-full gap-2 bg-[#7000FF] hover:bg-[#5B00D6] text-white"
                        : "w-full gap-2"
                    }
                  >
                    {retrying ? <Loader2 className="w-5 h-5 animate-spin" /> : <RefreshCw className="w-5 h-5" />}
                    Qayta urinish
                  </Button>
                  <Button onClick={() => handleDownloadReceipt("a4")} disabled={downloading} variant="outline" size="sm" className="w-full gap-2">
                    {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                    Chekni yuklash (Bekor qilingan)
                  </Button>
                </>
              )}
              <Button asChild size="lg" className="w-full">
                <Link to={dashboardHref.replace("?paid=1", "")}>
                  <LayoutDashboard className="w-5 h-5 mr-2" /> Kabinetga qaytish
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="w-full">
                <Link to="/contact">Qo'llab-quvvatlash bilan bog'lanish</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

const Row = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex items-center justify-between gap-2 text-sm">
    <span className="text-muted-foreground">{label}:</span>
    <span className="text-foreground text-right">{value}</span>
  </div>
);

export default PaymentSuccessPage;

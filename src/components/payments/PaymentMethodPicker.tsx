import { getClickMiniAppState } from "@/lib/clickMiniApp";
import { useInClickShell } from "@/lib/clickShellContext";
import NasiyaPaymentPanel from "./NasiyaPaymentPanel";
import { usePaymentLegalGate } from "@/hooks/usePaymentLegalGate";
import { isNativeApp, openCheckout, publicOrigin } from "@/lib/nativeApp";
import { isNewPaynetPayment, PAYNET_PAY_URL, paynetSuccessPath } from "@/lib/paynetCheckout";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Loader2, CreditCard, Banknote, Building2, Copy, CheckCircle, Wallet, Send, AlertTriangle, RefreshCw, Clock, XCircle, FileText, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import PaymentSafetyNotice from "@/components/legal/PaymentSafetyNotice";
import { formatUzumPaymentError, getPaymentStatusMeta, normalizePaymentStatus, type CanonicalPaymentStatus } from "@/lib/paymentStatus";
import { downloadPaymentReceipt } from "@/utils/downloadPaymentReceipt";

export type PaymentMethod = "click" | "payme" | "uzum" | "uzum_nasiya" | "paynet" | "cash" | "bank";

interface PaymentMethodPickerProps {
  amount: number;
  purpose: string;
  referenceId?: string;
  returnUrl?: string;
  onCashSelected?: () => void;
  onBankSelected?: () => void;
  /** Bank rekvizitlari (klinika sozlamalaridan kelishi mumkin) */
  bankDetails?: {
    bank_name?: string;
    account_number?: string;
    mfo?: string;
    inn?: string;
    recipient?: string;
  };
  /** Faqat ko'rsatilishi kerak bo'lgan usullar */
  allowed?: PaymentMethod[];
  onBeforeConfirm?: (continuePayment: () => void) => void;
  className?: string;
  /** Med Coin / obuna paketi kodi (coin_40, sub_standard, ...) */
  packageCode?: string;
  /** Med Coin muassasa hisobiga tushishi kerak bo'lsa */
  org?: { id: string; type: string; name?: string; contractId?: string | null } | null;
}

const DEFAULT_BANK = {
  bank_name: "Klinika rekvizitlari",
  account_number: "—",
  mfo: "—",
  inn: "—",
  recipient: "—",
};

const PaymentMethodPicker = ({
  amount,
  purpose,
  referenceId,
  returnUrl,
  onCashSelected,
  onBankSelected,
  bankDetails,
  allowed: allowedMethods = ["click", "payme", "uzum", "paynet", "cash", "bank"],
  onBeforeConfirm,
  className = "",
  packageCode,
  org,
}: PaymentMethodPickerProps) => {
  // Inside the Click MiniApp only Click may be offered, whatever the surface allows on the website.
  const inClick = useInClickShell();
  const allowed: PaymentMethod[] = inClick ? ["click"] : allowedMethods;
  const { requestLegal, legalModal } = usePaymentLegalGate(purpose);
  const [method, setMethod] = useState<PaymentMethod>(allowed[0]);
  const [loading, setLoading] = useState(false);
  const [botLoading, setBotLoading] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [uzumSession, setUzumSession] = useState<{
    paymentId: string;
    checkoutUrl: string;
    status: CanonicalPaymentStatus;
    rawStatus: string;
  } | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [downloadingReceipt, setDownloadingReceipt] = useState(false);
  const [userPhone, setUserPhone] = useState<string>("");
  const [paynetWaiting, setPaynetWaiting] = useState(false);
  const navigate = useNavigate();
  const paynetBaseline = useRef<string | null>(null);
  const paynetChecking = useRef(false);
  const paynetActive = useRef(false);

  const finishPaynetReturn = useCallback(async () => {
    if (paynetChecking.current) return;
    paynetChecking.current = true;
    setLoading(true);
    setPayError(null);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Paynet to‘lovini ko‘rish uchun tizimga qayta kiring");

      for (let attempt = 0; attempt < 8; attempt += 1) {
        const { data: latest, error } = await supabase
          .from("platform_payments")
          .select("id")
          .eq("user_id", user.id)
          .eq("provider", "paynet")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (error) throw error;
        if (isNewPaynetPayment(latest?.id, paynetBaseline.current)) {
          paynetActive.current = false;
          setPaynetWaiting(false);
          navigate(paynetSuccessPath(String(latest.id)));
          return;
        }
        if (attempt < 7) await new Promise((resolve) => window.setTimeout(resolve, 1500));
      }
      toast({
        title: "Paynet to‘lovi hali ko‘rinmadi",
        description: "Paynet’da to‘lovni yakunlang. Tasdiq kechiksa, “To‘lovni tekshirish” tugmasini bosing.",
      });
    } catch (err: any) {
      const message = err?.message || "Paynet to‘lov holatini tekshirib bo‘lmadi";
      setPayError(message);
      toast({ title: "Paynet holati tekshirilmadi", description: message, variant: "destructive" });
    } finally {
      paynetChecking.current = false;
      paynetActive.current = false;
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (!paynetWaiting) return;
    const onReturn = () => {
      if (document.visibilityState === "visible") void finishPaynetReturn();
    };
    window.addEventListener("focus", onReturn);
    document.addEventListener("visibilitychange", onReturn);
    return () => {
      window.removeEventListener("focus", onReturn);
      document.removeEventListener("visibilitychange", onReturn);
    };
  }, [finishPaynetReturn, paynetWaiting]);

  useEffect(() => {
    if (method !== "paynet" || userPhone) return;
    let active = true;
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !active) return;
      const { data } = await supabase.from("profiles").select("phone").eq("user_id", user.id).maybeSingle();
      if (active && data?.phone) setUserPhone(String(data.phone));
    })();
    return () => { active = false; };
  }, [method, userPhone]);

  const refreshUzumStatus = async (paymentId: string) => {
    setCheckingStatus(true);
    try {
      const { data } = await supabase
        .from("platform_payments")
        .select("status")
        .eq("id", paymentId)
        .maybeSingle();
      if (data?.status) {
        const next = normalizePaymentStatus(data.status);
        setUzumSession((prev) => (prev && prev.paymentId === paymentId ? { ...prev, status: next, rawStatus: data.status } : prev));
      }
    } finally {
      setCheckingStatus(false);
    }
  };

  useEffect(() => {
    if (!uzumSession || uzumSession.status !== "pending") return;
    const timer = window.setInterval(() => {
      void refreshUzumStatus(uzumSession.paymentId);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [uzumSession]);

  const extraBody = {
    package_code: packageCode,
    org_id: org?.id,
    org_type: org?.type,
    org_name: org?.name,
    contract_id: org?.contractId ?? undefined,
  };


  const sendToBot = async () => {
    if (!amount || amount <= 0) {
      toast({ title: "Xatolik", description: "Noto'g'ri summa", variant: "destructive" });
      return;
    }
    setBotLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("telegram-payment-link", {
        body: {
          amount,
          purpose,
          reference_id: referenceId,
          return_url: returnUrl || `${publicOrigin()}/payment/success`,
          ...extraBody,
        },
      });
      if (error) {
        const context = "context" in error ? (error.context as Response | undefined) : undefined;
        const payload = context ? ((await context.clone().json().catch(() => null)) as { error?: string } | null) : null;
        throw new Error(payload?.error || error.message);
      }
      if (!data?.success) throw new Error(data?.error || "Yuborilmadi");
      toast({ title: "📲 Botga yuborildi", description: "Telegram botdagi tugmalar orqali to'lang" });
    } catch (err: any) {
      toast({ title: "Botga yuborilmadi", description: err?.message || "Xatolik", variant: "destructive" });
    } finally {
      setBotLoading(false);
    }
  };
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const bank = { ...DEFAULT_BANK, ...(bankDetails || {}) };

  const copy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    toast({ title: "✅ Nusxalandi", description: text });
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleOnlinePay = async (provider: "click" | "payme" | "uzum") => {
    if (!amount || amount <= 0) {
      toast({ title: "Xatolik", description: "Noto'g'ri summa", variant: "destructive" });
      return;
    }
    setPayError(null);
    setLoading(true);
    try {
      const fnName =
        provider === "payme"
          ? "payme-create-invoice"
          : provider === "uzum"
            ? "uzum-create-invoice"
            : "click-create-invoice";
      const { data, error } = await supabase.functions.invoke(fnName, {
        body: {
          amount,
          ...(provider === "click" && getClickMiniAppState().active ? { channel: "miniapp" } : {}),
          purpose,
          reference_id: referenceId,
          return_url: returnUrl || `${publicOrigin()}/payment/success`,
          ...extraBody,
        },
      });
      if (error) {
        const context = "context" in error ? error.context as Response | undefined : undefined;
        const payload = context ? await context.clone().json().catch(() => null) as { error?: string } | null : null;
        throw new Error(payload?.error || (context?.status === 401 ? "To'lov uchun tizimga qayta kiring" : error.message));
      }
      if (!data?.checkout_url) throw new Error("Checkout URL olinmadi");
      if (provider === "uzum" && data?.payment?.id) {
        setUzumSession({
          paymentId: String(data.payment.id),
          checkoutUrl: String(data.checkout_url),
          status: "pending",
          rawStatus: "pending",
        });
      }
      await openCheckout(data.checkout_url);
      setLoading(false);
    } catch (err: any) {
      const providerName = provider === "payme" ? "Payme" : provider === "uzum" ? "Uzum Bank" : "Click";
      const friendlyError =
        provider === "uzum"
          ? formatUzumPaymentError(err?.message)
          : err?.message || `${providerName} bilan bog'lanib bo'lmadi`;
      setPayError(friendlyError);
      toast({
        title: "To'lov xatoligi",
        description: friendlyError,
        variant: "destructive",
      });
      setLoading(false);
    }
  };

  const handleDownloadUzumReceipt = async () => {
    if (!uzumSession) return;
    setDownloadingReceipt(true);
    try {
      await downloadPaymentReceipt({
        paymentId: uzumSession.paymentId,
        amount,
        currency: "UZS",
        purpose,
        purposeLabel: purpose,
        provider: "uzum",
        status: uzumSession.rawStatus,
        referenceId,
        paidAt: new Date(),
        format: "a4",
      });
      toast({ title: "Chek yuklandi", description: "PDF chek muvaffaqiyatli saqlandi" });
    } catch (err: any) {
      toast({ title: "Chek yuklanmadi", description: err?.message || "Xatolik", variant: "destructive" });
    } finally {
      setDownloadingReceipt(false);
    }
  };

  const handlePaynet = async () => {
    if (paynetActive.current || paynetChecking.current) return;
    setPayError(null);
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Paynet orqali to‘lash uchun tizimga kiring");
      const { data: previous, error } = await supabase
        .from("platform_payments")
        .select("id")
        .eq("user_id", user.id)
        .eq("provider", "paynet")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      paynetBaseline.current = previous?.id ?? null;
      paynetActive.current = true;
      setPaynetWaiting(true);
      if (userPhone) navigator.clipboard?.writeText(userPhone).catch(() => {});

      if (isNativeApp()) {
        await openCheckout(PAYNET_PAY_URL, () => void finishPaynetReturn());
      } else {
        const popup = window.open(PAYNET_PAY_URL, "_blank", "noopener,noreferrer");
        if (!popup) throw new Error("Paynet sahifasini ochishga brauzer ruxsat bermadi. Qalqib chiquvchi oynalarga ruxsat bering.");
      }
      toast({
        title: "Paynet ochildi",
        description: `Paynet’da ${userPhone || "profilingizdagi telefon raqami"} orqali ${amount.toLocaleString("uz-UZ")} so‘m to‘lang. Qaytganingizda holat avtomatik tekshiriladi.`,
      });
    } catch (err: any) {
      paynetActive.current = false;
      setPaynetWaiting(false);
      const message = err?.message || "Paynet’ni ochib bo‘lmadi";
      setPayError(message);
      toast({ title: "Paynet ochilmadi", description: message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const runConfirm = () => {
    if (method === "click" || method === "payme" || method === "uzum") return handleOnlinePay(method);
    if (method === "paynet") {
      void handlePaynet();
      return;
    }
    if (method === "cash") {
      onCashSelected?.();
      toast({
        title: "💵 Naqd to'lov tanlandi",
        description: "Administrator yoki kassada to'lovni amalga oshiring",
      });
    }
    if (method === "bank") {
      onBankSelected?.();
      toast({
        title: "🏦 Bank o'tkazma tanlandi",
        description: "Rekvizitlar bo'yicha to'lov amalga oshiring",
      });
    }
  };

  const handleConfirm = async () => {
    if (onBeforeConfirm) {
      onBeforeConfirm(runConfirm);
      return;
    }
    if (await requestLegal()) runConfirm();
  };

  const allMethods: { id: PaymentMethod; label: string; desc: string; icon: any; color: string; badge?: string }[] = [
    { id: "click", label: "Click", desc: "Online to'lov • bir necha soniyada", icon: CreditCard, color: "text-[#00B4E5] bg-[#00B4E5]/10" },
    { id: "payme", label: "Payme", desc: "Payme orqali xavfsiz online to'lov", icon: Wallet, color: "text-[#33CCCC] bg-[#33CCCC]/10" },
    { id: "uzum", label: "Uzum Bank", desc: "Uzum Bank ilovasi orqali tezkor online to'lov", icon: Wallet, color: "text-[#7000FF] bg-[#7000FF]/10", badge: "UZUM" },
    { id: "uzum_nasiya", label: "Uzum Nasiya", desc: "3, 6 yoki 12 oy · bank jadvali bo‘yicha", icon: CreditCard, color: "text-primary bg-primary/10" },
    { id: "paynet", label: "Paynet", desc: "Naqd pul, Paynet bankomat, infokiosk va ilova orqali", icon: Banknote, color: "text-[#16A34A] bg-[#16A34A]/10", badge: "NAQD / ATM" },
    { id: "cash", label: "Naqd", desc: "Kassa yoki administrator orqali", icon: Banknote, color: "text-green-600 bg-green-500/10" },
    { id: "bank", label: "Bank o'tkazma", desc: "Yuridik shaxslar uchun", icon: Building2, color: "text-blue-600 bg-blue-500/10" },
  ];
  const methods = allMethods.filter(m => allowed.includes(m.id) || (m.id === "uzum_nasiya" && !inClick && allowed.some(id => ["click", "payme", "uzum"].includes(id))));

  return (
    <div className={cn("space-y-4", className)}>
      {legalModal}
      <PaymentSafetyNotice />
      <div>
        <h4 className="font-semibold text-foreground mb-3">To'lov usulini tanlang</h4>
        <div className="grid gap-2">
          {methods.map(m => {
            const Icon = m.icon;
            const active = method === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMethod(m.id);
                  setPayError(null);
                }}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-xl border-2 text-left transition-all",
                  active
                    ? "border-primary bg-primary/5 shadow-sm"
                    : "border-border hover:border-primary/50 bg-card"
                )}
              >
                <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center shrink-0", m.color)}>
                  {m.id === "uzum" ? (
                    <span className="font-heading font-extrabold text-base leading-none">U</span>
                  ) : m.id === "paynet" ? (
                    <span className="font-heading font-extrabold text-base leading-none">P</span>
                  ) : (
                    <Icon className="w-5 h-5" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-foreground text-sm">{m.label}</p>
                    {m.badge && (
                      <span className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide",
                        m.id === "paynet" ? "bg-[#16A34A]/15 text-[#16A34A]" : "bg-[#7000FF]/10 text-[#7000FF]",
                      )}>
                        {m.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{m.desc}</p>
                </div>
                {active && <CheckCircle className="w-5 h-5 text-primary shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {method === "uzum_nasiya" && <NasiyaPaymentPanel amount={amount} purpose={purpose} referenceId={referenceId} packageCode={packageCode} returnUrl={returnUrl} org={org} />}

      {method === "bank" && (
        <div className="bg-muted/50 rounded-xl border border-border p-4 space-y-2 text-sm">
          <p className="font-semibold text-foreground mb-2">🏦 Bank rekvizitlari</p>
          {[
            { label: "Bank", val: bank.bank_name, key: "bank" },
            { label: "Hisob raqam", val: bank.account_number, key: "acc" },
            { label: "MFO", val: bank.mfo, key: "mfo" },
            { label: "INN", val: bank.inn, key: "inn" },
            { label: "Qabul qiluvchi", val: bank.recipient, key: "rec" },
          ].map(r => (
            <div key={r.key} className="flex items-center justify-between gap-2 py-1 border-b border-border last:border-0">
              <span className="text-muted-foreground text-xs">{r.label}:</span>
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-medium text-foreground text-xs truncate">{r.val}</span>
                {r.val && r.val !== "—" && (
                  <button onClick={() => copy(r.val || "", r.key)} className="text-primary hover:opacity-70">
                    {copiedField === r.key ? <CheckCircle className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
            </div>
          ))}
          <p className="text-xs text-muted-foreground pt-2">
            💡 To'lov maqsadiga: <span className="font-mono font-semibold">{purpose}{referenceId ? ` #${referenceId}` : ""}</span>
          </p>
        </div>
      )}

      {method === "cash" && (
        <div className="bg-green-50 dark:bg-green-950/30 rounded-xl border border-green-200 dark:border-green-900 p-4 text-sm">
          <p className="font-semibold text-green-800 dark:text-green-300 mb-1">💵 Naqd to'lov tartibi</p>
          <p className="text-green-700 dark:text-green-400 text-xs">
            1. Klinika kassasiga yoki administratorga murojaat qiling<br/>
            2. To'lov ID: <span className="font-mono font-bold">{referenceId || purpose}</span><br/>
            3. Summa: <span className="font-bold">{amount.toLocaleString("uz-UZ")} so'm</span><br/>
            4. Chek olishni unutmang
          </p>
        </div>
      )}

      {method === "paynet" && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/25 p-4 text-sm space-y-2.5">
          <p className="font-semibold text-emerald-900 dark:text-emerald-200">
            Paynet — naqd pul, bankomat (infokiosk) yoki ilova orqali to'lov
          </p>
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2 py-1 border-b border-emerald-500/20">
              <span className="text-muted-foreground">Xizmat nomi / kodi:</span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono font-bold text-foreground">MED ALL · 10424</span>
                <button type="button" onClick={() => copy("10424", "paynet_code")} className="text-emerald-700 dark:text-emerald-400 hover:opacity-75">
                  {copiedField === "paynet_code" ? <CheckCircle className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 py-1 border-b border-emerald-500/20">
              <span className="text-muted-foreground">Hisob telefon raqami:</span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono font-bold text-foreground">{userPhone || "Profilingizdagi +998 raqam"}</span>
                {userPhone && (
                  <button type="button" onClick={() => copy(userPhone, "paynet_phone")} className="text-emerald-700 dark:text-emerald-400 hover:opacity-75">
                    {copiedField === "paynet_phone" ? <CheckCircle className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 py-1">
              <span className="text-muted-foreground">To'lov summasi:</span>
              <span className="font-bold text-foreground">{amount.toLocaleString("uz-UZ")} so'm</span>
            </div>
          </div>
          <ol className="list-decimal list-inside space-y-1 text-xs text-emerald-900/85 dark:text-emerald-200/85">
            <li>Yaqin Paynet bankomati (infokiosk), shoxobcha yoki Paynet ilovasini oching.</li>
            <li>“MED ALL” (kod: <b>10424</b>) xizmatini tanlab, telefon raqamingizni kiriting.</li>
            <li>Naqd pul kiriting yoki kartadan to'lang — mablag' avans hamyoningizga avtomatik tushadi.</li>
          </ol>
          <a href="/payment-guides/paynet" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
            Paynet orqali to'lash qo'llanmasi <ExternalLink className="w-3 h-3" />
          </a>
          {paynetWaiting && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full gap-2 border-emerald-500/40"
              disabled={loading}
              onClick={() => void finishPaynetReturn()}
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              To‘lovni tekshirish
            </Button>
          )}
        </div>
      )}

      {payError && (
        <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm space-y-2.5">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold text-destructive">
                {method === "uzum" ? "Uzum Bank to'lovi amalga oshmadi" : "To'lov amalga oshmadi"}
              </p>
              <p className="text-xs text-foreground/85">{payError}</p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleConfirm}
            disabled={loading}
            className="w-full gap-2 border-destructive/40 text-destructive hover:bg-destructive/10"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            Qayta urinish
          </Button>
        </div>
      )}

      {uzumSession && method === "uzum" && (() => {
        const meta = getPaymentStatusMeta(uzumSession.rawStatus);
        return (
          <div
            className={cn(
              "rounded-xl border p-3.5 text-sm space-y-2.5",
              meta.key === "paid" && "border-green-500/40 bg-green-500/10",
              meta.key === "pending" && "border-amber-500/40 bg-amber-500/10",
              meta.key === "cancelled" && "border-destructive/40 bg-destructive/10"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold">
                {meta.key === "paid" && <CheckCircle className="w-4 h-4 text-green-600 shrink-0" />}
                {meta.key === "pending" && <Clock className="w-4 h-4 text-amber-600 shrink-0" />}
                {meta.key === "cancelled" && <XCircle className="w-4 h-4 text-destructive shrink-0" />}
                <span>Uzum Bank to'lov holati</span>
              </div>
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-xs font-bold",
                  meta.key === "paid" && "bg-green-600 text-white",
                  meta.key === "pending" && "bg-amber-500 text-white",
                  meta.key === "cancelled" && "bg-destructive text-destructive-foreground"
                )}
              >
                {meta.label}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">{meta.description}</p>
            <div className="flex flex-wrap gap-2">
              {meta.key === "pending" && (
                <>
                  <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => void openCheckout(uzumSession.checkoutUrl)}>
                    <ExternalLink className="w-3.5 h-3.5" /> Uzum Bankni ochish
                  </Button>
                  <Button type="button" size="sm" variant="outline" className="gap-1.5" disabled={checkingStatus} onClick={() => void refreshUzumStatus(uzumSession.paymentId)}>
                    {checkingStatus ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                    Holatni tekshirish
                  </Button>
                </>
              )}
              {meta.key === "cancelled" && (
                <Button type="button" size="sm" className="gap-1.5 bg-[#7000FF] hover:bg-[#5B00D6] text-white" disabled={loading} onClick={handleConfirm}>
                  {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  Qayta urinish
                </Button>
              )}
              <Button type="button" size="sm" variant="ghost" className="gap-1.5" disabled={downloadingReceipt} onClick={handleDownloadUzumReceipt}>
                {downloadingReceipt ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                Chek ({meta.label})
              </Button>
            </div>
          </div>
        );
      })()}

      {method !== "uzum_nasiya" && <Button
        onClick={handleConfirm}
        disabled={loading}
        size="lg"
        className={cn(
          "w-full gap-2",
          method === "click" && "bg-[#00B4E5] hover:bg-[#0098C2] text-white",
          method === "payme" && "bg-[#33CCCC] hover:bg-[#2BB3B3] text-white",
          method === "uzum" && "bg-[#7000FF] hover:bg-[#5B00D6] text-white",
          method === "paynet" && "bg-[#16A34A] hover:bg-[#15803D] text-white"
        )}
      >
        {loading ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : method === "click" ? (
          <CreditCard className="w-5 h-5" />
        ) : method === "payme" || method === "uzum" ? (
          <Wallet className="w-5 h-5" />
        ) : method === "cash" || method === "paynet" ? (
          <Banknote className="w-5 h-5" />
        ) : (
          <Building2 className="w-5 h-5" />
        )}
        {method === "click" && "Click orqali to'lash"}
        {method === "payme" && "Payme orqali to'lash"}
        {method === "uzum" && "Uzum Bank orqali to'lash"}
        {method === "paynet" && (paynetWaiting ? "Paynet’ni qayta ochish" : "Paynet orqali to'lash")}
        {method === "cash" && "Naqd to'lovni tasdiqlash"}
        {method === "bank" && "Bank o'tkazmani tasdiqlash"}
        {amount > 0 && (
          <span className="ml-auto font-bold">{amount.toLocaleString("uz-UZ")} so'm</span>
        )}
      </Button>}

      {(method === "click" || method === "payme" || method === "uzum") && (
        <Button
          type="button"
          variant="outline"
          onClick={async () => { if (await requestLegal()) await sendToBot(); }}
          disabled={botLoading}
          className="w-full gap-2"
        >
          {botLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          To'lov havolasini Telegram botga yuborish
        </Button>
      )}
    </div>

  );
};

export default PaymentMethodPicker;

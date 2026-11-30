import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { CheckCircle2, Copy, Loader2, Play, RefreshCw, Send, ShieldCheck, XCircle } from "lucide-react";

const PAYNET_METHODS = [
  "GetInformation",
  "PerformTransaction",
  "CheckTransaction",
  "CancelTransaction",
  "GetStatement",
] as const;

type PaynetMethod = (typeof PAYNET_METHODS)[number];

interface RpcCallResult {
  ok: boolean;
  status: number;
  target: string;
  target_url: string;
  method: string;
  transaction_id: number | null;
  request: unknown;
  response: unknown;
}

interface StepResult {
  name: string;
  ok: boolean;
  httpStatus?: number;
  detail: string;
}

interface PaynetTx {
  provider_trn_id: number;
  transaction_id: number;
  phone: string;
  amount_uzs: number;
  state: number;
  performed_at: string;
  cancelled_at: string | null;
}

export default function PaynetAdminPanel() {
  const [cfg, setCfg] = useState<{
    username: string;
    service_id: number;
    password_configured: boolean;
    direct_url: string;
    proxy_url: string;
  } | null>(null);
  const [transactions, setTransactions] = useState<PaynetTx[]>([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [testing, setTesting] = useState(false);
  const [sendingMethod, setSendingMethod] = useState<PaynetMethod | null>(null);
  const [phone, setPhone] = useState("");
  const [amountUzs, setAmountUzs] = useState("5000");
  const [txIdInput, setTxIdInput] = useState("");
  const [rpcTarget, setRpcTarget] = useState<"proxy" | "direct">("proxy");
  const [rpcResult, setRpcResult] = useState<RpcCallResult | null>(null);
  const [checks, setChecks] = useState<StepResult[]>([]);
  const [flowResult, setFlowResult] = useState<{
    ok: boolean;
    phone: string;
    passed: number;
    total: number;
    steps: StepResult[];
  } | null>(null);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.functions.invoke("paynet-admin-diag", { body: { action: "config" } });
    if (error) {
      toast.error(error.message);
    } else if (data?.config) {
      setCfg(data.config);
      setTransactions(data.transactions ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  const runHealthcheck = async () => {
    setChecking(true);
    const { data, error } = await supabase.functions.invoke("paynet-admin-diag", { body: { action: "healthcheck" } });
    if (error) {
      toast.error(error.message);
    } else {
      setChecks(data?.checks ?? []);
      if (data?.ok) toast.success("Paynet tekshiruvlari muvaffaqiyatli o'tdi");
      else toast.warning("Paynet tekshiruvida ogohlantirish bor");
    }
    setChecking(false);
  };

  const runFullFlow = async () => {
    setTesting(true);
    setFlowResult(null);
    const { data, error } = await supabase.functions.invoke("paynet-admin-diag", {
      body: { action: "test_flow", phone: phone.trim() || undefined },
    });
    if (error || data?.error) {
      toast.error(data?.error || error?.message || "Paynet sinovi bajarilmadi");
    } else {
      setFlowResult(data);
      if (data.ok) toast.success(`Paynet UWS: ${data.passed}/${data.total} test muvaffaqiyatli`);
      else toast.error(`Paynet UWS: ${data.passed}/${data.total} o'tdi`);
      await loadConfig();
    }
    setTesting(false);
  };

  const sendRpcMethod = async (method: PaynetMethod) => {
    if ((method === "GetInformation" || method === "PerformTransaction") && !phone.trim()) {
      toast.error("Avval telefon raqamini (+998XXXXXXXXX) kiriting");
      return;
    }
    if ((method === "CheckTransaction" || method === "CancelTransaction") && !txIdInput.trim()) {
      toast.error("Tranzaksiya ID kiriting yoki avval PerformTransaction yuboring");
      return;
    }
    const parsedAmount = Number(amountUzs);
    if (method === "PerformTransaction" && (!Number.isFinite(parsedAmount) || parsedAmount < 100)) {
      toast.error("Summa kamida 100 so'm bo'lishi kerak");
      return;
    }

    setSendingMethod(method);
    const { data, error } = await supabase.functions.invoke("paynet-admin-diag", {
      body: {
        action: "rpc",
        method,
        target: rpcTarget,
        phone: phone.trim() || undefined,
        amount_uzs: method === "PerformTransaction" ? parsedAmount : undefined,
        transaction_id: txIdInput.trim() ? Number(txIdInput.trim()) : undefined,
      },
    });

    if (error || data?.error) {
      toast.error(data?.error || error?.message || `${method} so'rovi bajarilmadi`);
    } else {
      setRpcResult(data as RpcCallResult);
      if (data?.transaction_id) setTxIdInput(String(data.transaction_id));
      if (data?.ok) {
        toast.success(`${method}: muvaffaqiyatli (HTTP ${data.status})`);
      } else {
        const errCode = data?.response?.error?.code;
        toast.warning(`${method}: javob olindi${errCode ? ` (kod ${errCode})` : ""}`);
      }
      if (method === "PerformTransaction" || method === "CancelTransaction") {
        await loadConfig();
      }
    }
    setSendingMethod(null);
  };

  const copy = async (val: string) => {
    await navigator.clipboard.writeText(val);
    toast.success("Nusxalandi");
  };

  return (
    <Card>
      <CardHeader className="pb-3 flex flex-row flex-wrap items-center justify-between gap-2">
        <div>
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Paynet UWS JSON-RPC 2.0 diagnostika va sinov
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">
            GetInformation · PerformTransaction · CheckTransaction · GetStatement · CancelTransaction
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => void runHealthcheck()} disabled={checking || loading}>
            {checking ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5 mr-1.5" />}
            URL tekshirish
          </Button>
          <Button size="sm" onClick={() => void runFullFlow()} disabled={testing || loading}>
            {testing ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Play className="h-3.5 w-3.5 mr-1.5" />}
            5 metod sinovi
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {cfg && (
          <div className="grid gap-2 sm:grid-cols-3 rounded-lg border p-3 text-xs bg-muted/30">
            <div>
              <span className="text-muted-foreground block">Username / Service ID</span>
              <span className="font-mono font-semibold">{cfg.username} · {cfg.service_id}</span>
            </div>
            <div>
              <span className="text-muted-foreground block">Basic Auth paroli</span>
              <Badge variant={cfg.password_configured ? "default" : "destructive"} className="mt-0.5">
                {cfg.password_configured ? "Sozlangan" : "Sozlanmagan"}
              </Badge>
            </div>
            <div>
              <span className="text-muted-foreground block">TAS-IX endpoint</span>
              <div className="flex items-center gap-1">
                <code className="font-mono text-[11px] truncate">{cfg.proxy_url}</code>
                <Button size="icon" variant="ghost" className="h-5 w-5" onClick={() => void copy(cfg.proxy_url)}>
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Sinov telefoni (+998XXXXXXXXX, bo'sh qolsa avtomatik tanlanadi)"
            className="max-w-sm h-9 text-xs"
          />
          <span className="text-[11px] text-muted-foreground">
            Sinov +1 000 so'm o'tkazadi va CancelTransaction bilan darhol qaytaradi.
          </span>
        </div>

        <div className="rounded-lg border p-3 space-y-3 bg-muted/20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold flex items-center gap-1.5">
                <Send className="h-3.5 w-3.5 text-emerald-600" />
                To'lov testi va JSON-RPC 2.0 so'rov yuborish (Paynet)
              </p>
              <p className="text-[11px] text-muted-foreground">
                Istalgan Paynet metodini haqiqiy Basic Auth bilan alohida yuboring va JSON javobini tekshiring.
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-md border p-0.5 bg-background">
              <Button
                size="sm"
                variant={rpcTarget === "proxy" ? "default" : "ghost"}
                className="h-7 px-2 text-[11px]"
                onClick={() => setRpcTarget("proxy")}
              >
                TAS-IX Proxy
              </Button>
              <Button
                size="sm"
                variant={rpcTarget === "direct" ? "default" : "ghost"}
                className="h-7 px-2 text-[11px]"
                onClick={() => setRpcTarget("direct")}
              >
                To'g'ridan-to'g'ri
              </Button>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="space-y-1">
              <Label className="text-[11px]">Telefon raqami (phone)</Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+998901234567"
                className="h-9 text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">Summa (so'm)</Label>
              <Input
                value={amountUzs}
                onChange={(e) => setAmountUzs(e.target.value.replace(/[^\d]/g, ""))}
                inputMode="numeric"
                placeholder="5000"
                className="h-9 text-xs font-mono"
              />
              <p className="text-[10px] text-muted-foreground">
                Paynetga {Math.round(Number(amountUzs || 0) * 100).toLocaleString("uz-UZ")} tiyin yuboriladi.
              </p>
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">Tranzaksiya ID (ixtiyoriy)</Label>
              <Input
                value={txIdInput}
                onChange={(e) => setTxIdInput(e.target.value.replace(/[^\d]/g, ""))}
                inputMode="numeric"
                placeholder="Avtomatik yaratiladi"
                className="h-9 text-xs font-mono"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PAYNET_METHODS.map((method) => (
              <Button
                key={method}
                size="sm"
                variant={method === "PerformTransaction" ? "default" : "outline"}
                className="h-8 text-xs"
                disabled={sendingMethod !== null || loading}
                onClick={() => void sendRpcMethod(method)}
              >
                {sendingMethod === method && <Loader2 className="h-3 w-3 mr-1.5 animate-spin" />}
                {method}
              </Button>
            ))}
          </div>

          {rpcResult && (
            <div className="space-y-2 rounded-md border bg-background p-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-mono">
                  {rpcResult.ok ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 text-destructive shrink-0" />
                  )}
                  <span className="font-semibold">{rpcResult.method}</span>
                  <Badge variant={rpcResult.ok ? "default" : "destructive"} className="text-[10px]">
                    HTTP {rpcResult.status}
                  </Badge>
                </div>
                <span className="text-[11px] font-mono text-muted-foreground truncate">{rpcResult.target_url}</span>
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                <div>
                  <p className="text-[10px] font-semibold text-muted-foreground mb-1">Yuborilgan so'rov (Request)</p>
                  <pre className="max-h-44 overflow-auto rounded bg-muted p-2 text-[11px] font-mono">
                    {JSON.stringify(rpcResult.request, null, 2)}
                  </pre>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-muted-foreground mb-1">Qaytgan javob (Response)</p>
                  <pre className="max-h-44 overflow-auto rounded bg-muted p-2 text-[11px] font-mono">
                    {JSON.stringify(rpcResult.response, null, 2)}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>

        {checks.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold">URL va proksi tekshiruvi</p>
            {checks.map((c) => (
              <div key={c.name} className="flex items-start justify-between gap-2 rounded border p-2 text-xs">
                <div className="flex items-center gap-1.5 font-mono">
                  {c.ok ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" /> : <XCircle className="h-3.5 w-3.5 text-destructive shrink-0" />}
                  <span>{c.name}</span>
                </div>
                <span className="text-muted-foreground text-right">{c.detail}</span>
              </div>
            ))}
          </div>
        )}

        {flowResult && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold">
                To'liq JSON-RPC 2.0 sinovi ({flowResult.phone})
              </p>
              <Badge variant={flowResult.ok ? "default" : "destructive"}>
                {flowResult.passed}/{flowResult.total} o'tdi
              </Badge>
            </div>
            {flowResult.steps.map((s) => (
              <div key={s.name} className="flex items-start justify-between gap-2 rounded border p-2 text-xs">
                <div className="flex items-center gap-1.5">
                  {s.ok ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" /> : <XCircle className="h-3.5 w-3.5 text-destructive shrink-0" />}
                  <span className="font-medium">{s.name}</span>
                </div>
                <span className="text-muted-foreground text-right">{s.detail}</span>
              </div>
            ))}
          </div>
        )}

        {transactions.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold">Oxirgi Paynet tranzaksiyalari ({transactions.length})</p>
            <div className="max-h-48 overflow-auto space-y-1">
              {transactions.map((tx) => (
                <div key={tx.provider_trn_id} className="flex flex-wrap items-center justify-between gap-2 rounded border px-2.5 py-1.5 text-xs">
                  <button
                    type="button"
                    className="font-mono text-left hover:underline"
                    title="Tranzaksiya ID ni test maydoniga ko'chirish"
                    onClick={() => {
                      setTxIdInput(String(tx.transaction_id));
                      setPhone(`+${tx.phone}`);
                      toast.info(`#${tx.transaction_id} test maydoniga tanlandi`);
                    }}
                  >
                    #{tx.transaction_id} · +{tx.phone}
                  </button>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{Number(tx.amount_uzs).toLocaleString("uz-UZ")} so'm</span>
                    <Badge variant={tx.state === 1 ? "default" : "outline"}>
                      {tx.state === 1 ? "Faol (1)" : "Bekor (2)"}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { CheckCircle2, Copy, Loader2, Play, RefreshCw, ShieldCheck, XCircle } from "lucide-react";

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
  const [phone, setPhone] = useState("");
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
                  <span className="font-mono">#{tx.transaction_id} · +{tx.phone}</span>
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
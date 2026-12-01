import { useEffect, useState } from "react";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ExternalLink, FilePlus2, Loader2, RefreshCw } from "lucide-react";
import { nasiyaPriceForPeriod, type NasiyaPeriodMonths } from "@/lib/nasiyaPricing";

interface NasiyaResult {
  ok?: boolean; error?: string; warning?: string; stage?: string;
  configured?: boolean; phone?: string; server?: string;
  eligible?: boolean; buyer_status?: number; has_limit?: boolean;
  http_status?: number; response_code?: number; provider_detail?: string | null; contract_id?: number; ext_order_id?: number;
  order_id?: number; tariff?: string; requested_period?: number; period_months?: number; sent_price?: number; total?: number; webview_url?: string;
}

const PERIODS: NasiyaPeriodMonths[] = [3, 6, 12];

export default function NasiyaAdminPanel() {
  const [config, setConfig] = useState<NasiyaResult | null>(null);
  const [result, setResult] = useState<NasiyaResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [amount, setAmount] = useState("1000000");
  const [periodMonths, setPeriodMonths] = useState<NasiyaPeriodMonths>(3);
  const [category, setCategory] = useState("1");
  const [unitId, setUnitId] = useState("1");
  const [submitted, setSubmitted] = useState(false);
  const send = async (action: "config" | "check" | "create") => {
    setBusy(true);
    if (action === "create") setSubmitted(true);
    try {
      const { data, error } = await supabase.functions.invoke("uzum-nasiya-admin", { body: action === "create" ? { action, amount: Number(amount), period_months: periodMonths, category: Number(category), unit_id: Number(unitId), request_id: crypto.randomUUID() } : { action } });
      if (error) {
        const detail = error instanceof FunctionsHttpError ? await error.context.json().catch(() => null) : null;
        setResult({ ok: false, error: detail?.error ?? "Nasiya sinovi bajarilmadi. Ulanish va admin ruxsatini tekshiring.", provider_detail: detail?.provider_detail ?? null });
        if (action === "create") setSubmitted(false);
        return;
      }
      if (action === "config") setConfig(data);
      else {
        setResult(data);
        if (action === "create" && (data?.http_status === 422 || (data?.stage !== "created" && data?.stage !== "unknown" && data?.stage !== "create"))) {
          setSubmitted(false);
        }
      }
    } catch { setResult({ ok: false, error: "Aloqa uzildi. Qayta yaratishdan oldin bankdagi shartnomani tekshiring." }); }
    finally { setBusy(false); }
  };
  useEffect(() => { void send("config"); }, []);
  const parsedAmount = Number(amount);
  const validAmount = Number.isSafeInteger(parsedAmount) && parsedAmount > 0 && parsedAmount <= 100000000;
  const valid = validAmount && Number.isSafeInteger(Number(category)) && Number(category) > 0 && Number.isSafeInteger(Number(unitId)) && Number(unitId) > 0;
  const sentPreview = validAmount ? nasiyaPriceForPeriod(parsedAmount, periodMonths) : null;
  return <Card data-testid="nasiya-admin-panel">
    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
      <CardTitle className="text-base">Uzum Nasiya · test shartnomasi</CardTitle>
      <Badge variant="secondary">SANDBOX · {periodMonths} oy</Badge>
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Badge variant={config?.configured ? "default" : "outline"}>{config?.configured ? "Token sozlangan" : "Token tekshirilmoqda"}</Badge>
        <span>{config?.phone}</span>
        <span className="break-all text-xs text-muted-foreground">{config?.server}</span>
      </div>
      <div className="space-y-1.5">
        <Label>Sinov muddati</Label>
        <div className="flex flex-wrap gap-2">
          {PERIODS.map(m => (
            <Button key={m} type="button" size="sm" variant={periodMonths === m ? "default" : "outline"} onClick={() => setPeriodMonths(m)} disabled={submitted}>
              {m} oy
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          {periodMonths === 3
            ? `3 oylikda +12% ustama qo‘shiladi${sentPreview ? ` (${parsedAmount.toLocaleString("uz-UZ")} → ${sentPreview.toLocaleString("uz-UZ")} so‘m)` : ""}. 3 oy mavjud bo‘lmasa 6/12 oylik tarif tanlanadi.`
            : `${periodMonths} oylikda qo‘shimcha ustama qo‘shilmaydi — bankning o‘z tarifi qo‘llanadi.`}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div><Label htmlFor="nasiya-amount">Asosiy narx (so‘m)</Label><Input id="nasiya-amount" type="number" min="1" max="100000000" value={amount} onChange={e => setAmount(e.target.value)} disabled={submitted} /></div>
        <div>
          <Label htmlFor="nasiya-category">Bank kategoriya ID</Label>
          <Input id="nasiya-category" type="number" min="1" value={category} onChange={e => setCategory(e.target.value)} disabled={submitted} />
          <p className="mt-1 text-xs text-muted-foreground">Tovar/xizmat toifasi kodi (OpenAPI tavsiyalari: 12 yoki 1; bank boshqa ID bersa o‘zgartiring).</p>
        </div>
        <div>
          <Label htmlFor="nasiya-unit">Bank o‘lchov birligi ID</Label>
          <Input id="nasiya-unit" type="number" min="1" value={unitId} onChange={e => setUnitId(e.target.value)} disabled={submitted} />
          <p className="mt-1 text-xs text-muted-foreground">O‘lchov birligi kodi, masalan dona/xizmat (standart: 1 — sinov qiymati).</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => void send("check")} disabled={busy || !config?.configured}><RefreshCw className="mr-2 h-4 w-4" />Test hisobini tekshirish</Button>
        <Button onClick={() => void send("create")} disabled={busy || !config?.configured || !valid || submitted}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FilePlus2 className="mr-2 h-4 w-4" />}Test shartnomasi yaratish</Button>
        {submitted && !busy && (
          <Button type="button" variant="outline" onClick={() => { setSubmitted(false); setResult(null); }}>Yangi sinov</Button>
        )}
      </div>
      {result && <div className="space-y-2 border-t pt-3 text-sm" role="status">
        {result.error && <p className="text-destructive">{result.error}</p>}
        {result.provider_detail && <p className="break-words text-xs font-medium text-destructive">Bank tafsiloti: {result.provider_detail}</p>}
        {result.warning && <p className="text-destructive">{result.warning}</p>}
        {result.http_status != null && <p>Bank javobi: HTTP {result.http_status}{result.response_code != null ? ` · kod ${result.response_code}` : ""}</p>}
        {result.buyer_status != null && <p>Hisob holati: {result.buyer_status} · {result.has_limit ? "Limit mavjud" : "Limit mavjud emas"}</p>}
        {result.stage === "created" && (
          <p>
            Test shartnomasi yaratildi: ID {result.contract_id ?? "olinmadi"}
            {result.tariff ? ` · tarif ${result.tariff}` : ""}
            {result.period_months ? ` (${result.period_months} oy)` : ""}
            {result.sent_price != null ? ` · yuborilgan narx: ${result.sent_price.toLocaleString("uz-UZ")} so‘m` : ""}
            {result.total != null ? ` · bank hisoblagan summa: ${result.total.toLocaleString("uz-UZ")} so‘m` : ""}
          </p>
        )}
        {result.stage === "created" && result.requested_period && result.period_months && result.requested_period !== result.period_months && (
          <p className="text-xs text-muted-foreground">Bankda {result.requested_period} oylik tarif mavjud bo‘lmagani uchun {result.period_months} oylik tarif tanlandi.</p>
        )}
        {result.webview_url && <Button variant="outline" asChild><a href={result.webview_url} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Bank tasdiqlash oynasini ochish</a></Button>}
      </div>}
    </CardContent>
  </Card>;
}
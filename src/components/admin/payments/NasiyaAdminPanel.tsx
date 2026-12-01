import { useCallback, useEffect, useRef, useState } from "react";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Check, CheckCircle2, Copy, ExternalLink, FileCheck2, FilePlus2, History, Loader2, RefreshCw, SearchCheck, Trash2, XCircle } from "lucide-react";
import { nasiyaPriceForPeriod, type NasiyaPeriodMonths } from "@/lib/nasiyaPricing";
import {
  clearNasiyaHistory,
  formatNasiyaTelegramReply,
  getNasiyaContractStatusMeta,
  loadNasiyaAutoconfirm,
  loadNasiyaHistory,
  saveNasiyaAutoconfirm,
  saveNasiyaHistory,
  type NasiyaHistoryItem,
  type NasiyaId,
} from "@/lib/nasiyaSandboxHistory";

interface NasiyaResult {
  ok?: boolean; error?: string; warning?: string; stage?: string;
  configured?: boolean; phone?: string; server?: string;
  eligible?: boolean; buyer_status?: number; has_limit?: boolean;
  http_status?: number; response_code?: number; provider_detail?: string | null;
  contract_id?: NasiyaId | null; ext_order_id?: NasiyaId | null; order_id?: NasiyaId | null;
  tariff?: string; requested_period?: number; period_months?: number; sent_price?: number; total?: number; webview_url?: string | null;
  contract_status?: number | null; is_signed?: boolean; client_act_pdf?: string | null;
  autoconfirm_triggered?: boolean; already_confirmed?: boolean;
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
  const [history, setHistory] = useState<NasiyaHistoryItem[]>(() => loadNasiyaHistory());
  const [selectedId, setSelectedId] = useState<string | null>(() => loadNasiyaHistory()[0]?.id ?? null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [autoconfirm, setAutoconfirm] = useState<boolean>(() => loadNasiyaAutoconfirm());
  const [contractActionBusy, setContractActionBusy] = useState<"check_status" | "confirm" | "cancel" | null>(null);
  const [pendingCancelId, setPendingCancelId] = useState<NasiyaId | null>(null);
  const awaitingWebviewContractRef = useRef<NasiyaId | null>(null);
  const handledReturnRef = useRef(false);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(cur => (cur === key ? null : cur)), 2000);
    } catch {
      // clipboard unavailable
    }
  };

  const patchContractInHistory = useCallback((contractId: NasiyaId, patch: Partial<NasiyaHistoryItem>) => {
    setHistory(prev => {
      const next = prev.map(item =>
        item.contract_id != null && String(item.contract_id) === String(contractId)
          ? { ...item, ...patch, status_checked_at: new Date().toISOString() }
          : item,
      );
      return saveNasiyaHistory(next);
    });
  }, []);

  const runContractAction = useCallback(async (
    action: "check_status" | "confirm" | "cancel",
    contractId: NasiyaId,
    opts?: { autoconfirm?: boolean },
  ) => {
    setContractActionBusy(action);
    if (action === "cancel") setPendingCancelId(null);
    try {
      const body = action === "check_status"
        ? { action, contract_id: contractId, autoconfirm: opts?.autoconfirm ?? false }
        : { action, contract_id: contractId };
      const { data, error } = await supabase.functions.invoke("uzum-nasiya-admin", { body });
      if (error) {
        const detail = error instanceof FunctionsHttpError ? await error.context.json().catch(() => null) : null;
        const stage = action === "confirm" ? "confirm" : action === "cancel" ? "cancel" : "status";
        setResult({ ok: false, stage, error: detail?.error ?? "Shartnoma amalini bajarib bo‘lmadi.", provider_detail: detail?.provider_detail ?? null });
        return;
      }
      setResult(data);
      if (data?.stage === "status" || data?.stage === "confirmed" || data?.stage === "cancelled") {
        patchContractInHistory(contractId, {
          contract_status: typeof data.contract_status === "number" ? data.contract_status : null,
          ...(typeof data.is_signed === "boolean" ? { is_signed: data.is_signed } : {}),
          ...(typeof data.client_act_pdf === "string" ? { client_act_pdf: data.client_act_pdf } : {}),
        });
      }
    } catch {
      const stage = action === "confirm" ? "confirm" : action === "cancel" ? "cancel" : "status";
      setResult({ ok: false, stage, error: "Bank bilan aloqa uzildi. Qayta urinib ko‘ring." });
    } finally {
      setContractActionBusy(null);
    }
  }, [patchContractInHistory]);

  const send = async (action: "config" | "check" | "create") => {
    setBusy(true);
    if (action === "create") setSubmitted(true);
    try {
      const returnUrl = typeof window !== "undefined" ? `${window.location.origin}/admin/payment-sandbox` : undefined;
      const { data, error } = await supabase.functions.invoke("uzum-nasiya-admin", {
        body: action === "create"
          ? { action, amount: Number(amount), period_months: periodMonths, category: Number(category), unit_id: Number(unitId), request_id: crypto.randomUUID(), ...(returnUrl ? { return_url: returnUrl } : {}) }
          : { action },
      });
      if (error) {
        const detail = error instanceof FunctionsHttpError ? await error.context.json().catch(() => null) : null;
        setResult({ ok: false, error: detail?.error ?? "Nasiya sinovi bajarilmadi. Ulanish va admin ruxsatini tekshiring.", provider_detail: detail?.provider_detail ?? null });
        if (action === "create") setSubmitted(false);
        return;
      }
      if (action === "config") setConfig(data);
      else {
        setResult(data);
        if (action === "create" && data?.stage === "created") {
          const entry: NasiyaHistoryItem = {
            id: typeof data.request_id === "string" && data.request_id ? data.request_id : crypto.randomUUID(),
            created_at: new Date().toISOString(),
            contract_id: data.contract_id ?? null,
            order_id: data.order_id ?? null,
            ext_order_id: data.ext_order_id ?? null,
            tariff: typeof data.tariff === "string" ? data.tariff : null,
            period_months: typeof data.period_months === "number" ? data.period_months : null,
            sent_price: typeof data.sent_price === "number" ? data.sent_price : null,
            total: typeof data.total === "number" ? data.total : null,
            webview_url: typeof data.webview_url === "string" ? data.webview_url : null,
            contract_status: 0,
            is_signed: false,
          };
          setHistory(prev => saveNasiyaHistory([entry, ...prev.filter(i => i.id !== entry.id)]));
          setSelectedId(entry.id);
        }
        if (action === "create" && (data?.http_status === 422 || (data?.stage !== "created" && data?.stage !== "unknown" && data?.stage !== "create"))) {
          setSubmitted(false);
        }
      }
    } catch { setResult({ ok: false, error: "Aloqa uzildi. Qayta yaratishdan oldin bankdagi shartnomani tekshiring." }); }
    finally { setBusy(false); }
  };
  useEffect(() => { void send("config"); }, []);

  useEffect(() => {
    if (!config?.configured || handledReturnRef.current || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("nasiya_return") !== "1") return;
    handledReturnRef.current = true;
    const reqId = params.get("nasiya_request_id");
    const target = (reqId ? history.find(item => item.id === reqId) : null) ?? history[0] ?? null;
    if (target) setSelectedId(target.id);
    params.delete("nasiya_return");
    params.delete("nasiya_request_id");
    const cleanQuery = params.toString();
    const cleanUrl = `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ""}${window.location.hash}`;
    window.history.replaceState({}, "", cleanUrl);
    if (target?.contract_id != null && target.contract_status !== 1) {
      void runContractAction("check_status", target.contract_id, { autoconfirm });
    }
  }, [config?.configured, history, autoconfirm, runContractAction]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onReturn = () => {
      if (document.visibilityState === "hidden") return;
      const pendingContractId = awaitingWebviewContractRef.current;
      if (pendingContractId == null || !config?.configured || contractActionBusy) return;
      awaitingWebviewContractRef.current = null;
      void runContractAction("check_status", pendingContractId, { autoconfirm });
    };
    window.addEventListener("focus", onReturn);
    document.addEventListener("visibilitychange", onReturn);
    return () => {
      window.removeEventListener("focus", onReturn);
      document.removeEventListener("visibilitychange", onReturn);
    };
  }, [config?.configured, contractActionBusy, autoconfirm, runContractAction]);

  const parsedAmount = Number(amount);
  const validAmount = Number.isSafeInteger(parsedAmount) && parsedAmount > 0 && parsedAmount <= 100000000;
  const valid = validAmount && Number.isSafeInteger(Number(category)) && Number(category) > 0 && Number.isSafeInteger(Number(unitId)) && Number(unitId) > 0;
  const sentPreview = validAmount ? nasiyaPriceForPeriod(parsedAmount, periodMonths) : null;
  const activeContract = history.find(item => item.id === selectedId) ?? history[0] ?? null;
  const activeStatusMeta = getNasiyaContractStatusMeta(activeContract?.contract_status);
  const telegramReply = activeContract ? formatNasiyaTelegramReply(activeContract) : "";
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
        {result.stage === "status" && (
          <p>
            Shartnoma holati (ID {result.contract_id}): <span className="font-medium">{getNasiyaContractStatusMeta(result.contract_status).label}</span>
            {result.is_signed ? " · mijoz imzolagan" : " · imzolanmagan"}
          </p>
        )}
        {result.stage === "confirmed" && (
          <p className="font-medium text-emerald-700 dark:text-emerald-400">
            {result.autoconfirm_triggered ? "Avtomatik tasdiqlandi (Autoconfirm): " : "Shartnoma muvaffaqiyatli tasdiqlangan: "}
            ID {result.contract_id} · Status 1
          </p>
        )}
        {result.stage === "cancelled" && (
          <p className="font-medium text-destructive">
            Shartnoma muvaffaqiyatli bekor qilindi (contracts/cancel): ID {result.contract_id} · Status 5
          </p>
        )}
        {result.client_act_pdf && (
          <Button variant="outline" size="sm" asChild>
            <a href={result.client_act_pdf} target="_blank" rel="noopener noreferrer">
              <FileCheck2 className="mr-2 h-4 w-4" />Imzolangan akt (PDF)
            </a>
          </Button>
        )}
        {result.webview_url && (
          <Button variant="outline" asChild>
            <a
              href={result.webview_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => { if (result.contract_id != null) awaitingWebviewContractRef.current = result.contract_id; }}
            >
              <ExternalLink className="mr-2 h-4 w-4" />Bank tasdiqlash oynasini ochish
            </a>
          </Button>
        )}
      </div>}
      {activeContract && (
        <div className="space-y-3 rounded-lg border border-primary/30 bg-primary/5 p-4" data-testid="nasiya-contract-summary">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-semibold">Uzum Nasiya test shartnomasi ma’lumotlari</div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Badge variant={activeStatusMeta.variant} data-testid="nasiya-contract-status-badge">{activeStatusMeta.label}</Badge>
              {activeContract.tariff && <Badge variant="secondary">{activeContract.tariff}</Badge>}
              {activeContract.period_months != null && <span>{activeContract.period_months} oy</span>}
              {activeContract.total != null && <span>{activeContract.total.toLocaleString("uz-UZ")} so‘m</span>}
            </div>
          </div>
          <div className="space-y-2 rounded-md border bg-background p-3" data-testid="nasiya-contract-actions">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">{activeStatusMeta.description}</p>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-primary"
                  checked={autoconfirm}
                  onChange={e => setAutoconfirm(saveNasiyaAutoconfirm(e.target.checked))}
                  data-testid="nasiya-autoconfirm-toggle"
                />
                WebView’dan qaytganda avtomatik tasdiqlash (Autoconfirm)
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!config?.configured || activeContract.contract_id == null || contractActionBusy !== null}
                onClick={() => activeContract.contract_id != null && void runContractAction("check_status", activeContract.contract_id, { autoconfirm })}
                data-testid="nasiya-check-status-btn"
              >
                {contractActionBusy === "check_status" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <SearchCheck className="mr-2 h-4 w-4" />}
                Holatni tekshirish
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!config?.configured || activeContract.contract_id == null || contractActionBusy !== null || activeContract.contract_status === 1 || activeContract.contract_status === 5 || activeContract.contract_status === 9}
                onClick={() => activeContract.contract_id != null && void runContractAction("confirm", activeContract.contract_id)}
                data-testid="nasiya-confirm-btn"
              >
                {contractActionBusy === "confirm" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
                {activeContract.contract_status === 1 ? "Tasdiqlangan" : "Shartnomani tasdiqlash (Confirm)"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={!config?.configured || activeContract.contract_id == null || contractActionBusy !== null || !activeStatusMeta.canCancel}
                onClick={() => activeContract.contract_id != null && setPendingCancelId(activeContract.contract_id)}
                data-testid="nasiya-cancel-btn"
              >
                {contractActionBusy === "cancel" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <XCircle className="mr-2 h-4 w-4" />}
                {activeContract.contract_status === 5 ? "Bekor qilingan" : "Bekor qilish (Cancel)"}
              </Button>
              {activeContract.client_act_pdf && (
                <Button type="button" size="sm" variant="outline" asChild>
                  <a href={activeContract.client_act_pdf} target="_blank" rel="noopener noreferrer">
                    <FileCheck2 className="mr-2 h-4 w-4" />Akt PDF
                  </a>
                </Button>
              )}
            </div>
            {pendingCancelId != null && String(pendingCancelId) === String(activeContract.contract_id) && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-2.5 text-xs" data-testid="nasiya-cancel-confirm-bar">
                <span className="font-medium text-destructive">
                  ID {activeContract.contract_id} shartnomasini bank orqali bekor qilishni tasdiqlaysizmi?
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={contractActionBusy !== null}
                    onClick={() => activeContract.contract_id != null && void runContractAction("cancel", activeContract.contract_id)}
                    data-testid="nasiya-cancel-confirm-btn"
                  >
                    Ha, bekor qilish
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => setPendingCancelId(null)}>
                    Bekor qilmaslik
                  </Button>
                </div>
              </div>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-2 rounded-md border bg-background p-3">
              <div className="min-w-0">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">contract_id</div>
                <div className="truncate font-mono text-2xl font-bold select-all" data-testid="nasiya-contract-id">
                  {activeContract.contract_id ?? "—"}
                </div>
              </div>
              {activeContract.contract_id != null && (
                <Button type="button" size="sm" variant="outline" onClick={() => void copyText("contract_id", String(activeContract.contract_id))}>
                  {copiedKey === "contract_id" ? <Check className="mr-1.5 h-4 w-4" /> : <Copy className="mr-1.5 h-4 w-4" />}
                  {copiedKey === "contract_id" ? "Nusxalandi" : "Nusxalash"}
                </Button>
              )}
            </div>
            <div className="flex items-center justify-between gap-2 rounded-md border bg-background p-3">
              <div className="min-w-0">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">order_id</div>
                <div className="truncate font-mono text-2xl font-bold select-all" data-testid="nasiya-order-id">
                  {activeContract.order_id ?? "—"}
                </div>
                {activeContract.ext_order_id != null && (
                  <div className="text-xs text-muted-foreground">ext_order_id: {activeContract.ext_order_id}</div>
                )}
              </div>
              {activeContract.order_id != null && (
                <Button type="button" size="sm" variant="outline" onClick={() => void copyText("order_id", String(activeContract.order_id))}>
                  {copiedKey === "order_id" ? <Check className="mr-1.5 h-4 w-4" /> : <Copy className="mr-1.5 h-4 w-4" />}
                  {copiedKey === "order_id" ? "Nusxalandi" : "Nusxalash"}
                </Button>
              )}
            </div>
          </div>
          <div className="space-y-1.5 rounded-md border bg-background p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">Telegram uchun tayyor ruscha javob (Max)</span>
              <Button type="button" size="sm" variant="secondary" onClick={() => void copyText("telegram_reply", telegramReply)} data-testid="nasiya-copy-reply">
                {copiedKey === "telegram_reply" ? <Check className="mr-1.5 h-4 w-4" /> : <Copy className="mr-1.5 h-4 w-4" />}
                {copiedKey === "telegram_reply" ? "Nusxalandi" : "Javobni nusxalash"}
              </Button>
            </div>
            <p className="break-words rounded bg-muted/50 p-2.5 font-mono text-xs select-all" data-testid="nasiya-telegram-reply">{telegramReply}</p>
          </div>
          {activeContract.webview_url && result?.stage !== "created" && (
            <Button variant="outline" size="sm" asChild>
              <a
                href={activeContract.webview_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => { if (activeContract.contract_id != null) awaitingWebviewContractRef.current = activeContract.contract_id; }}
              >
                <ExternalLink className="mr-2 h-4 w-4" />Bank tasdiqlash oynasini ochish
              </a>
            </Button>
          )}
        </div>
      )}
      {history.length > 0 && (
        <div className="space-y-2 border-t pt-3" data-testid="nasiya-history-list">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <History className="h-3.5 w-3.5" />Oxirgi test shartnomalari tarixi ({history.length})
            </div>
            <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs text-muted-foreground" onClick={() => { clearNasiyaHistory(); setHistory([]); setSelectedId(null); }}>
              <Trash2 className="mr-1 h-3.5 w-3.5" />Tozalash
            </Button>
          </div>
          <div className="max-h-48 space-y-1.5 overflow-y-auto">
            {history.map(item => {
              const active = item.id === activeContract?.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => { setSelectedId(item.id); setPendingCancelId(null); }}
                  className={`flex w-full flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-xs transition-colors ${active ? "border-primary bg-primary/5 font-medium" : "border-border hover:bg-muted/50"}`}
                >
                  <span className="font-mono">contract: {item.contract_id ?? "—"} · order: {item.order_id ?? "—"}</span>
                  <span className="text-muted-foreground">
                    {item.contract_status != null ? `Status ${item.contract_status} · ` : ""}
                    {item.period_months ? `${item.period_months} oy` : ""}{item.total != null ? ` · ${item.total.toLocaleString("uz-UZ")} so‘m` : ""}{item.created_at ? ` · ${new Date(item.created_at).toLocaleString("uz-UZ")}` : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </CardContent>
  </Card>;
}
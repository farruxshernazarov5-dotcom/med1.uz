import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileCheck2, Loader2, Receipt } from 'lucide-react';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { saveDeviceFiles } from '@/lib/deviceFiles';

type Contract = { id: string; payment_id: string | null; contract_id: number | null; created_at: string; quote: unknown };
export default function NasiyaContractDocuments({ onCount }: { onCount?: (count: number) => void } = {}) {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const tr = (uz: string, ru: string, en: string) => lang === 'ru' ? ru : lang === 'en' ? en : uz;
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setContracts([]); setError(false);
    if (!user) return;
    supabase.from('nasiya_checkouts').select('id,payment_id,contract_id,created_at,quote').eq('user_id', user.id).eq('state', 'confirmed').eq('contract_status', 1).order('created_at', { ascending: false }).then(({ data, error }) => {
      if (active) { setContracts(data ?? []); onCount?.(data?.length ?? 0); setError(Boolean(error)); }
    });
    return () => { active = false; };
  }, [user?.id, retry, onCount]);

  const download = async (paymentId: string) => {
    if (busy) return;
    setBusy(paymentId);
    try {
      const { data, error } = await supabase.functions.invoke('uzum-nasiya', { body: { action: 'document', payment_id: paymentId } });
      if (error) {
        let message = tr('Hujjat yuklanmadi. Qayta urining.', 'Документ не загружен. Повторите попытку.', 'Document unavailable. Try again.');
        if (error instanceof FunctionsHttpError) { const detail = await error.context.json().catch(() => null); message = detail?.error ?? message; }
        throw new Error(message);
      }
      if (!data?.url) throw new Error(tr('Hujjat hali tayyor emas', 'Документ ещё не готов', 'Document is not ready yet'));
      const res = await fetch(data.url);
      if (!res.ok) throw new Error(tr('Hujjatni yuklab bo‘lmadi', 'Не удалось скачать документ', 'Download failed'));
      const blob = await res.blob();
      const mode = await saveDeviceFiles([{ blob, filename: data.filename || `uzum-nasiya-${paymentId}.pdf` }], 'Uzum Nasiya shartnomasi');
      toast.success(mode === 'shared'
        ? tr('Saqlash yoki ulashish oynasi ochildi', 'Открыто окно сохранения или отправки', 'Save or share sheet opened')
        : tr('Hujjat yuklandi', 'Документ скачан', 'Document downloaded'));
    } catch (e) { toast.error(e instanceof Error ? e.message : tr('Hujjat yuklanmadi', 'Документ недоступен', 'Document unavailable')); }
    finally { setBusy(null); }
  };

  if (error) return <div role="alert" className="mb-5 text-sm text-destructive">{tr('Nasiya hujjatlari yuklanmadi.', 'Документы Nasiya не загрузились.', 'Nasiya documents could not load.')} <Button variant="ghost" size="sm" onClick={() => setRetry(v => v + 1)}>{tr('Qayta urinish', 'Повторить', 'Retry')}</Button></div>;
  if (!contracts.length) return null;
  return <section className="mb-6 space-y-3" aria-label="Uzum Nasiya shartnomalari">
    <h3 className="flex items-center gap-2 font-semibold"><FileCheck2 className="h-5 w-5 text-primary"/>Uzum Nasiya — {tr('shartnomalar va cheklar', 'договоры и чеки', 'contracts and receipts')}</h3>
    {contracts.map(c => {
      const quote = c.quote && typeof c.quote === 'object' ? c.quote as Record<string, unknown> : {};
      return <article key={c.id} className="rounded-lg border border-border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">№{c.contract_id}</span><Badge variant="secondary">{tr('Imzolangan', 'Подписан', 'Signed')}</Badge></div>
        <p className="my-2 text-sm text-muted-foreground">{new Date(c.created_at).toLocaleDateString()} · {String(quote.period_months ?? '—')} {tr('oy', 'мес.', 'months')} · {Number(quote.total ?? 0).toLocaleString()} {tr('so‘m', 'сум', 'UZS')}</p>
        {c.payment_id && <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" disabled={busy !== null} onClick={() => { if(c.payment_id) void download(c.payment_id); }}>{busy === c.payment_id ? <Loader2 className="h-4 w-4 animate-spin"/> : <Download className="h-4 w-4"/>}{tr('Shartnomani yuklash', 'Скачать договор', 'Download contract')}</Button><Button asChild variant="outline" size="sm"><Link to={`/payment/success?payment_id=${c.payment_id}&provider=uzum_nasiya`}><Receipt className="h-4 w-4"/>{tr('Chek', 'Чек', 'Receipt')}</Link></Button></div>}
      </article>;
    })}
  </section>;
}
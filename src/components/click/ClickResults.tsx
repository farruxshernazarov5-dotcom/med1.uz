import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Brain, Copy, Download, FileText, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { MOBILE_AI_SERVICES } from '@/data/mobileAiCatalog';
import { clickServiceText, useClickTr } from '@/lib/clickI18n';
import { MarkdownView } from '@/lib/markdownRender';
import { radiologyReportMarkdown } from '@/lib/radiologyReport';

type Row = { id: string; service_id: string; content: string; created_at: string };
/** Radiology modules are recorded under an `ai-` prefixed service ID. */
const catalogService = (id: string) => MOBILE_AI_SERVICES.find(item => item.id === id || `ai-${item.id}` === id);

/** Every AI answer the server saved for this account: read, filter by service, download as PDF, delete. */
export default function ClickResults() {
  const { user } = useAuth();
  const { tr, lang, locale } = useClickTr();
  const client = useQueryClient();
  const key = ['click-ai-results', user?.id];
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState<Row | null>(null);
  const [saving, setSaving] = useState(false);
  const list = useQuery({
    queryKey: key, enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('ai_chat_history').select('id,service_id,content,created_at').eq('user_id', user!.id).eq('role', 'assistant').order('created_at', { ascending: false }).limit(200);
      if (error) throw error;
      return data as Row[];
    },
  });
  const remove = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from('ai_chat_history').delete().eq('id', id); if (error) throw error; },
    onSuccess: () => { setOpen(null); return client.invalidateQueries({ queryKey: key }); },
    onError: () => toast.error(tr('O‘chirib bo‘lmadi. Qayta urinib ko‘ring.', 'Не удалось удалить. Попробуйте ещё раз.', 'Could not delete. Try again.')),
  });
  const name = (id: string) => { const service = catalogService(id); return service ? clickServiceText(service, lang)[0] : id.replace(/[-_]/g, ' '); };
  const when = (value: string) => new Date(value).toLocaleString(locale, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const pdf = async (row: Row) => {
    setSaving(true);
    try {
      const { downloadAiReport } = await import('@/lib/vitals/report');
      await downloadAiReport({ title: `Med AI - ${name(row.service_id)}`, conclusion: row.content, name: user?.user_metadata?.full_name || user?.email || '', date: row.created_at });
    } catch { toast.error(tr('PDF yaratilmadi. Qayta urinib ko‘ring.', 'Не удалось создать PDF. Попробуйте ещё раз.', 'The PDF could not be created. Try again.')); }
    finally { setSaving(false); }
  };
  const rows = list.data ?? [];
  const services = [...new Set(rows.map(row => row.service_id))];
  const shown = rows.filter(row => filter === 'all' || row.service_id === filter);

  return <section>
    <h1 className="flex items-center gap-2 text-2xl font-semibold"><Brain className="h-6 w-6 text-ai-purple" />{tr('AI xulosalarim', 'Мои AI-заключения', 'My AI conclusions')}</h1>
    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{tr('AI bergan har bir javob shu yerda avtomatik saqlanadi. Xulosani ochib, PDF qilib yuklab olishingiz mumkin.', 'Каждый ответ AI автоматически сохраняется здесь. Откройте заключение, чтобы скачать его в PDF.', 'Every AI answer is saved here automatically. Open a conclusion to download it as a PDF.')}</p>
    {list.isPending ? <p role="status" className="mt-6 text-sm text-muted-foreground">{tr('Yuklanmoqda…', 'Загрузка…', 'Loading…')}</p>
      : list.isError ? <p role="alert" className="mt-6 text-sm text-destructive">{tr('Xulosalarni o‘qib bo‘lmadi. Sahifani qayta oching.', 'Не удалось загрузить заключения. Откройте страницу заново.', 'The conclusions could not be loaded. Reopen the page.')}</p>
      : !rows.length ? <div className="mt-6 rounded-2xl border border-dashed border-border p-6 text-center"><p className="text-sm font-semibold">{tr('Hali xulosa yo‘q', 'Заключений пока нет', 'No conclusions yet')}</p><p className="mt-1 text-xs text-muted-foreground">{tr('Istalgan AI xizmatidan foydalaning — javobi shu yerda paydo bo‘ladi.', 'Воспользуйтесь любым AI-сервисом — ответ появится здесь.', 'Use any AI service — its answer will appear here.')}</p><Button asChild size="sm" className="mt-4"><Link to="/click">{tr('AI xizmatlarini ochish', 'Открыть AI-сервисы', 'Open AI services')}</Link></Button></div>
      : <>
        <nav aria-label={tr('Xizmat bo‘yicha saralash', 'Фильтр по сервису', 'Filter by service')} className="mt-5 flex gap-2 overflow-x-auto pb-1">{['all', ...services].map(id => <Button key={id} size="sm" variant={filter === id ? 'default' : 'outline'} aria-pressed={filter === id} className="shrink-0 rounded-full" onClick={() => setFilter(id)}>{id === 'all' ? tr('Barchasi', 'Все', 'All') : name(id)} · {id === 'all' ? rows.length : rows.filter(row => row.service_id === id).length}</Button>)}</nav>
        <ul className="mt-4 space-y-3">{shown.map(row => <li key={row.id}><button type="button" onClick={() => setOpen(row)} className="flex w-full items-start gap-3 rounded-2xl border border-border bg-card p-4 text-left transition-transform active:scale-[0.99]">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ai-purple/15 text-ai-purple"><FileText className="h-5 w-5" /></span>
          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{name(row.service_id)}</span><span className="block text-xs text-muted-foreground">{when(row.created_at)}</span><span className="mt-1 line-clamp-2 block text-xs text-muted-foreground">{row.content.replace(/[#*_`>|{}"\[\]]/g, ' ').slice(0, 160)}</span></span>
        </button></li>)}</ul>
      </>}
    <Dialog open={!!open} onOpenChange={value => !value && setOpen(null)}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto max-sm:inset-0 max-sm:h-[100dvh] max-sm:max-h-[100dvh] max-sm:w-full max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-none max-sm:border-0">
        {open && <>
          <DialogTitle className="flex items-center gap-2 break-words pr-6"><Brain className="h-5 w-5 shrink-0 text-ai-purple" />{name(open.service_id)}</DialogTitle>
          <DialogDescription>{when(open.created_at)}</DialogDescription>
          <MarkdownView source={radiologyReportMarkdown(open.content) ?? open.content} className="min-w-0 max-w-full break-words text-sm leading-relaxed [&>div]:max-w-full [&>div]:overflow-x-auto [&_pre]:overflow-x-auto" />
          <p className="text-[11px] text-muted-foreground">{tr('AI xulosasi shifokor tashxisini almashtirmaydi.', 'Заключение AI не заменяет диагноз врача.', 'An AI conclusion does not replace a doctor’s diagnosis.')}</p>
          <Button className="w-full" disabled={saving} onClick={() => void pdf(open)}>{saving ? <Loader2 className="animate-spin" /> : <Download />}{tr('PDF yuklab olish', 'Скачать PDF', 'Download PDF')}</Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => void navigator.clipboard?.writeText(open.content).then(() => toast.success(tr('Nusxa olindi', 'Скопировано', 'Copied')))}><Copy />{tr('Nusxa olish', 'Копировать', 'Copy')}</Button>
            <Button variant="outline" className="text-destructive" disabled={remove.isPending} onClick={() => remove.mutate(open.id)}><Trash2 />{tr('O‘chirish', 'Удалить', 'Delete')}</Button>
          </div>
        </>}
      </DialogContent>
    </Dialog>
  </section>;
}

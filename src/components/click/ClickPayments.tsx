import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, CircleCheck, FlaskConical, Loader2, RotateCcw, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { readClickRequests, submitClickRequest } from '@/lib/clickRequests';
import { CLICK_TEST_SERVICE } from '@/lib/clickShell';

const when = (value: string | null) => value ? new Date(value).toLocaleString('uz-UZ', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
const money = (value: number) => `${Number(value).toLocaleString('ru-RU')} so‘m`;
const REFUND_SUBJECT = 'Pulni qaytarish';

/** A rehearsal of the pay → refund path: recorded on the server, no Click billing call, no money moved. */
export function ClickTestPayment() {
  const { user } = useAuth();
  const client = useQueryClient();
  const key = ['click-test-payments', user?.id];
  const list = useQuery({
    queryKey: key, enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('click_test_payments').select('id,amount,status,paid_at,refunded_at').order('created_at', { ascending: false }).limit(10);
      if (error) throw error;
      return data;
    },
  });
  const pay = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('click_test_pay');
      if (error) throw new Error(error.message.includes('TEST_LIMIT') ? 'Bugungi sinovlar soni tugadi. Ertaga urinib ko‘ring.' : 'Sinov to‘lovi bajarilmadi. Qayta urinib ko‘ring.');
    },
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
  const refund = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('click_test_refund', { p_id: id });
      if (error) throw new Error('Sinov qaytarilmadi. Qayta urinib ko‘ring.');
    },
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
  return <section>
    <div className="overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-primary/25 via-ai-purple/15 to-card p-6">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs"><FlaskConical className="h-3.5 w-3.5" />Sinov rejimi</span>
      <h1 className="mt-4 text-2xl font-semibold">{CLICK_TEST_SERVICE.title}</h1>
      <p className="mt-1 text-4xl font-bold tracking-tight">{money(CLICK_TEST_SERVICE.amount)}</p>
      <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />Bu sinov: Click hisobingizdan pul yechilmaydi. To‘lov va qaytarish bosqichlari serverda qayd etiladi, shunda butun yo‘lni xavfsiz tekshirish mumkin.</p>
      <Button className="mt-5 h-12 w-full rounded-xl" disabled={pay.isPending} onClick={() => pay.mutate()}>{pay.isPending && <Loader2 className="animate-spin" />}Sinov to‘lovini bajarish</Button>
      {pay.isError && <p role="alert" className="mt-3 text-sm text-destructive">{pay.error.message}</p>}
    </div>
    <h2 className="mb-3 mt-7 text-sm font-semibold">Sinovlar tarixi</h2>
    {list.isPending ? <p role="status" className="text-sm text-muted-foreground">Yuklanmoqda…</p>
      : list.isError ? <p role="alert" className="text-sm text-destructive">Sinovlar tarixini o‘qib bo‘lmadi.</p>
      : !list.data.length ? <p className="rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">Hali sinov o‘tkazilmagan. Yuqoridagi tugmani bosing.</p>
      : <ul className="space-y-3">{list.data.map(row => <li key={row.id} className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold">{money(row.amount)}</span><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${row.status === 'refunded' ? 'bg-muted text-muted-foreground' : 'bg-medical-green/15 text-medical-green'}`}>{row.status === 'refunded' ? 'Qaytarildi (sinov)' : 'To‘landi (sinov)'}</span></div>
        <ol className="mt-3 space-y-1.5 text-xs text-muted-foreground">
          <li className="flex items-center gap-2"><CircleCheck className="h-3.5 w-3.5 text-medical-green" />Hisob-faktura yaratildi va to‘lov tasdiqlandi · {when(row.paid_at)}</li>
          {row.refunded_at && <li className="flex items-center gap-2"><RotateCcw className="h-3.5 w-3.5 text-primary" />Pul qaytarildi · {when(row.refunded_at)}</li>}
        </ol>
        <p className="mt-2 text-[11px] text-muted-foreground">Sinov raqami: {row.id.slice(0, 8)}</p>
        {row.status === 'paid' && <Button variant="outline" size="sm" className="mt-3 w-full" disabled={refund.isPending} onClick={() => refund.mutate(row.id)}><RotateCcw />Pulni qaytarishni sinash</Button>}
      </li>)}</ul>}
    {refund.isError && <p role="alert" className="mt-3 text-sm text-destructive">{refund.error.message}</p>}
  </section>;
}

const PAID = new Set(['completed', 'paid']);
/** Real Click payments of this account and refund requests for them; the refund itself is confirmed by an operator in Click. */
export function ClickRefund() {
  const { user } = useAuth();
  const client = useQueryClient();
  const [open, setOpen] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const payments = useQuery({
    queryKey: ['click-payments', user?.id], enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('platform_payments').select('id,amount,status,created_at,paid_at').eq('provider', 'click').order('created_at', { ascending: false }).limit(20);
      if (error) throw error;
      return data;
    },
  });
  const requests = useQuery({
    queryKey: ['click-refund-requests', user?.id], enabled: !!user,
    queryFn: async () => (await readClickRequests()).filter(row => row.subject.startsWith(REFUND_SUBJECT)),
  });
  const ask = useMutation({
    mutationFn: async (payment: { id: string; amount: number }) => {
      if (reason.trim().length < 5) throw new Error('Sababni qisqacha yozing (kamida 5 belgi).');
      await submitClickRequest(user!.id, `${REFUND_SUBJECT} · ${payment.id}`, `To‘lov: ${payment.id}\nSumma: ${money(payment.amount)}\nSabab: ${reason.trim()}`);
    },
    onSuccess: () => { setOpen(null); setReason(''); return client.invalidateQueries({ queryKey: ['click-refund-requests', user?.id] }); },
  });
  const requestFor = (id: string) => requests.data?.find(row => row.subject.endsWith(id));
  return <section>
    <h1 className="text-2xl font-semibold">Pulni qaytarish</h1>
    <ol className="mt-4 space-y-2 rounded-2xl border border-border bg-card p-5 text-sm leading-relaxed text-muted-foreground">
      <li><b className="text-foreground">1.</b> To‘lovingizni tanlang va sababini yozing.</li>
      <li><b className="text-foreground">2.</b> Operator to‘lovni Click tizimida tekshiradi.</li>
      <li><b className="text-foreground">3.</b> Click tasdiqlagach, pul to‘lov qilingan Click hisobingizga qaytadi va holat shu yerda yangilanadi.</li>
    </ol>
    <h2 className="mb-3 mt-7 text-sm font-semibold">Click orqali to‘lovlarim</h2>
    {payments.isPending || requests.isPending ? <p role="status" className="text-sm text-muted-foreground">Yuklanmoqda…</p>
      : payments.isError || requests.isError ? <p role="alert" className="text-sm text-destructive">To‘lovlarni o‘qib bo‘lmadi. Sahifani qayta oching.</p>
      : !payments.data.length ? <p className="rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">Click orqali to‘lov topilmadi.</p>
      : <ul className="space-y-3">{payments.data.map(row => {
        const request = requestFor(row.id);
        return <li key={row.id} className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold">{money(row.amount)}</span><span className="text-xs text-muted-foreground">{when(row.paid_at ?? row.created_at)}</span></div>
          <p className="mt-1 text-xs text-muted-foreground">{row.status === 'refunded' ? 'Qaytarilgan' : PAID.has(row.status) ? 'To‘langan' : row.status === 'pending' ? 'To‘lov kutilmoqda' : 'Bekor qilingan'} · {row.id.slice(0, 8)}</p>
          {request ? <div className="mt-3 rounded-xl bg-muted/60 p-3 text-xs"><p className="flex items-center gap-2 font-medium"><BadgeCheck className="h-4 w-4 text-primary" />{request.status === 'resolved' ? 'So‘rovga javob berildi' : request.status === 'in_progress' ? 'So‘rov ko‘rib chiqilmoqda' : 'So‘rov yuborildi'}</p>{request.response && <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{request.response}</p>}</div>
            : PAID.has(row.status) && (open === row.id ? <form className="mt-3 space-y-2" onSubmit={event => { event.preventDefault(); ask.mutate(row); }}>
              <Textarea value={reason} onChange={event => setReason(event.target.value)} maxLength={500} aria-label="Qaytarish sababi" placeholder="Masalan: pul yechildi, lekin xizmat ochilmadi" />
              {ask.isError && <p role="alert" className="text-xs text-destructive">{ask.error.message}</p>}
              <div className="flex gap-2"><Button type="submit" size="sm" disabled={ask.isPending}>So‘rovni yuborish</Button><Button type="button" variant="ghost" size="sm" onClick={() => setOpen(null)}>Bekor qilish</Button></div>
            </form> : <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => { setOpen(row.id); setReason(''); ask.reset(); }}><RotateCcw />Qaytarishni so‘rash</Button>)}
        </li>;
      })}</ul>}
  </section>;
}

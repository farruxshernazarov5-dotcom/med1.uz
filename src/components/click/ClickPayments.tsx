import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, CircleCheck, FlaskConical, Loader2, RotateCcw, ShieldCheck } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { readClickRequests, submitClickRequest } from '@/lib/clickRequests';
import { CLICK_TEST_SERVICE } from '@/lib/clickShell';
import { useClickTr } from '@/lib/clickI18n';
import { openCheckout } from '@/lib/nativeApp';

const PAID = new Set(['completed', 'paid']);
/** Stored with the request, so operators always read the same subject whatever language the user chose. */
const REFUND_SUBJECT = 'Pulni qaytarish';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The real 1 000 so‘m Click payment: the server sets the price and only Click's signed callback marks it paid. */
export function ClickTestPayment() {
  const { user } = useAuth();
  const { tr, locale, money } = useClickTr();
  const [params] = useSearchParams();
  const returned = UUID.test(params.get('payment_id') ?? '') ? params.get('payment_id') : null;
  const when = (value: string | null) => value ? new Date(value).toLocaleString(locale, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
  const payments = useQuery({
    queryKey: ['click-test-real', user?.id], enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('platform_payments').select('id,amount,status,created_at,paid_at').eq('provider', 'click').eq('purpose', 'click_test').order('created_at', { ascending: false }).limit(5);
      if (error) throw error;
      return data;
    },
    // After returning from Click the signed callback may still be on its way, so re-read for about a minute.
    refetchInterval: query => (returned && query.state.dataUpdateCount < 20 && query.state.data?.some(row => row.id === returned && row.status === 'pending') ? 3000 : false),
  });
  const failed = tr('To‘lovni boshlab bo‘lmadi. Qayta urinib ko‘ring.', 'Не удалось начать оплату. Попробуйте ещё раз.', 'The payment could not be started. Try again.');
  const pay = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('click-create-invoice', {
        body: { amount: CLICK_TEST_SERVICE.amount, purpose: 'click_test', channel: 'miniapp', return_url: 'https://med1.uz/click/test' },
      });
      if (error) {
        const status = 'context' in error ? (error.context as Response | undefined)?.status : undefined;
        throw new Error(status === 503 ? tr('Click to‘lovi hali ulanmagan.', 'Оплата через Click ещё не подключена.', 'Click payment is not connected yet.') : failed);
      }
      if (!data?.checkout_url) throw new Error(failed);
      await openCheckout(data.checkout_url, undefined, { serviceId: data.miniapp?.service_id, miniAppId: data.miniapp?.mid ?? undefined });
    },
  });
  const label = (status: string) => status === 'refunded' ? tr('Qaytarilgan', 'Возвращён', 'Refunded') : PAID.has(status) ? tr('To‘langan', 'Оплачен', 'Paid') : status === 'pending' ? tr('To‘lov kutilmoqda', 'Ожидает оплаты', 'Awaiting payment') : tr('Bekor qilingan', 'Отменён', 'Cancelled');
  const back = returned ? payments.data?.find(row => row.id === returned) : undefined;
  return <section>
    <div className="overflow-hidden rounded-3xl border border-[#00B4E5]/40 bg-gradient-to-br from-[#00B4E5]/20 via-primary/10 to-card p-6">
      <span className="inline-flex items-center gap-2 rounded-full border border-[#00B4E5]/40 bg-[#00B4E5]/10 px-3 py-1 text-xs"><BadgeCheck className="h-3.5 w-3.5" />{tr('Haqiqiy to‘lov', 'Реальный платёж', 'Real payment')}</span>
      <h1 className="mt-4 text-2xl font-semibold">{tr('Click sinov xizmati', 'Тестовая услуга Click', 'Click test service')}</h1>
      <p className="mt-1 text-4xl font-bold tracking-tight">{money(CLICK_TEST_SERVICE.amount)}</p>
      <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{tr('Bu haqiqiy to‘lov: Click hisobingizdan 1 000 so‘m yechiladi. U faqat to‘lov yo‘lini tekshirish uchun — Med Coin berilmaydi, pulni «Pulni qaytarish» bo‘limi orqali qaytarib olishingiz mumkin.', 'Это реальный платёж: с вашего счёта Click спишется 1 000 сум. Он нужен только для проверки оплаты — Med Coin не начисляются, деньги можно вернуть через раздел «Возврат денег».', 'This is a real payment: 1,000 UZS leaves your Click account. It only checks the payment path — no Med Coin is granted, and you can get the money back in the “Refund” section.')}</p>
      <Button className="mt-5 h-12 w-full rounded-xl bg-[#00B4E5] text-white hover:bg-[#0098C2]" disabled={pay.isPending} onClick={() => pay.mutate()}>{pay.isPending && <Loader2 className="animate-spin" />}{tr('Click orqali to‘lash', 'Оплатить через Click', 'Pay with Click')} · {money(CLICK_TEST_SERVICE.amount)}</Button>
      {pay.isError && <p role="alert" className="mt-3 text-sm text-destructive">{pay.error.message}</p>}
      <p className="mt-3 text-xs text-muted-foreground"><Link to="/click/legal/payments" className="underline">{tr('To‘lov va pulni qaytarish tartibi', 'Порядок оплаты и возврата', 'Payment and refund terms')}</Link></p>
    </div>
    {returned && <p role="status" className="mt-4 flex items-start gap-2 rounded-2xl border border-border bg-card p-4 text-sm">
      {payments.isPending ? <><Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />{tr('To‘lov tekshirilmoqda…', 'Платёж проверяется…', 'Checking the payment…')}</>
        : back && PAID.has(back.status) ? <><CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-medical-green" />{tr('To‘lov tasdiqlandi. Rahmat!', 'Платёж подтверждён. Спасибо!', 'Payment confirmed. Thank you!')}</>
        : back?.status === 'pending' ? <><Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />{tr('Click tasdig‘i kutilmoqda. To‘lamagan bo‘lsangiz, tugmani qayta bosing.', 'Ожидается подтверждение Click. Если вы не оплатили, нажмите кнопку ещё раз.', 'Waiting for Click to confirm. If you did not pay, press the button again.')}</>
        : <><RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />{tr('To‘lov yakunlanmadi. Pul yechilgan bo‘lsa, «Pulni qaytarish» bo‘limiga murojaat qiling.', 'Платёж не завершён. Если деньги списаны, обратитесь в раздел «Возврат денег».', 'The payment was not completed. If money was charged, use the “Refund” section.')}</>}
    </p>}
    {payments.isError && <p role="alert" className="mt-4 text-sm text-destructive">{tr('To‘lovlarni o‘qib bo‘lmadi. Sahifani qayta oching.', 'Не удалось загрузить платежи. Откройте страницу заново.', 'The payments could not be loaded. Reopen the page.')}</p>}
    {!!payments.data?.length && <>
      <h2 className="mb-3 mt-7 text-sm font-semibold">{tr('Sinov xizmati to‘lovlari', 'Платежи тестовой услуги', 'Test service payments')}</h2>
      <ul className="space-y-3">{payments.data.map(row => <li key={row.id} className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold">{money(row.amount)}</span><span className="text-xs text-muted-foreground">{when(row.paid_at ?? row.created_at)}</span></div>
        <p className="mt-1 text-xs text-muted-foreground">{label(row.status)} · {row.id.slice(0, 8)}</p>
        {PAID.has(row.status) && <Button asChild variant="outline" size="sm" className="mt-3 w-full"><Link to="/click/refund"><RotateCcw />{tr('Pulni qaytarishni so‘rash', 'Запросить возврат', 'Request a refund')}</Link></Button>}
      </li>)}</ul>
    </>}
    <div className="mt-8 border-t border-border pt-6"><ClickRehearsal /></div>
  </section>;
}

/** A rehearsal of the pay → refund path: recorded on the server, no Click billing call, no money moved. */
function ClickRehearsal() {
  const { user } = useAuth();
  const { tr, locale, money } = useClickTr();
  const when = (value: string | null) => value ? new Date(value).toLocaleString(locale, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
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
      if (error) throw new Error(error.message.includes('TEST_LIMIT') ? tr('Bugungi sinovlar soni tugadi. Ertaga urinib ko‘ring.', 'Лимит тестов на сегодня исчерпан. Попробуйте завтра.', 'Today’s test limit is used up. Try again tomorrow.') : tr('Sinov to‘lovi bajarilmadi. Qayta urinib ko‘ring.', 'Тестовый платёж не выполнен. Попробуйте ещё раз.', 'The test payment failed. Try again.'));
    },
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
  const refund = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('click_test_refund', { p_id: id });
      if (error) throw new Error(tr('Sinov qaytarilmadi. Qayta urinib ko‘ring.', 'Тестовый возврат не выполнен. Попробуйте ещё раз.', 'The test refund failed. Try again.'));
    },
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
  return <section>
    <div className="overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-primary/25 via-ai-purple/15 to-card p-6">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs"><FlaskConical className="h-3.5 w-3.5" />{tr('Sinov rejimi', 'Тестовый режим', 'Test mode')}</span>
      <h2 className="mt-4 text-xl font-semibold">{tr('Pulsiz mashq', 'Тренировка без денег', 'Practice without money')}</h2>
      <p className="mt-1 text-4xl font-bold tracking-tight">{money(CLICK_TEST_SERVICE.amount)}</p>
      <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{tr('Bu sinov: Click hisobingizdan pul yechilmaydi. To‘lov va qaytarish bosqichlari serverda qayd etiladi, shunda butun yo‘lni xavfsiz tekshirish mumkin.', 'Это тест: деньги с вашего счёта Click не списываются. Этапы оплаты и возврата фиксируются на сервере, чтобы безопасно проверить весь путь.', 'This is a test: no money leaves your Click account. The payment and refund steps are recorded on the server so the whole path can be checked safely.')}</p>
      <Button className="mt-5 h-12 w-full rounded-xl" disabled={pay.isPending} onClick={() => pay.mutate()}>{pay.isPending && <Loader2 className="animate-spin" />}{tr('Pulsiz mashqni bajarish', 'Выполнить тренировку', 'Run the practice')}</Button>
      {pay.isError && <p role="alert" className="mt-3 text-sm text-destructive">{pay.error.message}</p>}
    </div>
    <h2 className="mb-3 mt-7 text-sm font-semibold">{tr('Sinovlar tarixi', 'История тестов', 'Test history')}</h2>
    {list.isPending ? <p role="status" className="text-sm text-muted-foreground">{tr('Yuklanmoqda…', 'Загрузка…', 'Loading…')}</p>
      : list.isError ? <p role="alert" className="text-sm text-destructive">{tr('Sinovlar tarixini o‘qib bo‘lmadi.', 'Не удалось загрузить историю тестов.', 'The test history could not be loaded.')}</p>
      : !list.data.length ? <p className="rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">{tr('Hali sinov o‘tkazilmagan. Yuqoridagi tugmani bosing.', 'Тестов ещё не было. Нажмите кнопку выше.', 'No tests yet. Press the button above.')}</p>
      : <ul className="space-y-3">{list.data.map(row => <li key={row.id} className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold">{money(row.amount)}</span><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${row.status === 'refunded' ? 'bg-muted text-muted-foreground' : 'bg-medical-green/15 text-medical-green'}`}>{row.status === 'refunded' ? tr('Qaytarildi (sinov)', 'Возвращено (тест)', 'Refunded (test)') : tr('To‘landi (sinov)', 'Оплачено (тест)', 'Paid (test)')}</span></div>
        <ol className="mt-3 space-y-1.5 text-xs text-muted-foreground">
          <li className="flex items-center gap-2"><CircleCheck className="h-3.5 w-3.5 text-medical-green" />{tr('Hisob-faktura yaratildi va to‘lov tasdiqlandi', 'Счёт создан и платёж подтверждён', 'Invoice created and payment confirmed')} · {when(row.paid_at)}</li>
          {row.refunded_at && <li className="flex items-center gap-2"><RotateCcw className="h-3.5 w-3.5 text-primary" />{tr('Pul qaytarildi', 'Деньги возвращены', 'Money refunded')} · {when(row.refunded_at)}</li>}
        </ol>
        <p className="mt-2 text-[11px] text-muted-foreground">{tr('Sinov raqami', 'Номер теста', 'Test number')}: {row.id.slice(0, 8)}</p>
        {row.status === 'paid' && <Button variant="outline" size="sm" className="mt-3 w-full" disabled={refund.isPending} onClick={() => refund.mutate(row.id)}><RotateCcw />{tr('Pulni qaytarishni sinash', 'Проверить возврат', 'Try the refund')}</Button>}
      </li>)}</ul>}
    {refund.isError && <p role="alert" className="mt-3 text-sm text-destructive">{refund.error.message}</p>}
  </section>;
}

/** Real Click payments of this account and refund requests for them; the refund itself is confirmed by an operator in Click. */
export function ClickRefund() {
  const { user } = useAuth();
  const { tr, locale, money } = useClickTr();
  const when = (value: string | null) => value ? new Date(value).toLocaleString(locale, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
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
      if (reason.trim().length < 5) throw new Error(tr('Sababni qisqacha yozing (kamida 5 belgi).', 'Кратко укажите причину (не менее 5 символов).', 'Write the reason briefly (at least 5 characters).'));
      await submitClickRequest(user!.id, `${REFUND_SUBJECT} · ${payment.id}`, `To‘lov: ${payment.id}\nSumma: ${Number(payment.amount).toLocaleString('ru-RU')} so‘m\nSabab: ${reason.trim()}`);
    },
    onSuccess: () => { setOpen(null); setReason(''); return client.invalidateQueries({ queryKey: ['click-refund-requests', user?.id] }); },
  });
  const requestFor = (id: string) => requests.data?.find(row => row.subject.endsWith(id));
  return <section>
    <h1 className="text-2xl font-semibold">{tr('Pulni qaytarish', 'Возврат денег', 'Refund')}</h1>
    <ol className="mt-4 space-y-2 rounded-2xl border border-border bg-card p-5 text-sm leading-relaxed text-muted-foreground">
      <li><b className="text-foreground">1.</b> {tr('To‘lovingizni tanlang va sababini yozing.', 'Выберите платёж и укажите причину.', 'Select your payment and write the reason.')}</li>
      <li><b className="text-foreground">2.</b> {tr('Operator to‘lovni Click tizimida tekshiradi.', 'Оператор проверяет платёж в системе Click.', 'An operator checks the payment in Click.')}</li>
      <li><b className="text-foreground">3.</b> {tr('Click tasdiqlagach, pul to‘lov qilingan Click hisobingizga qaytadi va holat shu yerda yangilanadi.', 'После подтверждения Click деньги возвращаются на счёт Click, с которого была оплата, а статус обновляется здесь.', 'Once Click confirms, the money returns to the Click account that paid and the status is updated here.')}</li>
    </ol>
    <p className="mt-3 text-xs text-muted-foreground"><Link to="/click/legal/payments" className="underline">{tr('To‘lov va pulni qaytarish tartibi', 'Порядок оплаты и возврата', 'Payment and refund terms')}</Link></p>
    <h2 className="mb-3 mt-7 text-sm font-semibold">{tr('Click orqali to‘lovlarim', 'Мои платежи через Click', 'My Click payments')}</h2>
    {payments.isPending || requests.isPending ? <p role="status" className="text-sm text-muted-foreground">{tr('Yuklanmoqda…', 'Загрузка…', 'Loading…')}</p>
      : payments.isError || requests.isError ? <p role="alert" className="text-sm text-destructive">{tr('To‘lovlarni o‘qib bo‘lmadi. Sahifani qayta oching.', 'Не удалось загрузить платежи. Откройте страницу заново.', 'The payments could not be loaded. Reopen the page.')}</p>
      : !payments.data.length ? <p className="rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">{tr('Click orqali to‘lov topilmadi.', 'Платежей через Click не найдено.', 'No Click payments found.')}</p>
      : <ul className="space-y-3">{payments.data.map(row => {
        const request = requestFor(row.id);
        return <li key={row.id} className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold">{money(row.amount)}</span><span className="text-xs text-muted-foreground">{when(row.paid_at ?? row.created_at)}</span></div>
          <p className="mt-1 text-xs text-muted-foreground">{row.status === 'refunded' ? tr('Qaytarilgan', 'Возвращён', 'Refunded') : PAID.has(row.status) ? tr('To‘langan', 'Оплачен', 'Paid') : row.status === 'pending' ? tr('To‘lov kutilmoqda', 'Ожидает оплаты', 'Awaiting payment') : tr('Bekor qilingan', 'Отменён', 'Cancelled')} · {row.id.slice(0, 8)}</p>
          {request ? <div className="mt-3 rounded-xl bg-muted/60 p-3 text-xs"><p className="flex items-center gap-2 font-medium"><BadgeCheck className="h-4 w-4 text-primary" />{request.status === 'resolved' ? tr('So‘rovga javob berildi', 'На запрос дан ответ', 'The request was answered') : request.status === 'in_progress' ? tr('So‘rov ko‘rib chiqilmoqda', 'Запрос рассматривается', 'The request is under review') : tr('So‘rov yuborildi', 'Запрос отправлен', 'Request sent')}</p>{request.response && <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{request.response}</p>}</div>
            : PAID.has(row.status) && (open === row.id ? <form className="mt-3 space-y-2" onSubmit={event => { event.preventDefault(); ask.mutate(row); }}>
              <Textarea value={reason} onChange={event => setReason(event.target.value)} maxLength={500} aria-label={tr('Qaytarish sababi', 'Причина возврата', 'Refund reason')} placeholder={tr('Masalan: pul yechildi, lekin Med Coin tushmadi', 'Например: деньги списаны, но Med Coin не пришли', 'For example: money was charged but Med Coin did not arrive')} />
              {ask.isError && <p role="alert" className="text-xs text-destructive">{ask.error.message}</p>}
              <div className="flex gap-2"><Button type="submit" size="sm" disabled={ask.isPending}>{tr('So‘rovni yuborish', 'Отправить запрос', 'Send request')}</Button><Button type="button" variant="ghost" size="sm" onClick={() => setOpen(null)}>{tr('Bekor qilish', 'Отмена', 'Cancel')}</Button></div>
            </form> : <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => { setOpen(row.id); setReason(''); ask.reset(); }}><RotateCcw />{tr('Qaytarishni so‘rash', 'Запросить возврат', 'Request a refund')}</Button>)}
        </li>;
      })}</ul>}
  </section>;
}

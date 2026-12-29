import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { CalendarClock, CircleCheck, Coins, Loader2, RotateCcw, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useCredits } from '@/hooks/useCredits';
import { usePaymentLegalGate } from '@/hooks/usePaymentLegalGate';
import { openCheckout } from '@/lib/nativeApp';
import { useClickTr } from '@/lib/clickI18n';

const gold = 'linear-gradient(135deg,#f5b301,#f97316)';
const COSTS: { cost: number; text: [string, string, string] }[] = [
  { cost: 1, text: ['AI Shifokor chati, Dietolog, Farmatsevt, Fitnes, Bola parvarishi, Salomatlik assistenti', 'Чат с AI-врачом, Диетолог, Фармацевт, Фитнес, Уход за ребёнком, Ассистент здоровья', 'AI doctor chat, Dietitian, Pharmacist, Fitness, Baby care, Health assistant'] },
  { cost: 5, text: ['Simptom tekshirgich, Salomatlik xavfi, Homiladorlik, Psixolog, Qandli diabet', 'Проверка симптомов, Риск для здоровья, Беременность, Психолог, Сахарный диабет', 'Symptom checker, Health risk, Pregnancy, Psychologist, Diabetes'] },
  { cost: 25, text: ['Laboratoriya tahlili, Radiologiya, Kosmetologiya, Vital AI, Onkologiya', 'Анализ лабораторных результатов, Радиология, Косметология, Vital AI, Онкология', 'Lab analysis, Radiology, Cosmetology, Vital AI, Oncology'] },
];
const PAID = new Set(['completed', 'paid']);

/** Title-bar balance; opens the Med Coin screen. */
export function ClickCoinChip() {
  const { balance, loading } = useCredits();
  const { tr } = useClickTr();
  return <Link to="/click/coins" aria-label={`${tr('Med Coin balansi', 'Баланс Med Coin', 'Med Coin balance')}: ${balance}`} className="flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 text-xs font-semibold tabular-nums"><Coins className="h-4 w-4 text-amber-500" />{loading ? '…' : balance}</Link>;
}

/** Med Coin inside Click: balance, what a request costs, and packages paid only through Click. */
export default function ClickCoins() {
  const { balance, expiresAt, loading, refetch } = useCredits();
  const { tr, index, locale, money } = useClickTr();
  const [params] = useSearchParams();
  const paymentId = params.get('payment_id');
  const [selected, setSelected] = useState('');
  const { requestLegal, legalModal } = usePaymentLegalGate('click_miniapp_medcoin');
  const packages = useQuery({
    queryKey: ['click-coin-packages'],
    queryFn: async () => {
      const { data, error } = await supabase.from('payment_packages').select('code,price,coin_amount,bonus_coins,duration_days').eq('is_active', true).eq('kind', 'med_coin_click').order('sort_order');
      if (error) throw error;
      return data;
    },
  });
  // After returning from Click: the server callback confirms the payment, so poll its status briefly.
  const payment = useQuery({
    queryKey: ['click-coin-payment', paymentId], enabled: !!paymentId,
    queryFn: async () => {
      const { data, error } = await supabase.from('platform_payments').select('status,amount').eq('id', paymentId!).maybeSingle();
      if (error) throw error;
      return data;
    },
    refetchInterval: query => (query.state.data?.status === 'pending' && query.state.dataUpdateCount < 20 ? 3000 : false),
  });
  const paid = !!payment.data && PAID.has(payment.data.status);
  useEffect(() => { if (paid) refetch(); }, [paid, refetch]);
  const pkg = packages.data?.find(item => item.code === selected);
  const failed = tr('To‘lovni boshlab bo‘lmadi. Qayta urinib ko‘ring.', 'Не удалось начать оплату. Попробуйте ещё раз.', 'The payment could not be started. Try again.');
  const buy = useMutation({
    mutationFn: async () => {
      if (!pkg || !(await requestLegal())) return;
      const { data, error } = await supabase.functions.invoke('click-create-invoice', {
        body: { amount: pkg.price, purpose: `med_coin:${pkg.code}`, package_code: pkg.code, channel: 'miniapp', return_url: 'https://med1.uz/click/coins' },
      });
      if (error) {
        const status = 'context' in error ? (error.context as Response | undefined)?.status : undefined;
        throw new Error(status === 503 ? tr('Click to‘lovi hali ulanmagan. Ulanguncha «Sinov to‘lovi» orqali tekshirish mumkin.', 'Оплата через Click ещё не подключена. Пока можно проверить через «Тестовый платёж».', 'Click payment is not connected yet. Until then you can try the “Test payment”.') : failed);
      }
      if (!data?.checkout_url) throw new Error(failed);
      await openCheckout(data.checkout_url, undefined, { serviceId: data.miniapp?.service_id, miniAppId: data.miniapp?.mid ?? undefined });
    },
  });

  return <section>
    {legalModal}
    <div className="overflow-hidden rounded-3xl p-6 text-white shadow-lg" style={{ background: gold }}>
      <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-white/85"><Coins className="h-4 w-4" />{tr('Med Coin balansi', 'Баланс Med Coin', 'Med Coin balance')}</p>
      <p className="mt-3 text-5xl font-bold tabular-nums">{loading ? '…' : balance}</p>
      <p className="mt-3 flex items-center gap-2 text-sm text-white/90"><CalendarClock className="h-4 w-4" />{expiresAt ? `${tr('Amal qilish muddati', 'Действует до', 'Valid until')}: ${new Date(expiresAt).toLocaleDateString(locale)}` : tr('AI xizmatlari har so‘rov uchun Med Coin sarflaydi.', 'AI-сервисы расходуют Med Coin за каждый запрос.', 'AI services spend Med Coin on every request.')}</p>
    </div>

    {paymentId && <p role="status" className="mt-4 flex items-start gap-2 rounded-2xl border border-border bg-card p-4 text-sm">
      {payment.isPending ? <><Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />{tr('To‘lov tekshirilmoqda…', 'Платёж проверяется…', 'Checking the payment…')}</>
        : paid ? <><CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-medical-green" />{tr('To‘lov tasdiqlandi — Med Coin hisobingizga tushdi.', 'Платёж подтверждён — Med Coin зачислены.', 'Payment confirmed — Med Coin has been credited.')}</>
        : payment.data?.status === 'pending' ? <><Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />{tr('Click tasdig‘i kutilmoqda. Pul yechilgan bo‘lsa, Med Coin tasdiqdan keyin tushadi.', 'Ожидается подтверждение Click. Если деньги списаны, Med Coin придут после подтверждения.', 'Waiting for Click to confirm. If money was charged, Med Coin arrives after confirmation.')}</>
        : <><RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />{tr('To‘lov yakunlanmadi. Pul yechilgan bo‘lsa, «Pulni qaytarish» bo‘limiga murojaat qiling.', 'Платёж не завершён. Если деньги списаны, обратитесь в раздел «Возврат денег».', 'The payment was not completed. If money was charged, use the “Refund” section.')}</>}
    </p>}

    <h2 className="mb-3 mt-7 text-sm font-semibold">{tr('Med Coin paketlari', 'Пакеты Med Coin', 'Med Coin packages')}</h2>
    {packages.isPending ? <p role="status" className="text-sm text-muted-foreground">{tr('Yuklanmoqda…', 'Загрузка…', 'Loading…')}</p>
      : packages.isError ? <p role="alert" className="text-sm text-destructive">{tr('Paketlarni o‘qib bo‘lmadi. Sahifani qayta oching.', 'Не удалось загрузить пакеты. Откройте страницу заново.', 'The packages could not be loaded. Reopen the page.')}</p>
      : <div className="grid gap-3 sm:grid-cols-3">{packages.data.map(item => <button key={item.code} type="button" aria-pressed={selected === item.code} onClick={() => { setSelected(item.code); buy.reset(); }} className={`rounded-2xl border bg-card p-4 text-left transition ${selected === item.code ? 'border-amber-400 ring-2 ring-amber-400/40' : 'border-border'}`}>
        <span className="flex items-center gap-2 text-lg font-bold"><Coins className="h-5 w-5 text-amber-500" />{item.coin_amount + item.bonus_coins}</span>
        {item.bonus_coins > 0 && <span className="mt-1 block text-xs font-medium text-medical-green">+{item.bonus_coins} {tr('bonus kiritilgan', 'бонус включён', 'bonus included')}</span>}
        <span className="mt-2 block text-sm font-semibold">{money(item.price)}</span>
        <span className="mt-1 block text-xs text-muted-foreground">{tr(`${item.duration_days} kun amal qiladi`, `Действует ${item.duration_days} дней`, `Valid for ${item.duration_days} days`)}</span>
      </button>)}</div>}
    {pkg && <Button className="mt-4 h-12 w-full rounded-xl bg-[#00B4E5] text-white hover:bg-[#0098C2]" disabled={buy.isPending} onClick={() => buy.mutate()}>{buy.isPending && <Loader2 className="animate-spin" />}{tr('Click orqali to‘lash', 'Оплатить через Click', 'Pay with Click')} · {money(pkg.price)}</Button>}
    {buy.isError && <p role="alert" className="mt-3 text-sm text-destructive">{buy.error.message}</p>}
    <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span>{tr('To‘lov faqat Click orqali. Narx serverda paket bo‘yicha belgilanadi va Med Coin Click to‘lovni tasdiqlagandan keyin tushadi.', 'Оплата только через Click. Цена задаётся на сервере по пакету, Med Coin зачисляются после подтверждения Click.', 'Payment is through Click only. The price is set on the server from the package, and Med Coin is credited after Click confirms.')} <Link to="/click/legal/coins" className="underline">{tr('Med Coin qoidalari', 'Правила Med Coin', 'Med Coin rules')}</Link></span></p>

    <h2 className="mb-3 mt-7 text-sm font-semibold">{tr('Bir so‘rov narxi', 'Стоимость одного запроса', 'Cost of one request')}</h2>
    <ul className="space-y-2">{COSTS.map(row => <li key={row.cost} className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4"><span className="flex shrink-0 items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-1 text-xs font-bold"><Coins className="h-3.5 w-3.5 text-amber-500" />{row.cost}</span><span className="text-xs leading-relaxed text-muted-foreground">{row.text[index]}</span></li>)}</ul>

    <div className="mt-6 grid gap-2 sm:grid-cols-3">
      <Button asChild variant="outline"><Link to="/click/profile?section=coins">{tr('Sarflar tarixi', 'История расходов', 'Spending history')}</Link></Button>
      <Button asChild variant="outline"><Link to="/click/test">{tr('Sinov to‘lovi', 'Тестовый платёж', 'Test payment')}</Link></Button>
      <Button asChild variant="outline"><Link to="/click/refund">{tr('Pulni qaytarish', 'Возврат денег', 'Refund')}</Link></Button>
    </div>
  </section>;
}

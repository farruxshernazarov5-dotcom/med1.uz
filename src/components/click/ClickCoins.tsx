import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { CalendarClock, CircleCheck, Coins, Loader2, RotateCcw, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useCredits } from '@/hooks/useCredits';
import { usePaymentLegalGate } from '@/hooks/usePaymentLegalGate';
import { openCheckout } from '@/lib/nativeApp';

const money = (value: number) => `${Number(value).toLocaleString('ru-RU')} so‘m`;
const gold = 'linear-gradient(135deg,#f5b301,#f97316)';
/** The purpose names the website checkout already uses for these packages. */
const PURPOSE: Record<string, string> = { coin_40: 'med_coin:lite', coin_150: 'med_coin:standard', coin_350: 'med_coin:premium' };
const COSTS = [
  { cost: 1, text: 'AI Shifokor chati, Dietolog, Farmatsevt, Fitness, Bola parvarishi, Salomatlik assistenti' },
  { cost: 5, text: 'Simptom tekshirgich, Salomatlik xavfi, Homiladorlik, Psixolog, Qandli diabet' },
  { cost: 25, text: 'Laboratoriya tahlili, Radiologiya, Kosmetologiya, Vital AI, Onkologiya' },
];
const PAID = new Set(['completed', 'paid']);

/** Title-bar balance; opens the Med Coin screen. */
export function ClickCoinChip() {
  const { balance, loading } = useCredits();
  return <Link to="/click/coins" aria-label={`Med Coin balansi: ${balance}`} className="flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 text-xs font-semibold tabular-nums"><Coins className="h-4 w-4 text-amber-500" />{loading ? '…' : balance}</Link>;
}

/** Med Coin inside Click: balance, what a request costs, and packages paid only through Click. */
export default function ClickCoins() {
  const { balance, expiresAt, loading, refetch } = useCredits();
  const [params] = useSearchParams();
  const paymentId = params.get('payment_id');
  const [selected, setSelected] = useState('');
  const { requestLegal, legalModal } = usePaymentLegalGate('click_miniapp_medcoin');
  const packages = useQuery({
    queryKey: ['click-coin-packages'],
    queryFn: async () => {
      const { data, error } = await supabase.from('payment_packages').select('code,price,coin_amount,bonus_coins,duration_days').eq('is_active', true).eq('kind', 'med_coin').order('sort_order');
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
  const buy = useMutation({
    mutationFn: async () => {
      if (!pkg || !(await requestLegal())) return;
      const { data, error } = await supabase.functions.invoke('click-create-invoice', {
        body: { amount: pkg.price, purpose: PURPOSE[pkg.code] ?? `med_coin:${pkg.code}`, package_code: pkg.code, channel: 'miniapp', return_url: 'https://med1.uz/click/coins' },
      });
      if (error) {
        const status = 'context' in error ? (error.context as Response | undefined)?.status : undefined;
        throw new Error(status === 503 ? 'Click to‘lovi hali ulanmagan. Ulanguncha «Sinov to‘lovi» orqali tekshirish mumkin.' : 'To‘lovni boshlab bo‘lmadi. Qayta urinib ko‘ring.');
      }
      if (!data?.checkout_url) throw new Error('To‘lovni boshlab bo‘lmadi. Qayta urinib ko‘ring.');
      await openCheckout(data.checkout_url);
    },
  });

  return <section>
    {legalModal}
    <div className="overflow-hidden rounded-3xl p-6 text-white shadow-lg" style={{ background: gold }}>
      <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-white/85"><Coins className="h-4 w-4" />Med Coin balansi</p>
      <p className="mt-3 text-5xl font-bold tabular-nums">{loading ? '…' : balance}</p>
      <p className="mt-3 flex items-center gap-2 text-sm text-white/90"><CalendarClock className="h-4 w-4" />{expiresAt ? `Amal qilish muddati: ${new Date(expiresAt).toLocaleDateString('uz-UZ')}` : 'AI xizmatlari har so‘rov uchun Med Coin sarflaydi.'}</p>
    </div>

    {paymentId && <p role="status" className="mt-4 flex items-start gap-2 rounded-2xl border border-border bg-card p-4 text-sm">
      {payment.isPending ? <><Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />To‘lov tekshirilmoqda…</>
        : paid ? <><CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-medical-green" />To‘lov tasdiqlandi — Med Coin hisobingizga tushdi.</>
        : payment.data?.status === 'pending' ? <><Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />Click tasdig‘i kutilmoqda. Pul yechilgan bo‘lsa, Med Coin bir necha daqiqada tushadi.</>
        : <><RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />To‘lov yakunlanmadi. Pul yechilgan bo‘lsa, «Pulni qaytarish» bo‘limiga murojaat qiling.</>}
    </p>}

    <h2 className="mb-3 mt-7 text-sm font-semibold">Med Coin paketlari</h2>
    {packages.isPending ? <p role="status" className="text-sm text-muted-foreground">Yuklanmoqda…</p>
      : packages.isError ? <p role="alert" className="text-sm text-destructive">Paketlarni o‘qib bo‘lmadi. Sahifani qayta oching.</p>
      : <div className="grid gap-3 sm:grid-cols-3">{packages.data.map(item => <button key={item.code} type="button" aria-pressed={selected === item.code} onClick={() => { setSelected(item.code); buy.reset(); }} className={`rounded-2xl border bg-card p-4 text-left transition ${selected === item.code ? 'border-amber-400 ring-2 ring-amber-400/40' : 'border-border'}`}>
        <span className="flex items-center gap-2 text-lg font-bold"><Coins className="h-5 w-5 text-amber-500" />{item.coin_amount + item.bonus_coins}</span>
        {item.bonus_coins > 0 && <span className="mt-1 block text-xs font-medium text-medical-green">+{item.bonus_coins} bonus kiritilgan</span>}
        <span className="mt-2 block text-sm font-semibold">{money(item.price)}</span>
        <span className="mt-1 block text-xs text-muted-foreground">{item.duration_days} kun amal qiladi</span>
      </button>)}</div>}
    {pkg && <Button className="mt-4 h-12 w-full rounded-xl bg-[#00B4E5] text-white hover:bg-[#0098C2]" disabled={buy.isPending} onClick={() => buy.mutate()}>{buy.isPending && <Loader2 className="animate-spin" />}Click orqali to‘lash · {money(pkg.price)}</Button>}
    {buy.isError && <p role="alert" className="mt-3 text-sm text-destructive">{buy.error.message}</p>}
    <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />To‘lov faqat Click orqali. Narx serverda paket bo‘yicha belgilanadi va Med Coin Click to‘lovni tasdiqlagandan keyin tushadi.</p>

    <h2 className="mb-3 mt-7 text-sm font-semibold">Bir so‘rov narxi</h2>
    <ul className="space-y-2">{COSTS.map(row => <li key={row.cost} className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4"><span className="flex shrink-0 items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-1 text-xs font-bold"><Coins className="h-3.5 w-3.5 text-amber-500" />{row.cost}</span><span className="text-xs leading-relaxed text-muted-foreground">{row.text}</span></li>)}</ul>

    <div className="mt-6 grid gap-2 sm:grid-cols-3">
      <Button asChild variant="outline"><Link to="/click/profile?section=coins">Sarflar tarixi</Link></Button>
      <Button asChild variant="outline"><Link to="/click/test">Sinov to‘lovi</Link></Button>
      <Button asChild variant="outline"><Link to="/click/refund">Pulni qaytarish</Link></Button>
    </div>
  </section>;
}

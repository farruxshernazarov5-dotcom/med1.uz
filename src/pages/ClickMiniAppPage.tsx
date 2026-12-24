import { useSyncExternalStore, type CSSProperties } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, CircleHelp, LockKeyhole, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getClickMiniAppState, getClickWebSession, subscribeClickMiniApp } from '@/lib/clickMiniApp';
import { CLICK_TEST_SERVICE, clickShellScreen } from '@/lib/clickShell';
import { MOBILE_AI_SERVICES } from '@/data/mobileAiCatalog';
import { AI_SERVICE_COVERS } from '@/data/aiServiceCovers';
import { supabase } from '@/integrations/supabase/client';
import partnershipLogo from '@/assets/click_med_all_logo_header.webp';

const groups = [
  { id: 'all', title: 'Barchasi' }, { id: 'main', title: 'Med AI' },
  { id: 'special', title: 'Ixtisoslashgan' }, { id: 'radiology', title: 'Radiologiya' },
] as const;
const palette = ['linear-gradient(135deg,#3465ed,#6245d9)', 'linear-gradient(135deg,#0e8b9c,#145f86)', 'linear-gradient(135deg,#9b51b9,#5942bb)'];

export default function ClickMiniAppPage() {
  const { '*': path = '' } = useParams();
  const screen = clickShellScreen(path);
  const [params, setParams] = useSearchParams();
  const host = useSyncExternalStore(subscribeClickMiniApp, getClickMiniAppState, getClickMiniAppState);
  // Never reuse the website's signed-in user as a Click identity.
  const session = host.active ? getClickWebSession() : null;
  const identity = useQuery({
    queryKey: ['click-shell-identity'], enabled: !!session,
    retry: false, staleTime: 0, gcTime: 0,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('click-miniapp-identity', {
        method: 'GET', headers: { 'X-Click-Web-Session': session! },
      });
      if (error) throw new Error('Click sessiyasini hozir tekshirib bo‘lmadi. MiniAppni Click ichida qayta oching.');
      return data as { verified: boolean };
    },
  });
  const query = params.get('q') ?? '';
  const group = groups.some(item => item.id === params.get('group')) ? params.get('group') : 'all';
  const services = MOBILE_AI_SERVICES.filter(item => (group === 'all' || item.aiGroup === group)
    && `${item.title} ${item.description}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const status = !host.active ? 'Click ichida oching' : !session ? 'Click sessiyasi yetib kelmadi'
    : identity.isPending ? 'Click sessiyasi tekshirilmoqda…' : identity.data?.verified ? 'Click shaxsi tasdiqlandi' : 'Click sessiyasini qayta oching';
  const theme = host.theme === 'light' ? {
    '--background': '220 35% 97%', '--foreground': '222 47% 14%', '--card': '0 0% 100%', '--card-foreground': '222 47% 14%',
    '--muted': '220 25% 93%', '--muted-foreground': '220 15% 43%', '--border': '220 24% 88%',
  } : {
    '--background': '224 40% 8%', '--foreground': '220 30% 96%', '--card': '224 30% 13%', '--card-foreground': '220 30% 96%',
    '--muted': '224 24% 18%', '--muted-foreground': '220 16% 69%', '--border': '224 24% 23%',
  };
  if (screen.kind === 'unknown') return <Navigate to="/click" replace />;
  return <main style={theme as CSSProperties} className="min-h-screen bg-background text-foreground pb-[max(2rem,env(safe-area-inset-bottom))]">
    <Helmet><title>Click × MED ALL — Med AI</title><meta name="robots" content="noindex,nofollow" /><link rel="icon" type="image/png" href="/click-partnership-favicon.png" /></Helmet>
    <div className="mx-auto max-w-3xl px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
      <header className="flex items-center justify-between gap-3 border-b border-border pb-4">
        <Link to="/click" aria-label="Click AI katalogi"><img src={partnershipLogo} alt="Click × MED ALL" width={700} height={90} className="w-52 max-w-full rounded-lg bg-white p-2 sm:w-64" fetchPriority="high" /></Link>
        <Button asChild variant="ghost" size="icon"><Link to="/click/help" aria-label="MiniApp yordami"><CircleHelp className="h-5 w-5" /></Link></Button>
      </header>
      <div role="status" className="my-4 flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4" />{status}</div>
      {screen.kind !== 'catalog' && <Button asChild variant="ghost" className="mb-5 -ml-3"><Link to="/click"><ArrowLeft className="mr-2 h-4 w-4" />Katalogga qaytish</Link></Button>}
      {screen.kind === 'catalog' ? <>
        <section className="relative overflow-hidden rounded-3xl border border-primary/25 bg-gradient-to-br from-primary/20 via-ai-purple/15 to-card p-6 sm:p-8">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs"><Sparkles className="h-3.5 w-3.5" />Click uchun Med AI</div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Salomatlik uchun<br />aqlli yordam.</h1>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">Kerakli AI xizmatini tanlang. Barcha menyular shu MiniApp ichida ochiladi.</p>
        </section>
        <div className="relative my-5"><Search className="absolute left-4 top-4 h-4 w-4 text-muted-foreground" /><Input value={query} onChange={e => setParams(prev => { prev.set('q', e.target.value); return prev; }, { replace: true })} aria-label="AI xizmatini qidirish" placeholder="AI xizmatini qidirish" className="h-12 rounded-2xl border-border bg-card pl-11" /></div>
        <nav aria-label="AI xizmat toifalari" className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">{groups.map((item, index) => <Button key={item.id} variant="ghost" aria-pressed={group === item.id} onClick={() => setParams(prev => { prev.set('group', item.id); return prev; }, { replace: true })} style={group === item.id ? { background: palette[index % palette.length], color: 'white' } : {}} className="h-11 rounded-xl border border-border bg-card text-xs">{item.title}</Button>)}</nav>
        <section aria-label="AI xizmatlari" className="grid grid-cols-2 gap-3 sm:grid-cols-3">{services.map(({ id, title, description, icon: Icon }, index) => <Link key={id} to={`/click/ai/${id}`} className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-transform motion-safe:hover:-translate-y-1">
          <div className="relative aspect-[3/2] overflow-hidden"><img src={AI_SERVICE_COVERS[id]} alt="" width={768} height={512} loading="lazy" decoding="async" className="h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" /><span style={{ background: palette[index % palette.length] }} className="absolute bottom-3 left-3 flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-lg"><Icon className="h-5 w-5" /></span></div>
          <div className="p-3 sm:p-4"><h2 className="text-sm font-semibold leading-snug">{title}</h2><p className="mt-2 text-xs leading-relaxed text-muted-foreground">{description}</p><span className="mt-3 flex items-center gap-1 text-xs font-medium text-primary">Batafsil<ArrowUpRight className="h-3 w-3" /></span></div>
        </Link>)}</section>
        {!services.length && <p role="status" className="py-8 text-center text-muted-foreground">AI xizmati topilmadi. Boshqa so‘z yozing.</p>}
        <Link to="/click/test" className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/15 to-ai-purple/15 p-5"><span><span className="block text-sm font-semibold">{CLICK_TEST_SERVICE.title}</span><span className="mt-1 block text-xs text-muted-foreground">To‘lov yo‘lini tekshirish uchun · hali faollashmagan</span></span><span className="shrink-0 text-sm font-semibold">1 000 so‘m</span></Link>
        <p className="mt-6 text-xs leading-relaxed text-muted-foreground">AI tavsiyalari shifokor tashxisi o‘rnini bosmaydi. Shoshilinch holatda 103 ga qo‘ng‘iroq qiling.</p>
      </> : screen.kind === 'help' ? <section className="rounded-3xl border border-border bg-card p-6">
        <h1 className="text-2xl font-semibold">MiniApp yordami</h1>
        <h2 className="mt-6 font-semibold">Click orqali kirish</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">MiniAppni Click SuperApp ichida oching. Alohida email yoki telefon bilan kirish talab qilinmaydi. Sessiya eskirganda MiniAppni yopib, Click ichida qayta oching.</p>
        <h2 className="mt-6 font-semibold">To‘lov va texnik xato</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Bu MiniAppda faqat Click to‘lovi qo‘llanadi. To‘lovdan qaytishning o‘zi muvaffaqiyatni bildirmaydi: holat serverdagi tasdiq bilan tekshiriladi.</p><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Pul yechilib, xizmat bajarilmasa, to‘lov raqamini saqlang va Clickdagi to‘lov bo‘yicha murojaat yuboring. Operator tranzaksiyani tekshiradi; qaytarish Click tasdig‘idan keyin bajariladi. Bir xil to‘lovni qayta yubormang.</p>
      </section> : <section className="overflow-hidden rounded-3xl border border-border bg-card">
        {screen.kind === 'service' && <img src={AI_SERVICE_COVERS[screen.service.id]} alt="" width={768} height={512} className="aspect-[16/9] w-full object-cover" />}
        <div className="p-6"><h1 className="text-2xl font-semibold">{screen.kind === 'service' ? screen.service.title : CLICK_TEST_SERVICE.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{screen.kind === 'service' ? screen.service.description : 'Click integratsiyasini tekshirish uchun 1 000 so‘mlik sinov xizmati. Bu haqiqiy to‘lov bo‘ladi; hozir to‘lov yoqilmagan.'}</p>
        <div className="my-6 rounded-2xl border border-border bg-muted/50 p-4"><LockKeyhole className="mb-3 h-5 w-5 text-primary" /><h2 className="text-sm font-semibold">Click ulanishi tayyorlanmoqda</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Birinchi bosqichda xizmat katalogi ochiq. AI xizmatini boshlash va to‘lov uchun Click shaxsini hisobga xavfsiz bog‘lash yakunlanishi kerak. Saytdagi boshqa hisob bu yerda ishlatilmaydi.</p>{identity.isError && <p role="alert" className="mt-3 text-sm">{identity.error.message}</p>}</div>
        <Button disabled className="h-12 w-full rounded-xl">{screen.kind === 'test' ? 'Click orqali to‘lash · 1 000 so‘m' : 'AI xizmatini boshlash'}</Button>
        <Button asChild variant="ghost" className="mt-3 w-full"><Link to="/click/help">To‘lov va yordam</Link></Button></div>
      </section>}
    </div>
  </main>;
}

import { lazy, Suspense, useEffect, useLayoutEffect, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Brain, Coins, CalendarCheck, CircleHelp, FlaskConical, LayoutGrid, Moon, Search, ShieldCheck, Sparkles, Sun, UserRound } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { consumeClickEntry, getClickMiniAppState, returnToClick, subscribeClickMiniApp } from '@/lib/clickMiniApp';
import { AI_SERVICE_TARIFFS } from '@/data/aiTariffs';
import { CLICK_TEST_SERVICE, clickShellScreen } from '@/lib/clickShell';
import { ClickContainment, setClickShellMounted } from '@/lib/clickShellContext';
import { MOBILE_AI_SERVICES } from '@/data/mobileAiCatalog';
import { AI_SERVICE_COVERS } from '@/data/aiServiceCovers';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import ClickOnboarding, { clickTermsAccepted } from '@/components/partner/ClickOnboarding';
import { ShellLoader } from '@/components/click/ClickAiHost';
import partnershipLogo from '@/assets/click_med_all_logo_header.webp';

const ClickAiHost = lazy(() => import('@/components/click/ClickAiHost'));
const ClickTestPayment = lazy(() => import('@/components/click/ClickPayments').then(m => ({ default: m.ClickTestPayment })));
const ClickRefund = lazy(() => import('@/components/click/ClickPayments').then(m => ({ default: m.ClickRefund })));
const ClickHelp = lazy(() => import('@/components/click/ClickInfoScreens').then(m => ({ default: m.ClickHelp })));
const ClickLegal = lazy(() => import('@/components/click/ClickInfoScreens').then(m => ({ default: m.ClickLegal })));
const ClickCoins = lazy(() => import('@/components/click/ClickCoins'));
const ClickCoinChip = lazy(() => import('@/components/click/ClickCoins').then(m => ({ default: m.ClickCoinChip })));
const AIServiceHelpButton = lazy(() => import('@/components/AIServiceHelpButton'));
const MobileProfilePage = lazy(() => import('@/pages/MobileProfilePage'));
const MobileAppointmentsPage = lazy(() => import('@/pages/MobileAppointmentsPage'));

const groups = [
  { id: 'all', title: 'Barchasi' }, { id: 'main', title: 'Med AI' },
  { id: 'special', title: 'Ixtisoslashgan' }, { id: 'radiology', title: 'Radiologiya' },
] as const;
const palette = ['linear-gradient(135deg,#3465ed,#6245d9)', 'linear-gradient(135deg,#0e8b9c,#145f86)', 'linear-gradient(135deg,#9b51b9,#5942bb)'];
const tariffCost = Object.fromEntries(AI_SERVICE_TARIFFS.map(item => [item.id, item.creditCost])) as Record<string, number | undefined>;
/** Radiology modules are priced under an `ai-` prefixed tariff ID. */
const coinCost = Object.fromEntries(MOBILE_AI_SERVICES.map(item => [item.id, tariffCost[item.id] ?? tariffCost[`ai-${item.id}`]])) as Record<string, number | undefined>;
const tabs = [
  { to: '/click', label: 'Xizmatlar', icon: LayoutGrid, kind: 'catalog' },
  { to: '/click/appointments', label: 'Qabullar', icon: CalendarCheck, kind: 'appointments' },
  { to: '/click/ai/ai-doctor-chat', label: 'Med AI', icon: Brain, kind: 'center' },
  { to: '/click/profile', label: 'Profil', icon: UserRound, kind: 'profile' },
  { to: '/click/help', label: 'Yordam', icon: CircleHelp, kind: 'help' },
] as const;

// The entry token is single-use: sign in once even when React mounts the page twice.
let entryLogin: Promise<boolean> | undefined;
const signInFromEntry = (token: string) => entryLogin ??= supabase.auth.verifyOtp({ token_hash: token, type: 'magiclink' }).then(({ error }) => !error);

export default function ClickMiniAppPage() {
  const { '*': path = '' } = useParams();
  const screen = clickShellScreen(path);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const host = useSyncExternalStore(subscribeClickMiniApp, getClickMiniAppState, getClickMiniAppState);
  const { user, loading } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const [entry] = useState(consumeClickEntry);
  const [signingIn, setSigningIn] = useState(!!entry.token);
  const [signInFailed, setSignInFailed] = useState(false);
  const [mustAccept, setMustAccept] = useState(() => !clickTermsAccepted());
  const [replay, setReplay] = useState(false);

  useLayoutEffect(() => { setClickShellMounted(true); return () => setClickShellMounted(false); }, []);
  useEffect(() => {
    if (!entry.token) return;
    let active = true;
    void signInFromEntry(entry.token).then(ok => { if (active) { setSigningIn(false); setSignInFailed(!ok); } });
    return () => { active = false; };
  }, [entry.token]);
  const hostTheme = host.theme ?? entry.theme;
  useEffect(() => { if (hostTheme) setTheme(hostTheme); }, [hostTheme, setTheme]);

  const dark = resolvedTheme !== 'light';
  const theme = dark ? {
    '--background': '224 40% 8%', '--foreground': '220 30% 96%', '--card': '224 30% 13%', '--card-foreground': '220 30% 96%',
    '--muted': '224 24% 18%', '--muted-foreground': '220 16% 69%', '--border': '224 24% 23%',
  } : {
    '--background': '220 35% 97%', '--foreground': '222 47% 14%', '--card': '0 0% 100%', '--card-foreground': '222 47% 14%',
    '--muted': '220 25% 93%', '--muted-foreground': '220 15% 43%', '--border': '220 24% 88%',
  };
  const status = user ? 'Hisobingiz ulangan' : signingIn || loading ? 'Click orqali kirilmoqda…'
    : entry.problem === 'expired' || signInFailed ? 'Click sessiyasi eskirgan — MiniAppni qayta oching'
    : 'Click orqali kirish kutilmoqda';
  // No login form here: the account comes only from the Click session (or one already open on this device).
  const gate = <section className="mx-auto max-w-md rounded-3xl border border-border bg-card p-7 text-center">
    <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl text-white" style={{ background: palette[0] }}><ShieldCheck className="h-6 w-6" /></span>
    <h1 className="mt-4 text-xl font-semibold">Click hisobingiz orqali kiriladi</h1>
    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{signingIn || loading ? 'Click hisobingiz tekshirilmoqda…'
      : entry.problem === 'expired' || signInFailed ? 'Click sessiyasi eskirgan. MiniAppni yopib, Click ilovasida qayta oching.'
      : host.active ? 'Click hisobingiz hali yetib kelmadi. MiniAppni yopib, Click ilovasida qayta oching.'
      : 'Bu bo‘lim Click ilovasi ichida, Click hisobingiz bilan ochiladi. Email, parol yoki SMS kod so‘ralmaydi.'}</p>
    <Button asChild variant="outline" className="mt-5 w-full"><Link to="/click">AI xizmatlari katalogi</Link></Button>
  </section>;
  const account = (content: JSX.Element) => user ? content : loading || signingIn ? <ShellLoader /> : gate;

  if (screen.kind === 'unknown') return <Navigate to="/click" replace />;
  const query = params.get('q') ?? '';
  const group = groups.some(item => item.id === params.get('group')) ? params.get('group') : 'all';
  const services = MOBILE_AI_SERVICES.filter(item => (group === 'all' || item.aiGroup === group)
    && `${item.title} ${item.description}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  // Embedded pages bring their own width and header row; shell screens use the narrow column.
  const embedded = screen.kind === 'service' || screen.kind === 'profile' || screen.kind === 'appointments' || (screen.kind === 'legal' && !!screen.doc);
  const title = screen.kind === 'service' ? screen.service.title : screen.kind === 'legal' ? 'Hujjatlar' : screen.kind === 'test' ? 'Sinov to‘lovi' : screen.kind === 'refund' ? 'Pulni qaytarish' : screen.kind === 'coins' ? 'Med Coin' : '';

  return <ClickContainment>
    <main style={theme as CSSProperties} className={`min-h-screen bg-background text-foreground ${screen.kind === 'service' ? 'pb-6' : 'pb-28'}`}>
      <Helmet><title>Click × MED ALL — Med AI</title><meta name="robots" content="noindex,nofollow" /><link rel="icon" type="image/png" href="/click-partnership-favicon.png" /></Helmet>
      {(mustAccept || replay) && <ClickOnboarding mustAccept={mustAccept} hidden={screen.kind === 'legal'} onDone={() => { setMustAccept(false); setReplay(false); }} />}
      {/* Profile and appointments bring their own title bar with a back button. */}
      {screen.kind !== 'profile' && screen.kind !== 'appointments' && <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6">
          {screen.kind === 'catalog' ? <><Button variant="outline" size="sm" className="shrink-0 rounded-full" aria-label="Click ilovasiga qaytish" onClick={returnToClick}><ArrowLeft className="h-4 w-4" />Click</Button><Link to="/click" aria-label="Click AI katalogi" className="mr-auto min-w-0"><img src={partnershipLogo} alt="Click × MED ALL" width={700} height={90} className="w-36 max-w-full rounded-lg bg-white p-1.5 sm:w-56" fetchPriority="high" /></Link></>
            : <><Button variant="outline" size="sm" className="shrink-0 rounded-full" onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/click'))}><ArrowLeft className="h-4 w-4" />Orqaga</Button><p className="mr-auto min-w-0 truncate text-sm font-semibold">{title}</p></>}
          <Button variant="ghost" size="icon" aria-label={dark ? 'Kunduzgi rejim' : 'Tungi rejim'} onClick={() => setTheme(dark ? 'light' : 'dark')}>{dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}</Button>
          {user && screen.kind !== 'coins' && <Suspense fallback={null}><ClickCoinChip /></Suspense>}
          {/* Mounted after the onboarding, so its first-visit explainer never opens on top of the terms step. */}
          {screen.kind === 'service' ? !(mustAccept || replay) && <Suspense fallback={null}><AIServiceHelpButton header serviceId={screen.service.id} /></Suspense>
            : screen.kind !== 'help' && <Button asChild variant="ghost" size="icon"><Link to="/click/help" aria-label="MiniApp yordami"><CircleHelp className="h-5 w-5" /></Link></Button>}
        </div>
      </header>}
      <div className={embedded ? '' : 'mx-auto max-w-3xl px-4 pt-4 sm:px-6'}>
        <Suspense fallback={<ShellLoader />}>
          {screen.kind === 'catalog' ? <>
            <div role="status" className="mb-4 flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4" />{status}</div>
            <section className="relative overflow-hidden rounded-3xl border border-primary/25 bg-gradient-to-br from-primary/20 via-ai-purple/15 to-card p-6 sm:p-8">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs"><Sparkles className="h-3.5 w-3.5" />Click uchun Med AI</div>
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Salomatlik uchun<br />aqlli yordam.</h1>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">Kerakli AI xizmatini tanlang — hammasi shu MiniApp ichida ishlaydi.</p>
            </section>
            <Link to="/click/coins" className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-amber-400/30 bg-gradient-to-r from-amber-400/15 to-card p-4"><span className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white"><Coins className="h-5 w-5" /></span><span><span className="block text-sm font-semibold">Med Coin</span><span className="mt-0.5 block text-xs text-muted-foreground">AI xizmatlari Med Coin bilan ishlaydi · balans va paketlar</span></span></span><ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground" /></Link>
            <div className="relative my-5"><Search className="absolute left-4 top-4 h-4 w-4 text-muted-foreground" /><Input value={query} onChange={e => setParams(prev => { prev.set('q', e.target.value); return prev; }, { replace: true })} aria-label="AI xizmatini qidirish" placeholder="AI xizmatini qidirish" className="h-12 rounded-2xl border-border bg-card pl-11" /></div>
            <nav aria-label="AI xizmat toifalari" className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">{groups.map((item, index) => <Button key={item.id} variant="ghost" aria-pressed={group === item.id} onClick={() => setParams(prev => { prev.set('group', item.id); return prev; }, { replace: true })} style={group === item.id ? { background: palette[index % palette.length], color: 'white' } : {}} className="h-11 rounded-xl border border-border bg-card text-xs">{item.title}</Button>)}</nav>
            <section aria-label="AI xizmatlari" className="grid grid-cols-2 gap-3 sm:grid-cols-3">{services.map(({ id, title: name, description, icon: Icon }, index) => <Link key={id} to={`/click/ai/${id}`} className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-transform motion-safe:hover:-translate-y-1">
              <div className="relative aspect-[3/2] overflow-hidden"><img src={AI_SERVICE_COVERS[id]} alt="" width={768} height={512} loading="lazy" decoding="async" className="h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" /><span style={{ background: palette[index % palette.length] }} className="absolute bottom-3 left-3 flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-lg"><Icon className="h-5 w-5" /></span>{coinCost[id] != null && <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur-sm"><Coins className="h-3 w-3 text-amber-300" />{coinCost[id]}</span>}</div>
              <div className="p-3 sm:p-4"><h2 className="text-sm font-semibold leading-snug">{name}</h2><p className="mt-2 text-xs leading-relaxed text-muted-foreground">{description}</p><span className="mt-3 flex items-center gap-1 text-xs font-medium text-primary">Ochish<ArrowUpRight className="h-3 w-3" /></span></div>
            </Link>)}</section>
            {!services.length && <p role="status" className="py-8 text-center text-muted-foreground">AI xizmati topilmadi. Boshqa so‘z yozing.</p>}
            <Link to="/click/test" className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/15 to-ai-purple/15 p-5"><span className="flex items-center gap-3"><FlaskConical className="h-5 w-5 shrink-0 text-primary" /><span><span className="block text-sm font-semibold">{CLICK_TEST_SERVICE.title}</span><span className="mt-1 block text-xs text-muted-foreground">To‘lov va qaytarishni sinash · pul yechilmaydi</span></span></span><span className="shrink-0 text-sm font-semibold">1 000 so‘m</span></Link>
            <p className="mt-6 text-xs leading-relaxed text-muted-foreground">AI tavsiyalari shifokor tashxisi o‘rnini bosmaydi. Shoshilinch holatda 103 ga qo‘ng‘iroq qiling. <Link to="/click/legal" className="underline">Yuridik hujjatlar</Link></p>
          </> : screen.kind === 'service' ? (mustAccept ? <ShellLoader /> : <ClickAiHost id={screen.service.id} gate={<div className="px-4 pt-6">{gate}</div>} />)
            : screen.kind === 'profile' ? account(<MobileProfilePage click />)
            : screen.kind === 'appointments' ? account(<MobileAppointmentsPage click />)
            : screen.kind === 'test' ? account(<ClickTestPayment />)
            : screen.kind === 'refund' ? account(<ClickRefund />)
            : screen.kind === 'coins' ? account(<ClickCoins />)
            : screen.kind === 'legal' ? <ClickLegal doc={screen.doc} />
            : <ClickHelp onReplay={() => setReplay(true)} />}
        </Suspense>
      </div>
      {screen.kind !== 'service' && <nav aria-label="Click MiniApp menyusi" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_30px_-14px_rgba(52,101,237,0.55)] backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-end justify-around px-2 pt-1">{tabs.map(({ to, label, icon: Icon, kind }) => kind === 'center'
          ? <Link key={to} to={to} aria-label={label} className="-mt-6 flex w-16 flex-col items-center gap-0.5 pb-2 text-[10px] font-medium"><span style={{ background: palette[0] }} className="grid h-14 w-14 place-items-center rounded-full text-white shadow-lg ring-4 ring-card"><Icon className="h-6 w-6" /></span>{label}</Link>
          : <Link key={to} to={to} aria-current={screen.kind === kind ? 'page' : undefined} className={`relative flex w-16 flex-col items-center gap-0.5 py-2 text-[10px] ${screen.kind === kind ? 'font-semibold text-primary' : 'text-muted-foreground'}`}>{screen.kind === kind && <span className="absolute top-0 h-0.5 w-7 rounded-full bg-primary" />}<Icon className="h-5 w-5" />{label}</Link>)}</div>
      </nav>}
    </main>
  </ClickContainment>;
}

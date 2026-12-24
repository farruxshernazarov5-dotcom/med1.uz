import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, CreditCard, FileText, FlaskConical, PlayCircle, RotateCcw, ScrollText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { CLICK_LEGAL_DOCS, type ClickLegalDoc } from '@/lib/clickShell';
import { ShellLoader } from './ClickAiHost';

const ClickRequests = lazy(() => import('@/components/partner/ClickRequests'));
const documents: Record<ClickLegalDoc, ReturnType<typeof lazy>> = {
  terms: lazy(() => import('@/pages/TermsPage')),
  privacy: lazy(() => import('@/pages/PrivacyPage')),
  disclaimer: lazy(() => import('@/pages/DisclaimerPage')),
};
const row = 'flex items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left transition-transform active:scale-[0.99]';

export function ClickHelp({ onReplay }: { onReplay: () => void }) {
  const { user } = useAuth();
  return <section>
    <h1 className="text-2xl font-semibold">Yordam</h1>
    <div className="mt-5 grid gap-3">
      <button type="button" onClick={onReplay} className={row}><PlayCircle className="h-5 w-5 shrink-0 text-primary" /><span className="flex-1"><span className="block text-sm font-semibold">Tanishtiruvni qayta ko‘rish</span><span className="text-xs text-muted-foreground">4 bosqichli qisqa yo‘riqnoma</span></span><ChevronRight className="h-4 w-4 text-muted-foreground" /></button>
      <Link to="/click/test" className={row}><FlaskConical className="h-5 w-5 shrink-0 text-primary" /><span className="flex-1"><span className="block text-sm font-semibold">To‘lovni sinab ko‘rish</span><span className="text-xs text-muted-foreground">1 000 so‘m · pul yechilmaydi</span></span><ChevronRight className="h-4 w-4 text-muted-foreground" /></Link>
      <Link to="/click/refund" className={row}><RotateCcw className="h-5 w-5 shrink-0 text-primary" /><span className="flex-1"><span className="block text-sm font-semibold">Pulni qaytarish</span><span className="text-xs text-muted-foreground">To‘lovlarim va qaytarish so‘rovi</span></span><ChevronRight className="h-4 w-4 text-muted-foreground" /></Link>
      <Link to="/click/legal" className={row}><ScrollText className="h-5 w-5 shrink-0 text-primary" /><span className="flex-1"><span className="block text-sm font-semibold">Yuridik hujjatlar</span><span className="text-xs text-muted-foreground">Shartnoma, maxfiylik, tibbiy ogohlantirish</span></span><ChevronRight className="h-4 w-4 text-muted-foreground" /></Link>
    </div>
    <div className="mt-6 space-y-5 rounded-3xl border border-border bg-card p-6 text-sm leading-relaxed text-muted-foreground">
      <div><h2 className="font-semibold text-foreground">Kirish</h2><p className="mt-1">MiniApp Click hisobingiz orqali o‘zi ochiladi — email, parol yoki SMS kod so‘ralmaydi. Sessiya 30 daqiqadan keyin eskiradi: MiniAppni yopib, Click ichida qayta oching.</p></div>
      <div><h2 className="font-semibold text-foreground">AI xizmatlari</h2><p className="mt-1">Har bir xizmat shu MiniApp ichida ochiladi. Xizmat sahifasidagi «?» belgisi uning qisqa yo‘riqnomasini qayta ko‘rsatadi. AI tavsiyalari shifokor tashxisi o‘rnini bosmaydi; shoshilinch holatda 103 ga qo‘ng‘iroq qiling.</p></div>
      <div><h2 className="flex items-center gap-2 font-semibold text-foreground"><CreditCard className="h-4 w-4" />To‘lov</h2><p className="mt-1">Bu MiniAppda faqat Click orqali to‘lanadi. To‘lov holati serverdagi tasdiq bilan aniqlanadi, to‘lov oynasidan qaytishning o‘zi muvaffaqiyatni bildirmaydi. Pullik tariflar Click to‘lovi faollashgach shu yerda ochiladi.</p></div>
      <div><h2 className="font-semibold text-foreground">Texnik xato</h2><p className="mt-1">Pul yechilib, xizmat ochilmasa, to‘lovni qayta yubormang: «Pulni qaytarish» bo‘limida to‘lovni tanlab so‘rov qoldiring.</p></div>
    </div>
    {user && <div className="mt-6 rounded-3xl border border-border bg-card p-5"><h2 className="mb-3 font-semibold">Murojaat yuborish</h2><Suspense fallback={<ShellLoader />}><ClickRequests /></Suspense></div>}
  </section>;
}

export function ClickLegal({ doc }: { doc: ClickLegalDoc | null }) {
  if (doc) { const Document = documents[doc]; return <Suspense fallback={<ShellLoader />}><Document /></Suspense>; }
  return <section>
    <h1 className="text-2xl font-semibold">Yuridik hujjatlar</h1>
    <nav aria-label="Yuridik hujjatlar" className="mt-5 grid gap-3">{CLICK_LEGAL_DOCS.map(item => <Link key={item.id} to={`/click/legal/${item.id}`} className={row}><FileText className="h-5 w-5 shrink-0 text-primary" /><span className="flex-1"><span className="block text-sm font-semibold">{item.title}</span><span className="text-xs text-muted-foreground">{item.note}</span></span><ChevronRight className="h-4 w-4 text-muted-foreground" /></Link>)}</nav>
    <div className="mt-6 rounded-3xl border border-border bg-card p-6 text-sm leading-relaxed text-muted-foreground">
      <h2 className="font-semibold text-foreground">To‘lov va pulni qaytarish tartibi</h2>
      <p className="mt-2">MiniAppda to‘lovlar faqat Click orqali qabul qilinadi. To‘lov Click tomonidan tasdiqlangandan keyin xizmat ochiladi.</p>
      <p className="mt-2">To‘lov o‘tib, xizmat texnik sabab bilan ko‘rsatilmagan bo‘lsa, foydalanuvchi «Pulni qaytarish» bo‘limida so‘rov qoldiradi. Operator tranzaksiyani Click tizimida tekshiradi; qaytarish Click tasdig‘idan keyin to‘lov qilingan hisobga amalga oshiriladi. To‘liq ko‘rsatilgan xizmat uchun to‘lov qaytarilmaydi.</p>
      <Button asChild variant="outline" className="mt-4 w-full"><Link to="/click/refund">Pulni qaytarish bo‘limi</Link></Button>
    </div>
  </section>;
}

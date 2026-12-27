import { lazy, Suspense, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronRight, Coins, FileHeart, FileText, FlaskConical, Mail, Phone, PlayCircle, RotateCcw, ScrollText, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { CLICK_LEGAL_DOCS, type ClickLegalDoc } from '@/lib/clickShell';
import { useClickTr } from '@/lib/clickI18n';
import { CLICK_FAQ, CLICK_FAQ_CATEGORIES } from '@/data/clickFaq';
import { useQuery } from '@tanstack/react-query';
import { CLICK_COMPANY, CLICK_LEGAL_EDITION, loadClickLegal } from '@/data/clickLegalDocs';
import { ShellLoader } from './ClickAiHost';

const ClickRequests = lazy(() => import('@/components/partner/ClickRequests'));
const row = 'flex items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left transition-transform active:scale-[0.99]';

/** Company requisites shown under the catalogue and every legal document. */
export function ClickCompany() {
  const { tr, index } = useClickTr();
  return <address className="not-italic text-xs leading-relaxed text-muted-foreground">
    <p className="font-semibold text-foreground">{[CLICK_COMPANY.name, CLICK_COMPANY.nameRu, CLICK_COMPANY.nameEn][index]}</p>
    <p>{tr('STIR', 'ИНН', 'TIN')}: {CLICK_COMPANY.tin} · {CLICK_COMPANY.city[index]}</p>
    <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1"><a href={`tel:${CLICK_COMPANY.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" />{CLICK_COMPANY.phone}</a><span className="inline-flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" />{CLICK_COMPANY.email}</span></p>
    <p className="mt-1">MED-ALL AI SYSTEM © 2018–2026 · {CLICK_COMPANY.site}</p>
  </address>;
}

function Faq() {
  const { tr, index } = useClickTr();
  const [cat, setCat] = useState('all');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const items = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return CLICK_FAQ.map((item, id) => ({ id, cat: item.cat, q: item.text[index][0], a: item.text[index][1] }))
      .filter(item => (cat === 'all' || item.cat === cat) && (!needle || `${item.q} ${item.a}`.toLocaleLowerCase().includes(needle)));
  }, [cat, query, index]);
  return <section aria-labelledby="click-faq" className="mt-8">
    <h2 id="click-faq" className="text-lg font-semibold">{tr('Savol-javoblar', 'Вопросы и ответы', 'Questions and answers')} <span className="text-sm font-normal text-muted-foreground">· {CLICK_FAQ.length}</span></h2>
    <div className="relative mt-3"><Search className="absolute left-4 top-3.5 h-4 w-4 text-muted-foreground" /><Input value={query} onChange={event => { setQuery(event.target.value); setOpen(null); }} aria-label={tr('Savollardan qidirish', 'Поиск по вопросам', 'Search the questions')} placeholder={tr('Savollardan qidirish', 'Поиск по вопросам', 'Search the questions')} className="h-11 rounded-2xl border-border bg-card pl-11" /></div>
    <nav aria-label={tr('Savol toifalari', 'Категории вопросов', 'Question categories')} className="mt-3 flex gap-2 overflow-x-auto pb-1">
      {[{ id: 'all', title: ['Barchasi', 'Все', 'All'] as const }, ...CLICK_FAQ_CATEGORIES].map(item => <Button key={item.id} size="sm" variant={cat === item.id ? 'default' : 'outline'} aria-pressed={cat === item.id} className="shrink-0 rounded-full" onClick={() => { setCat(item.id); setOpen(null); }}>{item.title[index]} · {item.id === 'all' ? CLICK_FAQ.length : CLICK_FAQ.filter(entry => entry.cat === item.id).length}</Button>)}
    </nav>
    {!items.length ? <p role="status" className="mt-4 rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">{tr('Savol topilmadi. Boshqa so‘z yozing yoki murojaat yuboring.', 'Вопрос не найден. Введите другое слово или отправьте обращение.', 'No question found. Try another word or send a request.')}</p>
      : <ul className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">{items.map(item => <li key={item.id}>
        <button type="button" aria-expanded={open === item.id} onClick={() => setOpen(open === item.id ? null : item.id)} className="flex w-full items-start gap-3 p-4 text-left text-sm font-medium"><span className="flex-1">{item.q}</span><ChevronDown className={`mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open === item.id ? 'rotate-180' : ''}`} /></button>
        {open === item.id && <p className="px-4 pb-4 text-sm leading-relaxed text-muted-foreground">{item.a}</p>}
      </li>)}</ul>}
  </section>;
}

export function ClickHelp({ onReplay }: { onReplay: () => void }) {
  const { user } = useAuth();
  const { tr } = useClickTr();
  const links = [
    { to: '/click/coins', icon: Coins, title: tr('Med Coin', 'Med Coin', 'Med Coin'), note: tr('Balans, paketlar va narxlar', 'Баланс, пакеты и цены', 'Balance, packages and prices') },
    { to: '/click/results', icon: FileText, title: tr('AI xulosalarim', 'Мои AI-заключения', 'My AI conclusions'), note: tr('Saqlangan javoblar va PDF', 'Сохранённые ответы и PDF', 'Saved answers and PDF') },
    { to: '/click/test', icon: FlaskConical, title: tr('To‘lovni sinab ko‘rish', 'Тестовый платёж', 'Test payment'), note: tr('1 000 so‘m · pul yechilmaydi', '1 000 сум · деньги не списываются', '1,000 UZS · no money is charged') },
    { to: '/click/refund', icon: RotateCcw, title: tr('Pulni qaytarish', 'Возврат денег', 'Refund'), note: tr('To‘lovlarim va qaytarish so‘rovi', 'Мои платежи и запрос на возврат', 'My payments and refund request') },
    { to: '/click/data', icon: FileHeart, title: tr('Tibbiy ma’lumotlar', 'Медицинские данные', 'Medical data'), note: tr('Nima qayta ishlanadi va roziliklarim', 'Что обрабатывается и мои согласия', 'What is processed and my consents') },
    { to: '/click/legal', icon: ScrollText, title: tr('Yuridik hujjatlar', 'Юридические документы', 'Legal documents'), note: tr('5 ta hujjat · uch tilda', '5 документов · на трёх языках', '5 documents · in three languages') },
  ];
  return <section>
    <h1 className="text-2xl font-semibold">{tr('Yordam', 'Помощь', 'Help')}</h1>
    <div className="mt-5 grid gap-3 sm:grid-cols-2">
      <button type="button" onClick={onReplay} className={row}><PlayCircle className="h-5 w-5 shrink-0 text-primary" /><span className="flex-1"><span className="block text-sm font-semibold">{tr('Tanishtiruvni qayta ko‘rish', 'Посмотреть знакомство снова', 'Replay the introduction')}</span><span className="text-xs text-muted-foreground">{tr('4 bosqichli qisqa yo‘riqnoma', 'Краткая инструкция из 4 шагов', 'A short 4-step guide')}</span></span><ChevronRight className="h-4 w-4 text-muted-foreground" /></button>
      {links.map(({ to, icon: Icon, title, note }) => <Link key={to} to={to} className={row}><Icon className="h-5 w-5 shrink-0 text-primary" /><span className="flex-1"><span className="block text-sm font-semibold">{title}</span><span className="text-xs text-muted-foreground">{note}</span></span><ChevronRight className="h-4 w-4 text-muted-foreground" /></Link>)}
    </div>
    <Faq />
    {user && <div className="mt-8 rounded-3xl border border-border bg-card p-5"><h2 className="mb-3 font-semibold">{tr('Murojaat yuborish', 'Отправить обращение', 'Send a request')}</h2><Suspense fallback={<ShellLoader />}><ClickRequests /></Suspense></div>}
    <div className="mt-8 border-t border-border pt-5"><ClickCompany /></div>
  </section>;
}

function ClickLegalDocument({ doc }: { doc: ClickLegalDoc }) {
  const { tr, lang, index } = useClickTr();
  const meta = CLICK_LEGAL_DOCS.find(item => item.id === doc)!;
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['click-legal', doc, lang], queryFn: () => loadClickLegal(doc, lang), staleTime: Infinity });
  return <article className="mx-auto max-w-3xl px-4 pt-4 sm:px-6">
    <h1 className="text-2xl font-semibold">{meta.title[index]}</h1>
    <p className="mt-1 text-xs text-muted-foreground">Click × MED ALL MiniApp · {CLICK_LEGAL_EDITION[index]}{data ? ` · ${tr(`${data.sections.length} bo‘lim, ${data.pages} sahifa`, `${data.sections.length} разделов, ${data.pages} стр.`, `${data.sections.length} sections, ${data.pages} pages`)}` : ''}</p>
    {isLoading && <ShellLoader />}
    {isError && <div className="mt-6 rounded-2xl border border-border bg-card p-4 text-sm"><p>{tr('Hujjat yuklanmadi.', 'Документ не загрузился.', 'The document did not load.')}</p><Button size="sm" variant="outline" className="mt-3" onClick={() => refetch()}>{tr('Qayta urinish', 'Повторить', 'Try again')}</Button></div>}
    {data && <>
      <details className="mt-5 rounded-2xl border border-border bg-card p-4">
        <summary className="cursor-pointer text-sm font-semibold">{tr('Mundarija', 'Содержание', 'Contents')}</summary>
        <ol className="mt-3 grid gap-1">{data.sections.map((section, order) => <li key={section.heading}><button type="button" className="w-full rounded-lg px-2 py-1.5 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground" onClick={() => document.getElementById(`click-legal-${order}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>{section.heading}</button></li>)}</ol>
      </details>
      {data.sections.map((section, order) => <section key={section.heading} id={`click-legal-${order}`} className="mt-6 scroll-mt-20">
        <h2 className="text-base font-semibold">{section.heading}</h2>
        {section.paragraphs.map((text, line) => <p key={line} className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>)}
      </section>)}
    </>}
    <nav aria-label={tr('Boshqa hujjatlar', 'Другие документы', 'Other documents')} className="mt-8 flex flex-wrap gap-2">{CLICK_LEGAL_DOCS.filter(item => item.id !== doc).map(item => <Button key={item.id} asChild size="sm" variant="outline" className="rounded-full"><Link to={`/click/legal/${item.id}`}>{item.title[index]}</Link></Button>)}</nav>
    <div className="mt-8 border-t border-border py-5"><ClickCompany /></div>
  </article>;
}

export function ClickLegal({ doc }: { doc: ClickLegalDoc | null }) {
  const { tr, index } = useClickTr();
  if (doc) return <ClickLegalDocument doc={doc} />;
  return <section>
    <h1 className="text-2xl font-semibold">{tr('Yuridik hujjatlar', 'Юридические документы', 'Legal documents')}</h1>
    <p className="mt-2 text-sm text-muted-foreground">{tr('Ushbu hujjatlar faqat Click MiniApp uchun amal qiladi.', 'Эти документы действуют только для Click MiniApp.', 'These documents apply to the Click MiniApp only.')}</p>
    <nav aria-label={tr('Yuridik hujjatlar', 'Юридические документы', 'Legal documents')} className="mt-5 grid gap-3">{CLICK_LEGAL_DOCS.map(item => <Link key={item.id} to={`/click/legal/${item.id}`} className={row}><FileText className="h-5 w-5 shrink-0 text-primary" /><span className="flex-1"><span className="block text-sm font-semibold">{item.title[index]}</span><span className="text-xs text-muted-foreground">{item.note[index]}</span></span><ChevronRight className="h-4 w-4 text-muted-foreground" /></Link>)}</nav>
    <Button asChild variant="outline" className="mt-5 w-full"><Link to="/click/refund">{tr('Pulni qaytarish bo‘limi', 'Раздел «Возврат денег»', 'Refund section')}</Link></Button>
    <div className="mt-8 border-t border-border pt-5"><ClickCompany /></div>
  </section>;
}

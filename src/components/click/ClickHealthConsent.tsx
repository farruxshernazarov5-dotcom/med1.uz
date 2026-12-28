import { useId, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Baby, CheckCircle2, ChevronDown, FileHeart, Loader2, ShieldCheck, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { MOBILE_AI_SERVICES } from '@/data/mobileAiCatalog';
import { clickServiceText, useClickTr, type ClickLang } from '@/lib/clickI18n';
import { useInClickShell } from '@/lib/clickShellContext';
import {
  CLICK_CONSENT_STATEMENTS, CLICK_CONSENT_VERSION, CLICK_HEALTH_DATA, CLICK_SUBJECT_LABEL, WEB_ONLY_AI_SERVICES,
  clickConsentReady, healthDataKinds, clickConsentStatements, clickConsentText, type ClickSubject,
} from '@/data/clickHealthData';

type Consent = { id: string; service_id: string; subject: ClickSubject; lang: string; consent_version: string; consent_text: string; text_sha256: string; created_at: string; revoked_at: string | null };
const consentsKey = (userId?: string) => ['click-health-consents', userId];
/** Who the service is used for is asked again in every MiniApp session; only the choice is kept on the device. */
const sessionKey = (serviceId: string) => `med1.clickFor.${serviceId}`;
const readChoice = (serviceId: string): ClickSubject | null => { try { const value = sessionStorage.getItem(sessionKey(serviceId)); return value === 'self' || value === 'child' ? value : null; } catch { return null; } };
const writeChoice = (serviceId: string, value: ClickSubject | null) => { try { if (value) sessionStorage.setItem(sessionKey(serviceId), value); else sessionStorage.removeItem(sessionKey(serviceId)); } catch { /* private mode */ } };

function useConsents() {
  const { user } = useAuth();
  return useQuery({
    queryKey: consentsKey(user?.id), enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('click_health_consents').select('id,service_id,subject,lang,consent_version,consent_text,text_sha256,created_at,revoked_at').eq('user_id', user!.id).order('created_at', { ascending: false }).limit(300);
      if (error) throw error;
      return data as Consent[];
    },
  });
}
/** Service name in the catalogue or among the website-only AI pages. */
const serviceTitle = (id: string, lang: ClickLang, index: number) => {
  const item = MOBILE_AI_SERVICES.find(entry => entry.id === id);
  return item ? clickServiceText(item, lang)[0] : WEB_ONLY_AI_SERVICES.find(entry => entry.id === id)?.title[index] ?? id;
};
const pick = 'flex flex-1 flex-col items-center gap-2 rounded-2xl border p-4 text-sm font-semibold transition-colors';

/** Stands in front of an AI service until the person says who it is for and gives the separate health-data consent. */
/** `frame` wraps the question and loader (not the opened service) in the host's page chrome; the website passes its header and footer. */
export default function ClickHealthConsent({ serviceId, children, frame = node => node }: { serviceId: string; children: ReactNode; frame?: (node: JSX.Element) => JSX.Element }) {
  const inShell = useInClickShell();
  const { user } = useAuth();
  const { tr, index, lang, locale } = useClickTr();
  const client = useQueryClient();
  const baseId = useId();
  const list = useConsents();
  const [subject, setSubject] = useState<ClickSubject | null>(() => readChoice(serviceId));
  const [confirmed, setConfirmed] = useState(() => !!readChoice(serviceId));
  const [ticked, setTicked] = useState<string[]>([]);
  const name = serviceTitle(serviceId, lang, index);
  const guidePath = inShell ? '/click/data' : '/health-data';
  const privacyPath = inShell ? '/click/legal/privacy' : '/privacy';
  const active = (who: ClickSubject | null) => list.data?.find(item => item.service_id === serviceId && item.subject === who && !item.revoked_at && item.consent_version === CLICK_CONSENT_VERSION);
  const existing = active(subject);
  const save = useMutation({
    mutationFn: async (who: ClickSubject) => {
      if (!user) return; // Without an account the consent lasts for this session only.
      const { error } = await supabase.from('click_health_consents').insert({ service_id: serviceId, subject: who, lang, consent_version: CLICK_CONSENT_VERSION, consent_text: clickConsentText(serviceId, name, who, index as 0 | 1 | 2, inShell ? 'click' : 'web') });
      if (error) throw error;
    },
    onSuccess: async (_, who) => { await client.invalidateQueries({ queryKey: consentsKey(user?.id) }); writeChoice(serviceId, who); setConfirmed(true); },
    onError: () => toast.error(tr('Rozilik saqlanmadi. Qayta urinib ko‘ring.', 'Согласие не сохранено. Попробуйте ещё раз.', 'The consent was not saved. Try again.')),
  });
  const choose = (who: ClickSubject) => { setSubject(who); setTicked([]); };
  const change = () => { writeChoice(serviceId, null); setConfirmed(false); setSubject(null); setTicked([]); };

  if (user && list.isLoading) return frame(<div role="status" className="grid min-h-[50vh] place-items-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>);
  // A consent withdrawn in another screen closes the service again.
  if (confirmed && subject && (!user || existing)) return <>
    <div className={inShell ? 'mx-auto flex max-w-3xl items-center gap-2 px-4 pt-3 text-xs text-muted-foreground sm:px-6' : 'flex items-center justify-center gap-2 border-b border-border bg-muted/50 px-4 py-1.5 text-xs text-muted-foreground'}>
      {subject === 'child' ? <Baby className="h-4 w-4 shrink-0 text-primary" /> : <UserRound className="h-4 w-4 shrink-0 text-primary" />}
      <span className="min-w-0 truncate">{tr('Kim uchun', 'Для кого', 'For whom')}: <strong className="text-foreground">{CLICK_SUBJECT_LABEL[subject][index]}</strong></span>
      <Button size="sm" variant="ghost" className={`${inShell ? 'ml-auto' : ''} h-7 shrink-0 px-2 text-xs`} onClick={change}>{tr('O‘zgartirish', 'Изменить', 'Change')}</Button>
    </div>
    {children}
  </>;

  const statements = subject ? clickConsentStatements(subject) : [];
  return frame(<section aria-labelledby={`${baseId}-title`} className="mx-auto max-w-md px-4 pb-10 pt-6">
    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-primary to-ai-purple text-white"><FileHeart className="h-6 w-6" /></span>
    <h1 id={`${baseId}-title`} className="mt-4 text-xl font-semibold">{tr('Bu xizmatdan kim uchun foydalanasiz?', 'Для кого вы используете этот сервис?', 'Who are you using this service for?')}</h1>
    <p className="mt-1 text-sm text-muted-foreground">{name}</p>
    <div role="radiogroup" aria-label={tr('Kim uchun', 'Для кого', 'For whom')} className="mt-5 flex gap-3">
      {(['self', 'child'] as const).map(who => <button key={who} type="button" role="radio" aria-checked={subject === who} onClick={() => choose(who)} className={`${pick} ${subject === who ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-card'}`}>
        {who === 'self' ? <UserRound className="h-6 w-6" /> : <Baby className="h-6 w-6" />}{CLICK_SUBJECT_LABEL[who][index]}
      </button>)}
    </div>
    {subject === 'child' && <p className="mt-3 rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-xs leading-relaxed">{tr('Bolaning ma’lumotini faqat uning ota-onasi yoki qonuniy vakili kiritishi mumkin. 18 yoshga to‘lmaganlar AI xizmatlaridan mustaqil foydalana olmaydi.', 'Данные ребёнка может вводить только его родитель или законный представитель. Лица младше 18 лет не могут пользоваться AI-сервисами самостоятельно.', 'Only a parent or legal guardian may enter a child’s data. People under 18 cannot use the AI services on their own.')}</p>}
    {subject && <>
      <h2 className="mt-6 text-sm font-semibold">{tr('Bu xizmatda qayta ishlanadigan tibbiy ma’lumotlar', 'Медицинские данные, обрабатываемые в этом сервисе', 'Medical data processed in this service')}</h2>
      <ul className="mt-2 grid gap-1.5 rounded-2xl border border-border bg-card p-4 text-xs leading-relaxed text-muted-foreground">{healthDataKinds(serviceId).map(kind => <li key={kind} className="flex gap-2"><span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{CLICK_HEALTH_DATA[kind][index]}</li>)}</ul>
      <p className="mt-2 text-xs text-muted-foreground"><Link to={guidePath} className="font-medium text-primary underline">{tr('Tibbiy ma’lumotlar qo‘llanmasi', 'Руководство по медицинским данным', 'Medical data guide')}</Link> · <Link to={privacyPath} className="font-medium text-primary underline">{tr('Maxfiylik siyosati', 'Политика конфиденциальности', 'Privacy policy')}</Link></p>
      {existing ? <p role="status" className="mt-5 flex items-start gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs leading-relaxed"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{tr('Rozilik berilgan', 'Согласие дано', 'Consent given')}: {new Date(existing.created_at).toLocaleString(locale)}</p>
        : <div className="mt-5 grid gap-3">{statements.map(item => <div key={item} className="flex items-start gap-3 rounded-xl border border-border bg-card p-3">
          <Checkbox id={`${baseId}-${item}`} checked={ticked.includes(item)} onCheckedChange={value => setTicked(prev => value === true ? [...prev, item] : prev.filter(entry => entry !== item))} className="mt-0.5" />
          <label htmlFor={`${baseId}-${item}`} className="text-sm leading-relaxed">{CLICK_CONSENT_STATEMENTS[item][index]}</label>
        </div>)}</div>}
      <Button className="mt-5 h-12 w-full" disabled={save.isPending || (!existing && !clickConsentReady(subject, ticked))} onClick={() => { if (existing) { writeChoice(serviceId, subject); setConfirmed(true); } else save.mutate(subject); }}>
        {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}{existing ? tr('Davom etish', 'Продолжить', 'Continue') : tr('Roziman va davom etaman', 'Согласен(-на) и продолжаю', 'I consent and continue')}
      </Button>
      <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />{user ? tr('Rozilik matni vaqti bilan hisobingizda elektron hujjat sifatida saqlanadi. Uni istalgan payt qaytarib olishingiz mumkin.', 'Текст согласия с отметкой времени сохраняется в вашем аккаунте как электронный документ. Его можно отозвать в любое время.', 'The consent text is saved in your account with its time as an electronic record. You can withdraw it at any time.')
        : tr('Hisobga kirmaganingiz uchun rozilik faqat shu seans davomida amal qiladi.', 'Вы не вошли в аккаунт, поэтому согласие действует только в этом сеансе.', 'You are not signed in, so the consent applies to this session only.')}</p>
    </>}
  </section>);
}

/** The guide: which medical data each service processes, what is never taken, and the consents given so far. */
export function ClickHealthGuide() {
  const { user } = useAuth();
  const { tr, index, lang, locale } = useClickTr();
  const client = useQueryClient();
  const list = useConsents();
  const [open, setOpen] = useState<string | null>(null);
  const inShell = useInClickShell();
  const serviceName = (id: string) => serviceTitle(id, lang, index);
  const services = [...MOBILE_AI_SERVICES.map(item => item.id), ...(inShell ? [] : WEB_ONLY_AI_SERVICES.map(item => item.id))];
  const revoke = useMutation({
    mutationFn: async (item: Consent) => { const { error } = await supabase.rpc('click_revoke_health_consent', { _id: item.id }); if (error) throw error; return item; },
    onSuccess: item => { writeChoice(item.service_id, null); toast.success(tr('Rozilik qaytarib olindi.', 'Согласие отозвано.', 'The consent was withdrawn.')); return client.invalidateQueries({ queryKey: consentsKey(user?.id) }); },
    onError: () => toast.error(tr('Qaytarib olinmadi. Qayta urinib ko‘ring.', 'Не удалось отозвать. Попробуйте ещё раз.', 'Could not withdraw. Try again.')),
  });
  const facts: [string, string][] = [
    [tr('Qachon so‘raladi', 'Когда спрашиваем', 'When we ask'), tr('Har bir AI xizmatini ochganingizda avval kim uchun ekanini tanlaysiz va salomatlik ma’lumotlarini qayta ishlashga alohida rozilik berasiz. Umumiy shartlarni qabul qilish bu rozilik o‘rnini bosmaydi.', 'Открывая любой AI-сервис, вы сначала выбираете, для кого он, и даёте отдельное согласие на обработку данных о здоровье. Принятие общих условий это согласие не заменяет.', 'Each time you open an AI service you first choose who it is for and give a separate consent to health-data processing. Accepting the general terms does not replace it.')],
    [tr('Ma’lumot bilan nima bo‘ladi', 'Что происходит с данными', 'What happens to the data'), tr('Siz kiritgan ma’lumot faqat tanlangan xizmatda javob tayyorlash uchun AI modeliga yuboriladi. Tayyor xulosa hisobingizdagi «AI xulosalarim» bo‘limida saqlanadi; uni o‘zingiz o‘chirishingiz mumkin.', 'Введённые вами данные отправляются AI-модели только для подготовки ответа в выбранном сервисе. Готовое заключение сохраняется в разделе «Мои AI-заключения»; вы можете удалить его сами.', 'What you enter is sent to the AI model only to prepare the answer in the chosen service. The conclusion is kept under “My AI conclusions” in your account; you can delete it yourself.')],
    [tr('Tasvir va fayllar', 'Снимки и файлы', 'Images and files'), tr('DICOM fayllari qabul qilinmaydi. Radiologiya uchun yuklangan JPG, PNG, WebP yoki PDF tasviri qurilmangizda qayta chiziladi, shuning uchun fayl ichidagi yashirin ma’lumotlar (bemor ismi, tug‘ilgan sana, uskuna, joylashuv) AI’ga yuborilmaydi. Tasvirning o‘zida yozilgan ism yoki sana ko‘rinib qoladi — yuklashdan oldin uni kesib tashlang.', 'Файлы DICOM не принимаются. Загруженный для радиологии снимок JPG, PNG, WebP или PDF перерисовывается на вашем устройстве, поэтому скрытые данные файла (имя пациента, дата рождения, аппарат, местоположение) в AI не отправляются. Имя или дата, напечатанные на самом снимке, остаются видимыми — обрежьте их перед загрузкой.', 'DICOM files are not accepted. A JPG, PNG, WebP or PDF image uploaded for radiology is redrawn on your device, so data hidden inside the file (patient name, date of birth, device, location) is not sent to the AI. A name or date printed on the image itself stays visible — crop it out before uploading.')],
    [tr('Nima olinmaydi', 'Что не собирается', 'What is never taken'), tr('Pasport ma’lumotlari, bank kartasi raqami, to‘lov ilovasi paroli yoki PIN-kodi so‘ralmaydi. Kamera bilan o‘lchashda tasvir qurilmadan chiqmaydi — faqat hisoblangan raqamlar ishlatiladi.', 'Паспортные данные, номер банковской карты, пароль или PIN-код платёжного приложения не запрашиваются. При измерении камерой изображение не покидает устройство — используются только рассчитанные числа.', 'Passport details, bank card number and your payment app password or PIN are never requested. In camera measurements the image does not leave the device — only the computed numbers are used.')],
    [tr('Bolalar ma’lumoti', 'Данные детей', 'Children’s data'), tr('Foydalanuvchi 18 yoshga to‘lgan bo‘lishi shart. Bolaning ma’lumotini faqat ota-onasi yoki qonuniy vakili kiritadi va buni alohida tasdiqlaydi.', 'Пользователю должно быть не менее 18 лет. Данные ребёнка вводит только родитель или законный представитель и отдельно это подтверждает.', 'The user must be at least 18. A child’s data is entered only by a parent or legal guardian, who confirms this separately.')],
    [tr('Rozilikni qaytarib olish', 'Отзыв согласия', 'Withdrawing consent'), tr('Quyidagi ro‘yxatdan istalgan rozilikni qaytarib olishingiz mumkin. Shundan keyin xizmat yangi rozilik berilmaguncha ochilmaydi; avval saqlangan xulosalarni «AI xulosalarim»da o‘zingiz o‘chirasiz.', 'Любое согласие можно отозвать в списке ниже. После этого сервис не откроется до нового согласия; ранее сохранённые заключения вы удаляете сами в разделе «Мои AI-заключения».', 'You can withdraw any consent in the list below. The service then stays closed until a new consent is given; you delete earlier saved conclusions yourself under “My AI conclusions”.')],
  ];
  return <section>
    <h1 className="text-2xl font-semibold">{tr('Tibbiy ma’lumotlar qo‘llanmasi', 'Руководство по медицинским данным', 'Medical data guide')}</h1>
    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{tr('Qaysi xizmatda qanday tibbiy ma’lumot qayta ishlanadi, kim uchun va qanday rozilik bilan.', 'Какие медицинские данные обрабатываются в каждом сервисе, для кого и с каким согласием.', 'Which medical data each service processes, for whom, and under which consent.')}</p>
    <dl className="mt-5 grid gap-3">{facts.map(([title, text]) => <div key={title} className="rounded-2xl border border-border bg-card p-4"><dt className="text-sm font-semibold">{title}</dt><dd className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</dd></div>)}</dl>

    <h2 className="mt-8 text-lg font-semibold">{tr('Xizmatlar bo‘yicha', 'По сервисам', 'By service')}</h2>
    <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">{services.map(id => ({ id })).map(item => <li key={item.id}>
      <button type="button" aria-expanded={open === item.id} onClick={() => setOpen(open === item.id ? null : item.id)} className="flex w-full items-center gap-3 p-4 text-left text-sm font-medium"><span className="flex-1">{serviceName(item.id)}</span><ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open === item.id ? 'rotate-180' : ''}`} /></button>
      {open === item.id && <ul className="grid gap-1.5 px-4 pb-4 text-sm leading-relaxed text-muted-foreground">{healthDataKinds(item.id).map(kind => <li key={kind} className="flex gap-2"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{CLICK_HEALTH_DATA[kind][index]}</li>)}</ul>}
    </li>)}</ul>

    <h2 className="mt-8 text-lg font-semibold">{tr('Mening roziliklarim', 'Мои согласия', 'My consents')}</h2>
    {!user ? <p className="mt-3 rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">{inShell ? tr('Roziliklar Click hisobingiz orqali kirganingizda saqlanadi va shu yerda ko‘rinadi.', 'Согласия сохраняются после входа через аккаунт Click и отображаются здесь.', 'Consents are saved once you are signed in through your Click account and appear here.') : tr('Roziliklar hisobingizga kirganingizda saqlanadi va shu yerda ko‘rinadi.', 'Согласия сохраняются после входа в аккаунт и отображаются здесь.', 'Consents are saved once you are signed in and appear here.')}</p>
      : list.isLoading ? <div role="status" className="grid place-items-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
      : list.isError ? <div className="mt-3 rounded-2xl border border-border bg-card p-4 text-sm"><p>{tr('Roziliklar yuklanmadi.', 'Согласия не загрузились.', 'The consents did not load.')}</p><Button size="sm" variant="outline" className="mt-3" onClick={() => list.refetch()}>{tr('Qayta urinish', 'Повторить', 'Try again')}</Button></div>
      : !list.data?.length ? <p className="mt-3 rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">{tr('Hali rozilik berilmagan. U AI xizmatini birinchi ochganingizda so‘raladi.', 'Согласий пока нет. Оно запрашивается при первом открытии AI-сервиса.', 'No consent yet. It is requested when you first open an AI service.')}</p>
      : <ul className="mt-3 grid gap-3">{list.data.map(item => <li key={item.id} className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-start gap-3"><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{serviceName(item.service_id)}</p><p className="mt-0.5 text-xs text-muted-foreground">{CLICK_SUBJECT_LABEL[item.subject][index]} · {new Date(item.created_at).toLocaleString(locale)}</p></div>
          {item.revoked_at ? <span className="shrink-0 rounded-full bg-muted px-2 py-1 text-[11px] text-muted-foreground">{tr('Qaytarib olingan', 'Отозвано', 'Withdrawn')}</span>
            : <Button size="sm" variant="outline" className="shrink-0" disabled={revoke.isPending} onClick={() => revoke.mutate(item)}>{tr('Qaytarib olish', 'Отозвать', 'Withdraw')}</Button>}</div>
        <details className="mt-3"><summary className="cursor-pointer text-xs font-medium text-primary">{tr('Rozilik matni', 'Текст согласия', 'Consent text')}</summary>
          <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-muted-foreground">{item.consent_text}</p>
          <p className="mt-2 break-all text-[11px] text-muted-foreground">{tr('Tahrir', 'Редакция', 'Edition')}: {item.consent_version} · SHA-256: {item.text_sha256}{item.revoked_at ? ` · ${tr('Qaytarib olingan', 'Отозвано', 'Withdrawn')}: ${new Date(item.revoked_at).toLocaleString(locale)}` : ''}</p>
        </details>
      </li>)}</ul>}
  </section>;
}

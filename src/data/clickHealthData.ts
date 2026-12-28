import { CLICK_COMPANY } from './clickLegalDocs';

type Tri = readonly [string, string, string];
export type ClickSubject = 'self' | 'child';
/** Bump when the wording below changes, so an earlier consent is not reused for a new text. */
export const CLICK_CONSENT_VERSION = '2026-12-27';

/** Kinds of health data a Click AI service can receive; each is [uz, ru, en]. */
export const CLICK_HEALTH_DATA = {
  complaints: ['Shikoyat va alomatlar, ularning boshlanishi va davomiyligi', 'Жалобы и симптомы, их начало и длительность', 'Complaints and symptoms, their onset and duration'],
  questions: ['Chatda yozgan savol va xabarlaringiz', 'Вопросы и сообщения, которые вы пишете в чате', 'The questions and messages you write in the chat'],
  profile: ['Yosh, jins, bo‘y, vazn kabi umumiy ko‘rsatkichlar', 'Общие показатели: возраст, пол, рост, вес', 'General details such as age, sex, height and weight'],
  history: ['Surunkali kasalliklar, allergiya va qabul qilinayotgan dorilar haqida siz yozgan ma’lumot', 'Указанные вами хронические заболевания, аллергии и принимаемые лекарства', 'Chronic conditions, allergies and current medicines that you enter'],
  labs: ['Tahlil blankasining surati yoki PDF fayli va undagi ko‘rsatkichlar', 'Фото или PDF бланка анализа и показатели в нём', 'A photo or PDF of a lab sheet and the values on it'],
  images: ['Rentgen, KT, MRT yoki mammografiya tasvirlari (JPG, PNG, WebP, PDF) va klinik izoh', 'Снимки рентгена, КТ, МРТ или маммографии (JPG, PNG, WebP, PDF) и клиническое пояснение', 'X-ray, CT, MRI or mammography images (JPG, PNG, WebP, PDF) and a clinical note'],
  skin: ['Teri yoki yuz sohasining fotosurati', 'Фотография кожи или области лица', 'A photo of the skin or facial area'],
  camera: ['Kamera yordamida qurilmada hisoblangan ko‘rsatkichlar (puls, nafas, stress, yuz mimikasi bahosi) — tasvirning o‘zi yuborilmaydi', 'Показатели, рассчитанные на устройстве с помощью камеры (пульс, дыхание, стресс, оценка мимики) — само изображение не отправляется', 'Values computed on the device with the camera (pulse, breathing, stress, facial expression score) — the image itself is not sent'],
  pregnancy: ['Homiladorlik muddati, kechishi va shikoyatlar', 'Срок и течение беременности, жалобы', 'Pregnancy term, course and complaints'],
  child: ['Bolaning yoshi, bo‘yi, vazni, emlashlari va shikoyatlari', 'Возраст, рост, вес, прививки и жалобы ребёнка', 'The child’s age, height, weight, vaccinations and complaints'],
  mental: ['Kayfiyat, uyqu, xavotir va stress haqida yozganlaringiz', 'То, что вы пишете о настроении, сне, тревоге и стрессе', 'What you write about mood, sleep, anxiety and stress'],
  meds: ['Dori nomlari, dozasi va dori qadog‘ining surati', 'Названия и дозы лекарств, фото упаковки', 'Medicine names, doses and a photo of the package'],
  nutrition: ['Ovqatlanish odatlari, maqsad va cheklovlar', 'Пищевые привычки, цель и ограничения', 'Eating habits, goal and restrictions'],
  activity: ['Jismoniy faollik darajasi va mashg‘ulot maqsadi', 'Уровень физической активности и цель тренировок', 'Physical activity level and training goal'],
  glucose: ['Qondagi qand ko‘rsatkichlari va diabet turi', 'Показатели сахара в крови и тип диабета', 'Blood glucose readings and diabetes type'],
  oncology: ['Onkologik tashxis, bosqich va davolanish haqida siz kiritgan ma’lumot', 'Указанные вами онкологический диагноз, стадия и лечение', 'The oncology diagnosis, stage and treatment that you enter'],
} as const satisfies Record<string, Tri>;
export type ClickHealthKind = keyof typeof CLICK_HEALTH_DATA;

const radiology: ClickHealthKind[] = ['images', 'complaints', 'profile'];
/** What each catalogue service receives when it is used. */
export const CLICK_SERVICE_DATA: Record<string, ClickHealthKind[]> = {
  'symptom-checker': ['complaints', 'profile', 'history'],
  'ai-doctor-chat': ['questions', 'complaints', 'history'],
  'ai-report-analysis': ['labs', 'profile'],
  'ai-health-risk': ['profile', 'history'],
  'ai-radiology': radiology,
  'ai-health-assistant': ['questions', 'profile', 'history'],
  'ai-pregnancy': ['pregnancy', 'complaints', 'history'],
  'ai-baby-care': ['child'],
  'ai-cosmetology': ['skin', 'complaints'],
  'ai-dietolog': ['nutrition', 'profile', 'history'],
  'ai-psixolog': ['mental', 'camera'],
  'ai-farmatsevt': ['meds', 'history'],
  'ai-fitness': ['activity', 'profile', 'history'],
  'ai-vital-signs': ['camera', 'profile'],
  'radiology-pulmonology': radiology, 'radiology-brain': radiology, 'radiology-bone': radiology, 'radiology-chest-ct': radiology,
  'radiology-mammography': radiology, 'radiology-abdomen': radiology, 'radiology-spine': radiology,
  'ai-oncology': ['oncology', 'complaints', 'history'],
  'ai-diabetes': ['glucose', 'nutrition', 'meds'],
};

/** AI pages the website offers outside the Click catalogue; they ask for the same consent. */
export const WEB_ONLY_AI_SERVICES: { id: string; path: string; title: Tri; data: ClickHealthKind[] }[] = [
  { id: 'ai-diagnostika', path: '/ai-diagnostika', title: ['AI Diagnostika', 'AI Диагностика', 'AI Diagnostics'], data: ['complaints', 'profile', 'history', 'labs'] },
  { id: 'ai-orchestrator', path: '/ai-orchestrator', title: ['AI Orchestrator', 'AI Оркестратор', 'AI Orchestrator'], data: ['questions', 'complaints', 'history', 'labs', 'images'] },
];
/** The health data a service receives, in the Click catalogue or on the website. */
export const healthDataKinds = (serviceId: string): ClickHealthKind[] =>
  CLICK_SERVICE_DATA[serviceId] ?? WEB_ONLY_AI_SERVICES.find(item => item.id === serviceId)?.data ?? [];
/** Which consent a website AI page needs; null for a page that is not an AI service. */
export function aiConsentServiceId(pathname: string, catalogue: readonly { id: string; path: string }[]): string | null {
  const path = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  return [...catalogue, ...WEB_ONLY_AI_SERVICES].find(item => item.path === path)?.id ?? null;
}
export type ConsentChannel = 'click' | 'web';

export const CLICK_SUBJECT_LABEL: Record<ClickSubject, Tri> = {
  self: ['O‘zim uchun', 'Для себя', 'For myself'],
  child: ['Farzandim uchun', 'Для моего ребёнка', 'For my child'],
};
/** The statements a person ticks one by one; none is pre-ticked and all are required. */
export const CLICK_CONSENT_STATEMENTS = {
  adult: ['Men 18 yoshga to‘lganman.', 'Мне исполнилось 18 лет.', 'I am 18 years old or older.'],
  guardian: ['Men bu bolaning ota-onasi yoki qonuniy vakiliman.', 'Я являюсь родителем или законным представителем этого ребёнка.', 'I am this child’s parent or legal guardian.'],
  healthSelf: ['Men o‘z salomatligim haqidagi ma’lumotlarni qayta ishlashga roziman.', 'Я согласен(-на) на обработку данных о моём здоровье.', 'I consent to the processing of data about my health.'],
  healthChild: ['Men farzandimning salomatligi haqidagi ma’lumotlarni qayta ishlashga roziman.', 'Я согласен(-на) на обработку данных о здоровье моего ребёнка.', 'I consent to the processing of data about my child’s health.'],
} as const satisfies Record<string, Tri>;
export type ClickConsentStatement = keyof typeof CLICK_CONSENT_STATEMENTS;
export const clickConsentStatements = (subject: ClickSubject): ClickConsentStatement[] =>
  subject === 'child' ? ['adult', 'guardian', 'healthChild'] : ['adult', 'healthSelf'];
/** Consent counts only when every statement for the chosen person is ticked. */
export const clickConsentReady = (subject: ClickSubject, ticked: readonly string[]) => clickConsentStatements(subject).every(item => ticked.includes(item));

/** The full text a person agrees to; it is stored word for word as the electronic consent record. */
export function clickConsentText(serviceId: string, serviceName: string, subject: ClickSubject, index: 0 | 1 | 2, channel: ConsentChannel = 'click') {
  const t = (...item: Tri) => item[index];
  const company = [CLICK_COMPANY.name, CLICK_COMPANY.nameRu, CLICK_COMPANY.nameEn][index];
  return [
    t('Salomatlik haqidagi ma’lumotlarni qayta ishlashga rozilik', 'Согласие на обработку данных о здоровье', 'Consent to the processing of health data'),
    `${t('Xizmat', 'Сервис', 'Service')}: ${serviceName} (${channel === 'click' ? 'Click × MED ALL MiniApp' : 'Med1.uz · MED ALL'})`,
    `${t('Kim uchun', 'Для кого', 'For whom')}: ${CLICK_SUBJECT_LABEL[subject][index]}`,
    ...clickConsentStatements(subject).map(item => `☑ ${CLICK_CONSENT_STATEMENTS[item][index]}`),
    `${t('Qayta ishlanadigan ma’lumotlar', 'Обрабатываемые данные', 'Data processed')}:`,
    ...healthDataKinds(serviceId).map(kind => `— ${CLICK_HEALTH_DATA[kind][index]}`),
    t('Maqsad: tanlangan AI xizmatida ma’lumot xarakteridagi xulosa tayyorlash va uni hisobimda saqlash.', 'Цель: подготовка информационного заключения в выбранном AI-сервисе и его сохранение в моём аккаунте.', 'Purpose: preparing an informational conclusion in the chosen AI service and keeping it in my account.'),
    `${t('Operator', 'Оператор', 'Operator')}: ${company}, ${t('STIR', 'ИНН', 'TIN')} ${CLICK_COMPANY.tin}`,
    channel === 'click'
      ? t('Rozilikni istalgan vaqtda MiniApp’ning «Tibbiy ma’lumotlar» bo‘limida qaytarib olishim mumkin.', 'Я могу отозвать согласие в любое время в разделе «Медицинские данные» MiniApp.', 'I can withdraw this consent at any time in the “Medical data” section of the MiniApp.')
      : t('Rozilikni istalgan vaqtda med1.uz/health-data sahifasidagi «Mening roziliklarim» bo‘limida qaytarib olishim mumkin.', 'Я могу отозвать согласие в любое время в разделе «Мои согласия» на странице med1.uz/health-data.', 'I can withdraw this consent at any time under “My consents” on the med1.uz/health-data page.'),
  ].join('\n');
}

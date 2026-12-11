/** Validated screening questionnaires (PHQ-9, GAD-7, FINDRISC). Screening only, not a diagnosis. */
export type Option = { label: string; points: number };
export type Question = { text: string; options: Option[] };
export type Band = { max: number; label: string; advice: string; tone: "good" | "warn" | "bad" };
export type HealthTest = { id: string; title: string; subtitle: string; minutes: number; questions: Question[]; bands: Band[] };

const freq: Option[] = [
  { label: "Umuman yo‘q", points: 0 }, { label: "Bir necha kun", points: 1 },
  { label: "Kunlarning yarmidan ko‘pi", points: 2 }, { label: "Deyarli har kuni", points: 3 },
];
const f = (t: string): Question => ({ text: t, options: freq });

export const HEALTH_TESTS: HealthTest[] = [
  {
    id: "phq9", title: "Kayfiyat (PHQ-9)", subtitle: "Depressiya belgilari skriningi", minutes: 3,
    questions: [
      "Ishlarga qiziqish yoki zavqning kamayishi", "Tushkunlik, umidsizlik hissi", "Uxlashda qiyinchilik yoki ortiqcha uxlash",
      "Charchoq yoki kuchsizlik", "Ishtahaning pasayishi yoki ortiqcha ovqatlanish", "O‘zingizdan norozilik, o‘zingizni muvaffaqiyatsiz his qilish",
      "Diqqatni jamlashda qiyinchilik", "Juda sekin harakat/gapirish yoki aksincha bezovtalik", "O‘zingizga zarar yetkazish yoki o‘lim haqidagi fikrlar",
    ].map(f),
    bands: [
      { max: 4, label: "Minimal", advice: "Belgilar deyarli yo‘q.", tone: "good" },
      { max: 9, label: "Yengil", advice: "Kuzatib boring, 2 haftadan keyin qayta tekshiring.", tone: "warn" },
      { max: 14, label: "O‘rtacha", advice: "Psixolog yoki shifokor bilan maslahatlashing.", tone: "warn" },
      { max: 27, label: "Og‘ir", advice: "Tez orada mutaxassisga murojaat qiling.", tone: "bad" },
    ],
  },
  {
    id: "gad7", title: "Xavotir (GAD-7)", subtitle: "Umumiy xavotir skriningi", minutes: 2,
    questions: [
      "Asabiylik, xavotir yoki tahlika", "Xavotirni to‘xtata olmaslik", "Turli narsalar haqida ortiqcha xavotirlanish",
      "Bo‘shasha olmaslik", "Joyida o‘tira olmaydigan darajada bezovtalik", "Tez achchiqlanish yoki jahldorlik", "Nimadir yomon bo‘ladigandek qo‘rquv",
    ].map(f),
    bands: [
      { max: 4, label: "Minimal", advice: "Xavotir belgilari past.", tone: "good" },
      { max: 9, label: "Yengil", advice: "Dam olish va uyquga e’tibor bering.", tone: "warn" },
      { max: 14, label: "O‘rtacha", advice: "Mutaxassis maslahati foydali bo‘ladi.", tone: "warn" },
      { max: 21, label: "Og‘ir", advice: "Psixiatr yoki psixologga murojaat qiling.", tone: "bad" },
    ],
  },
  {
    id: "findrisc", title: "Diabet xavfi (FINDRISC)", subtitle: "10 yillik 2-tur diabet xavfi", minutes: 2,
    questions: [
      { text: "Yoshingiz", options: [{ label: "45 dan kichik", points: 0 }, { label: "45–54", points: 2 }, { label: "55–64", points: 3 }, { label: "64 dan katta", points: 4 }] },
      { text: "Tana massasi indeksi (TMI)", options: [{ label: "25 dan kam", points: 0 }, { label: "25–30", points: 1 }, { label: "30 dan ko‘p", points: 3 }] },
      { text: "Bel aylanasi (erkak / ayol)", options: [{ label: "94 sm dan kam / 80 sm dan kam", points: 0 }, { label: "94–102 / 80–88 sm", points: 3 }, { label: "102 dan ko‘p / 88 dan ko‘p", points: 4 }] },
      { text: "Har kuni kamida 30 daqiqa jismoniy faollik", options: [{ label: "Ha", points: 0 }, { label: "Yo‘q", points: 2 }] },
      { text: "Har kuni sabzavot yoki meva yeysizmi?", options: [{ label: "Har kuni", points: 0 }, { label: "Har kuni emas", points: 1 }] },
      { text: "Bosim uchun dori ichganmisiz?", options: [{ label: "Yo‘q", points: 0 }, { label: "Ha", points: 2 }] },
      { text: "Qonda qand yuqori chiqqanmi?", options: [{ label: "Yo‘q", points: 0 }, { label: "Ha", points: 5 }] },
      { text: "Qarindoshlarda diabet bormi?", options: [{ label: "Yo‘q", points: 0 }, { label: "Uzoq qarindoshda", points: 3 }, { label: "Ota-ona, aka-uka, farzandda", points: 5 }] },
    ],
    bands: [
      { max: 6, label: "Past xavf", advice: "Taxminan 100 kishidan 1 tasida.", tone: "good" },
      { max: 11, label: "Biroz yuqori", advice: "Taxminan 25 kishidan 1 tasida.", tone: "warn" },
      { max: 14, label: "O‘rtacha", advice: "Taxminan 6 kishidan 1 tasida. Qand tahlili tavsiya etiladi.", tone: "warn" },
      { max: 20, label: "Yuqori", advice: "Taxminan 3 kishidan 1 tasida. Shifokorga uchrashing.", tone: "bad" },
      { max: 26, label: "Juda yuqori", advice: "Taxminan 2 kishidan 1 tasida. Endokrinologga murojaat qiling.", tone: "bad" },
    ],
  },
];

export function scoreTest(test: HealthTest, answers: number[]): { score: number; band: Band } {
  const score = answers.reduce((s, idx, q) => s + (test.questions[q]?.options[idx]?.points ?? 0), 0);
  const band = test.bands.find((b) => score <= b.max) ?? test.bands[test.bands.length - 1];
  return { score, band };
}
/** PHQ-9 item 9 > 0 must always surface a safety message. */
export const needsSafetyNotice = (test: HealthTest, answers: number[]) => test.id === "phq9" && (answers[8] ?? 0) > 0;

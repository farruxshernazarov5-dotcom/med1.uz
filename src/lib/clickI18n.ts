import { useCallback } from 'react';
import { useLanguage } from '@/hooks/useLanguage';

export type ClickLang = 'uz' | 'ru' | 'en';
/** Shell copy lives next to its markup as (uz, ru, en) triples, so a screen can never miss a language. */
export function useClickTr() {
  const { lang, setLanguage } = useLanguage();
  const tr = useCallback((uz: string, ru: string, en: string) => (lang === 'ru' ? ru : lang === 'en' ? en : uz), [lang]);
  const index = lang === 'ru' ? 1 : lang === 'en' ? 2 : 0;
  const locale = lang === 'ru' ? 'ru-RU' : lang === 'en' ? 'en-GB' : 'uz-UZ';
  const money = useCallback((value: number) => `${Number(value).toLocaleString('ru-RU')} ${lang === 'ru' ? 'сум' : lang === 'en' ? 'UZS' : 'so‘m'}`, [lang]);
  return { tr, lang: lang as ClickLang, index, locale, money, setLanguage };
}

/** Russian and English names of the catalogue services; Uzbek comes from the shared catalogue. */
export const CLICK_SERVICE_TEXT: Record<string, { ru: [string, string]; en: [string, string] }> = {
  'symptom-checker': { ru: ['Проверка симптомов', 'Оценка риска по признакам'], en: ['Symptom checker', 'Assess risk from your symptoms'] },
  'ai-doctor-chat': { ru: ['Чат с AI-врачом', 'Быстрые ответы на медицинские вопросы'], en: ['AI doctor chat', 'Quick answers to medical questions'] },
  'ai-report-analysis': { ru: ['Анализ лабораторных результатов', 'Чтение бланка анализа по фото'], en: ['Lab analysis OCR', 'Read a lab sheet from a photo'] },
  'ai-health-risk': { ru: ['Риск для здоровья', 'Расчёт личных факторов риска'], en: ['Health risk', 'Calculate personal risk factors'] },
  'ai-radiology': { ru: ['Радиология AI', 'Рентген, МРТ и КТ снимки'], en: ['Radiology AI', 'X-ray, MRI and CT images'] },
  'ai-health-assistant': { ru: ['Ассистент здоровья', 'Помощь по здоровью на каждый день'], en: ['Health assistant', 'Everyday health support'] },
  'ai-pregnancy': { ru: ['Беременность AI', 'Помощь в период беременности'], en: ['Pregnancy AI', 'Support during pregnancy'] },
  'ai-baby-care': { ru: ['Уход за ребёнком AI', 'Здоровье ребёнка и уход'], en: ['Baby care AI', 'Child health and care'] },
  'ai-cosmetology': { ru: ['Косметология AI', 'Состояние кожи и советы по уходу'], en: ['Cosmetology AI', 'Skin condition and care advice'] },
  'ai-dietolog': { ru: ['AI Диетолог', 'План питания и рекомендации'], en: ['AI Dietitian', 'Meal plan and advice'] },
  'ai-psixolog': { ru: ['AI Психолог', 'Беседа о душевном состоянии'], en: ['AI Psychologist', 'A talk about how you feel'] },
  'ai-farmatsevt': { ru: ['AI Фармацевт', 'Лекарства и их взаимодействие'], en: ['AI Pharmacist', 'Medicines and interactions'] },
  'ai-fitness': { ru: ['AI Фитнес', 'Личный план тренировок'], en: ['AI Fitness', 'Personal workout plan'] },
  'ai-vital-signs': { ru: ['Витальные показатели', 'Пульс, давление и SpO₂'], en: ['Vital signs', 'Pulse, pressure and SpO₂'] },
  'radiology-pulmonology': { ru: ['Пульмонология', 'Рентген грудной клетки + КТ'], en: ['Pulmonology', 'Chest X-ray + CT'] },
  'radiology-brain': { ru: ['Головной мозг', 'МРТ / КТ · ASPECTS'], en: ['Brain', 'MRI / CT · ASPECTS'] },
  'radiology-bone': { ru: ['Кости и скелет', 'AO/OTA · переломы'], en: ['Bone & skeleton', 'AO/OTA · Fracture'] },
  'radiology-chest-ct': { ru: ['КТ грудной клетки', 'HRCT · Lung-RADS'], en: ['Chest CT', 'HRCT · Lung-RADS'] },
  'radiology-mammography': { ru: ['Маммография', 'BI-RADS 0–6'], en: ['Mammography', 'BI-RADS 0–6'] },
  'radiology-abdomen': { ru: ['Брюшная полость', 'LI-RADS · Abdomen'], en: ['Abdomen', 'LI-RADS · Abdomen'] },
  'radiology-spine': { ru: ['Позвоночник', 'Pfirrmann · МРТ'], en: ['Spine', 'Pfirrmann · MRI'] },
  'ai-oncology': { ru: ['AI Онкология', 'Помощь при онкологических состояниях'], en: ['AI Oncology', 'Support with oncology conditions'] },
  'ai-diabetes': { ru: ['AI Сахарный диабет', 'Контроль глюкозы и диабета'], en: ['AI Diabetes', 'Glucose and diabetes control'] },
};
/** [title, description] of a catalogue service in the given language. */
export function clickServiceText(service: { id: string; title: string; description: string }, lang: ClickLang): [string, string] {
  return lang === 'uz' ? [service.title, service.description] : CLICK_SERVICE_TEXT[service.id]?.[lang] ?? [service.title, service.description];
}

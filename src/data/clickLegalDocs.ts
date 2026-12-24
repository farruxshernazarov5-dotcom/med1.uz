import type { ClickLegalDoc } from '@/lib/clickShell';

/** Legal documents written for the Click MiniApp only; the website keeps its own versioned documents. */
export const CLICK_COMPANY = {
  name: '«MED-ALL AI SYSTEM» MChJ', nameRu: 'ООО «MED-ALL AI SYSTEM»', nameEn: 'MED-ALL AI SYSTEM LLC',
  tin: '312972027', city: ['Samarqand, O‘zbekiston', 'Самарканд, Узбекистан', 'Samarkand, Uzbekistan'],
  phone: '+998 99 214 41 03', email: 'info@med1.uz', site: 'med1.uz',
} as const;
export const CLICK_LEGAL_EDITION = ['2026-yil 24-dekabr tahriri', 'Редакция от 24 декабря 2026 года', 'Edition of 24 December 2026'] as const;

export type ClickLegalSection = { heading: string; paragraphs: string[] };
export type ClickLegalLang = 'uz' | 'ru' | 'en';
/** A standard typed page: 1 800 characters including spaces. */
export const CLICK_LEGAL_PAGE_CHARS = 1800;

/** Each document is a text file per language: "## " starts a section, every other non-empty line is a paragraph. */
export function parseClickLegal(raw: string): { sections: ClickLegalSection[]; pages: number } {
  const sections: ClickLegalSection[] = [];
  for (const line of raw.split('\n').map(item => item.trim()).filter(Boolean)) {
    if (line.startsWith('## ')) sections.push({ heading: line.slice(3), paragraphs: [] });
    else if (sections.length) sections[sections.length - 1].paragraphs.push(line);
  }
  return { sections, pages: Math.ceil(raw.length / CLICK_LEGAL_PAGE_CHARS) };
}

const files = import.meta.glob('./clickLegal/*.md', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>;
/** Loads one document in one language on demand, so the long texts never weigh on MiniApp startup. */
export async function loadClickLegal(doc: ClickLegalDoc, lang: ClickLegalLang) {
  const load = files[`./clickLegal/${doc}.${lang}.md`];
  if (!load) throw new Error(`Missing legal document ${doc}.${lang}`);
  return parseClickLegal(await load());
}

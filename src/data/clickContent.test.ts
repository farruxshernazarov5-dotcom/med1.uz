import { describe, expect, it } from 'vitest';
import { CLICK_FAQ, CLICK_FAQ_CATEGORIES } from './clickFaq';
import { CLICK_LEGAL_PAGE_CHARS, parseClickLegal } from './clickLegalDocs';
import { CLICK_LEGAL_DOCS } from '@/lib/clickShell';
import { CLICK_SERVICE_TEXT } from '@/lib/clickI18n';
import { MOBILE_AI_SERVICES } from './mobileAiCatalog';

const legalFiles = import.meta.glob('./clickLegal/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const legal = (id: string, lang: string) => legalFiles[`./clickLegal/${id}.${lang}.md`] ?? '';

describe('Click MiniApp content', () => {
  it('has more than 40 questions, each answered in uz, ru and en and filed under a filter category', () => {
    expect(CLICK_FAQ.length).toBeGreaterThan(40);
    const categories = CLICK_FAQ_CATEGORIES.map(item => item.id);
    for (const item of CLICK_FAQ) {
      expect(categories).toContain(item.cat);
      expect(item.text).toHaveLength(3);
      for (const [question, answer] of item.text) { expect(question.trim()).not.toBe(''); expect(answer.trim()).not.toBe(''); }
    }
    for (const id of categories) expect(CLICK_FAQ.some(item => item.cat === id)).toBe(true);
  });
  it('has every legal document in three languages, each at least 20 standard pages, with the same sections', () => {
    for (const { id, title, note } of CLICK_LEGAL_DOCS) {
      expect(title).toHaveLength(3); expect(note).toHaveLength(3);
      const sections = parseClickLegal(legal(id, 'uz')).sections.length;
      expect(sections).toBeGreaterThan(0);
      for (const lang of ['uz', 'ru', 'en']) {
        const doc = parseClickLegal(legal(id, lang));
        expect(legal(id, lang).length, `${id}.${lang}`).toBeGreaterThanOrEqual(20 * CLICK_LEGAL_PAGE_CHARS);
        expect(doc.sections, `${id}.${lang}`).toHaveLength(sections);
        for (const section of doc.sections) expect(section.paragraphs.length, `${id}.${lang} ${section.heading}`).toBeGreaterThan(0);
      }
    }
  });
  it('states the Click Med Coin prices in the rules', () => {
    for (const lang of ['uz', 'ru', 'en']) {
      const text = legal('coins', lang).replace(/[\s,]/g, '');
      for (const price of ['18000', '69000', '139000']) expect(text).toContain(price);
    }
  });
  it('names every catalogue service in Russian and English', () => {
    for (const service of MOBILE_AI_SERVICES) expect(CLICK_SERVICE_TEXT[service.id]).toBeDefined();
  });
});

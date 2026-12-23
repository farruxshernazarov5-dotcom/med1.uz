import type { NewsItem } from "@/data/news";

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];

/** "2026-12-17" → "17-dekabr, 2026"; anything else is returned unchanged. */
export const formatNewsDate = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m || +m[2] < 1 || +m[2] > 12) return iso;
  return `${+m[3]}-${MONTHS[+m[2] - 1]}, ${m[1]}`;
};

const isLinkLine = (p: string) => /^To‘liq maqola:/.test(p);
/** A "## " line is a section heading inside an article body. */
export const headingOf = (p: string) => (p.startsWith("## ") ? p.slice(3).trim() : null);
const isProse = (p: string) => !isLinkLine(p) && headingOf(p) === null;

/** Whole minutes needed to read the item at ~180 words a minute, never below 1. */
export const readingMinutes = (item: NewsItem) => {
  const text = [item.summary, ...item.content.filter(isProse), ...(item.features ?? []).map((f) => `${f.title} ${f.text}`), ...(item.steps ?? []), ...(item.faq ?? []).flat()].join(" ");
  return Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 180));
};

/** Newest first; items of the same day keep their catalogue order. */
export const sortNewsByDate = (items: NewsItem[]) =>
  items.map((item, i) => ({ item, i })).sort((a, b) => b.item.date.localeCompare(a.item.date) || a.i - b.i).map((x) => x.item);

/** Opening sentences of the first paragraphs — a quick summary made only of the item's own text. */
export const newsTakeaways = (item: NewsItem, max = 3) => {
  const body = item.content.filter(isProse);
  if (body.length < 3) return [];
  return body.slice(0, max)
    .map((p) => {
      const sentences = p.split(/(?<=[.!?])\s+(?=[A-ZА-ЯЎҚҒҲ“‘'"])/).map((x) => x.trim());
      // The sentence after a rhetorical opening question leans on it, so the paragraph's closing statement is used instead.
      return sentences[0].endsWith("?") ? sentences[sentences.length - 1] : sentences[0];
    })
    .filter((sentence) => sentence.length > 0 && sentence.length <= 220);
};

/** A paragraph that carries a direct quotation, e.g. `Professor X ta'kidlashicha: '...'`. */
export const isQuoteParagraph = (p: string) => /:\s*['"“«‘][^'"”»’]{20,}/.test(p);

import { MOBILE_AI_SERVICES } from '@/data/mobileAiCatalog';

export const CLICK_TEST_SERVICE = { id: 'click-test', title: 'Click sinov to‘lovi', amount: 1000, currency: 'UZS' } as const;
/** MiniApp-specific documents; `title` and `note` are [uz, ru, en]. */
export const CLICK_LEGAL_DOCS = [
  { id: 'terms', title: ['Foydalanuvchi shartnomasi', 'Пользовательское соглашение', 'User agreement'], note: ['Ommaviy oferta va xizmat shartlari', 'Публичная оферта и условия сервиса', 'Public offer and service terms'] },
  { id: 'privacy', title: ['Maxfiylik siyosati', 'Политика конфиденциальности', 'Privacy policy'], note: ['Shaxsiy ma’lumotlar qanday himoyalanadi', 'Как защищаются персональные данные', 'How personal data is protected'] },
  { id: 'disclaimer', title: ['Tibbiy ogohlantirish', 'Медицинское предупреждение', 'Medical disclaimer'], note: ['AI tavsiyalari chegaralari', 'Границы рекомендаций AI', 'Limits of AI advice'] },
  { id: 'payments', title: ['To‘lov va pulni qaytarish', 'Оплата и возврат', 'Payment and refunds'], note: ['Click to‘lovi va qaytarish tartibi', 'Оплата через Click и порядок возврата', 'Click payment and the refund procedure'] },
  { id: 'coins', title: ['Med Coin qoidalari', 'Правила Med Coin', 'Med Coin rules'], note: ['Paketlar, narxlar va amal qilish muddati', 'Пакеты, цены и срок действия', 'Packages, prices and validity'] },
] as const;
export type ClickLegalDoc = typeof CLICK_LEGAL_DOCS[number]['id'];

/** Route matching is case-insensitive, so the namespace check must be too. */
export const isClickPath = (pathname: string) => /^\/+click(\/|$)/i.test(pathname);

/** Only catalogue IDs and fixed shell screens can be chosen; no website or external destination. */
export function clickShellScreen(rawPath: string) {
  const path = rawPath.replace(/\/+$/, '');
  if (path === '') return { kind: 'catalog' } as const;
  if (path === 'help' || path === 'test' || path === 'refund' || path === 'appointments' || path === 'profile' || path === 'coins' || path === 'results' || path === 'data') return { kind: path } as const;
  if (path === 'legal') return { kind: 'legal', doc: null } as const;
  const doc = CLICK_LEGAL_DOCS.find(item => path === `legal/${item.id}`);
  if (doc) return { kind: 'legal', doc: doc.id } as const;
  const match = /^ai\/([a-z0-9-]+)$/.exec(path);
  const service = match && MOBILE_AI_SERVICES.find(item => item.id === match[1]);
  return service ? { kind: 'service', service } as const : { kind: 'unknown' } as const;
}

const SHELL_ALIASES: Record<string, string> = {
  '/': '/click', '/ai-services': '/click', '/auth': '/click',
  '/terms': '/click/legal/terms', '/privacy': '/click/legal/privacy', '/disclaimer': '/click/legal/disclaimer', '/legal': '/click/legal',
  '/health-data': '/click/data', '/mobile-profile': '/click/profile', '/mobile-appointments': '/click/appointments',
  '/ai-subscription': '/click/coins', '/ai-payment': '/click/coins', '/pricing': '/click/coins',
};

/** Where a website path requested from inside the shell opens; null means it is not offered in Click. */
export function clickShellTarget(pathname: string): string | null {
  if (isClickPath(pathname)) return pathname;
  const path = pathname.replace(/\/+$/, '') || '/';
  const service = MOBILE_AI_SERVICES.find(item => item.path === path);
  return service ? `/click/ai/${service.id}` : SHELL_ALIASES[path] ?? null;
}

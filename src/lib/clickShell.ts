import { MOBILE_AI_SERVICES } from '@/data/mobileAiCatalog';

export const CLICK_TEST_SERVICE = { id: 'click-test', title: 'Click sinov xizmati', amount: 1000, currency: 'UZS' } as const;

/** Only catalogue IDs can choose a screen; no website or external destination. */
export function clickShellScreen(path: string) {
  if (path === '') return { kind: 'catalog' } as const;
  if (path === 'help') return { kind: 'help' } as const;
  if (path === 'test') return { kind: 'test' } as const;
  const match = /^ai\/([a-z0-9-]+)$/.exec(path);
  const service = match && MOBILE_AI_SERVICES.find(item => item.id === match[1]);
  return service ? { kind: 'service', service } as const : { kind: 'unknown' } as const;
}
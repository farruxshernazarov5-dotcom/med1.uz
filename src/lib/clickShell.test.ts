import { describe, expect, it } from 'vitest';
import { CLICK_TEST_SERVICE, clickShellScreen, clickShellTarget, isClickPath } from './clickShell';
import { MOBILE_AI_SERVICES } from '@/data/mobileAiCatalog';

describe('Click shell screens', () => {
  it('opens only catalogue services and fixed shell screens', () => {
    expect(clickShellScreen('').kind).toBe('catalog');
    for (const kind of ['help', 'test', 'refund', 'appointments', 'profile', 'coins', 'results', 'data'] as const) expect(clickShellScreen(kind).kind).toBe(kind);
    expect(clickShellScreen('legal')).toEqual({ kind: 'legal', doc: null });
    for (const doc of ['terms', 'privacy', 'disclaimer', 'payments', 'coins'] as const) expect(clickShellScreen(`legal/${doc}`)).toEqual({ kind: 'legal', doc });
    expect(clickShellScreen('ai/ai-doctor-chat')).toMatchObject({ kind: 'service', service: { id: 'ai-doctor-chat' } });
  });
  it('rejects website, external and unknown paths', () => {
    for (const path of ['ai/unknown', 'legal/other', 'https://example.com', '../auth', 'ai/ai-doctor-chat/extra']) expect(clickShellScreen(path).kind).toBe('unknown');
  });
  it('keeps the test service at 1 000 so‘m', () => {
    expect(CLICK_TEST_SERVICE).toMatchObject({ amount: 1000, currency: 'UZS' });
  });
});

describe('Click shell containment', () => {
  it('recognises the namespace regardless of case or trailing slash', () => {
    for (const path of ['/click', '/click/', '/Click', '/CLICK/ai/x', '//click']) expect(isClickPath(path)).toBe(true);
    for (const path of ['/', '/clicker', '/ai-doctor-chat', '/admin/partners/click']) expect(isClickPath(path)).toBe(false);
  });
  it('opens every catalogue service inside the shell', () => {
    for (const service of MOBILE_AI_SERVICES) expect(clickShellTarget(service.path)).toBe(`/click/ai/${service.id}`);
  });
  it('maps account and legal pages into the shell and refuses the rest of the website', () => {
    expect(clickShellTarget('/mobile-profile')).toBe('/click/profile');
    expect(clickShellTarget('/mobile-appointments')).toBe('/click/appointments');
    expect(clickShellTarget('/terms')).toBe('/click/legal/terms');
    expect(clickShellTarget('/auth')).toBe('/click');
    for (const path of ['/ai-subscription', '/ai-payment', '/pricing']) expect(clickShellTarget(path)).toBe('/click/coins');
    for (const path of ['/doctors', '/news', '/dashboard/patient', '/admin', '/med1-top']) expect(clickShellTarget(path)).toBeNull();
  });
});

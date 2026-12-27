import { describe, expect, it } from 'vitest';
import { MOBILE_AI_SERVICES } from './mobileAiCatalog';
import { CLICK_CONSENT_STATEMENTS, CLICK_HEALTH_DATA, CLICK_SERVICE_DATA, clickConsentReady, clickConsentText } from './clickHealthData';

describe('Click health-data consent', () => {
  it('lists the processed data of every catalogue service in uz, ru and en', () => {
    for (const { id } of MOBILE_AI_SERVICES) {
      expect(CLICK_SERVICE_DATA[id]?.length, id).toBeGreaterThan(0);
      for (const kind of CLICK_SERVICE_DATA[id]) for (const text of CLICK_HEALTH_DATA[kind]) expect(text.trim()).not.toBe('');
    }
  });
  it('keeps the separate health-data sentence Click asked for', () => {
    expect(CLICK_CONSENT_STATEMENTS.healthSelf[0]).toBe('Men o‘z salomatligim haqidagi ma’lumotlarni qayta ishlashga roziman.');
  });
  it('needs adulthood and the health consent for oneself', () => {
    expect(clickConsentReady('self', [])).toBe(false);
    expect(clickConsentReady('self', ['adult'])).toBe(false);
    expect(clickConsentReady('self', ['healthSelf'])).toBe(false);
    expect(clickConsentReady('self', ['adult', 'healthSelf'])).toBe(true);
  });
  it('lets only an adult parent or guardian consent for a child', () => {
    expect(clickConsentReady('child', ['adult', 'healthChild'])).toBe(false);
    expect(clickConsentReady('child', ['guardian', 'healthChild'])).toBe(false);
    expect(clickConsentReady('child', ['adult', 'guardian', 'healthSelf'])).toBe(false);
    expect(clickConsentReady('child', ['adult', 'guardian', 'healthChild'])).toBe(true);
  });
  it('writes the person, the statements and the data into the stored consent text', () => {
    const text = clickConsentText('ai-baby-care', 'Bola parvarishi AI', 'child', 0);
    expect(text).toContain('Farzandim uchun');
    expect(text).toContain(CLICK_CONSENT_STATEMENTS.guardian[0]);
    expect(text).toContain(CLICK_HEALTH_DATA.child[0]);
    expect(clickConsentText('ai-radiology', 'Radiologiya AI', 'self', 1)).toContain(CLICK_CONSENT_STATEMENTS.healthSelf[1]);
  });
});

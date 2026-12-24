import { describe, expect, it } from 'vitest';
import { CLICK_TEST_SERVICE, clickShellScreen } from './clickShell';

describe('closed Click first-stage shell', () => {
  it('opens a catalogue service without resolving its website path', () => {
    const screen = clickShellScreen('ai/ai-doctor-chat');
    expect(screen.kind).toBe('service');
    if (screen.kind === 'service') expect(screen.service.id).toBe('ai-doctor-chat');
  });
  it.each(['profile', 'appointments', 'auth', 'https://example.com', '//evil', 'ai/unknown', 'ai/../auth'])('rejects an out-of-scope destination %s', path => {
    expect(clickShellScreen(path).kind).toBe('unknown');
  });
  it('keeps the agreed test service at 1 000 so‘m', () => {
    expect(CLICK_TEST_SERVICE.amount).toBe(1000);
    expect(CLICK_TEST_SERVICE.currency).toBe('UZS');
  });
});
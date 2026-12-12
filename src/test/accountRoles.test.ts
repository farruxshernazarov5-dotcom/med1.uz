import { describe, it, expect } from 'vitest';
import { availableRoles, canOpenRole, phoneLoginOutcome } from '@/lib/accountRoles';
describe('multi-role login rules', () => {
  it('retains every assigned role and keeps admin as the default', () => {
    expect(availableRoles([{ role: 'diagnostics' }, { role: 'admin' }, { role: 'patient' }, { role: 'admin' }])).toEqual(['admin', 'diagnostics', 'patient']);
  });
  it('allows another assigned cabinet but not an unassigned professional role', () => {
    expect(canOpenRole(['patient', 'diagnostics'], 'diagnostics')).toBe(true);
    expect(canOpenRole(['patient'], 'doctor')).toBe(false);
  });
  it('keeps legacy accounts without roles on their own patient cabinet, without redirect loops', () => {
    expect(canOpenRole([], 'patient')).toBe(true); expect(canOpenRole([], 'admin')).toBe(false);
  });
  it('preserves the existing admin cabinet access', () => expect(canOpenRole(['admin', 'diagnostics'], 'clinic')).toBe(true));
  it('chooses a cabinet after verified multi-account login', () => expect(phoneLoginOutcome({ requires_selection: true, choices: [{}], selection_token: 'signed' })).toBe('choose'));
  it('logs in a single resolved account', () => expect(phoneLoginOutcome({ has_account: true, hashed_token: 'token' })).toBe('login'));
  it('never automatically registers on missing accounts or failed resolution', () => {
    expect(phoneLoginOutcome({ has_account: false })).toBe('stay');
    expect(phoneLoginOutcome({ has_account: true })).toBe('stay');
    expect(phoneLoginOutcome({ error: 'query failed' })).toBe('error');
  });
});

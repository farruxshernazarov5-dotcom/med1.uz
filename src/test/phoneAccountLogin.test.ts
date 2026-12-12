import { webcrypto } from 'node:crypto';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { signLoginGrant, verifyLoginGrant, choiceAllowed, loadLoginChoices, selectAccountLogin } from '../../supabase/functions/_shared/phoneAccountLogin';
beforeAll(() => vi.stubGlobal('crypto', webcrypto));
const grant = { phone: '+998901234567', channel: 'telegram', stamp: '2026-12-12T00:00:00Z', exp: Date.now() + 300000, choices: ['one:patient', 'two:admin', 'two:diagnostics'] };
describe('verified phone account selection', () => {
  it('validates a signed grant and rejects tampering, expiry and cross-channel use', async () => {
    const token = await signLoginGrant(grant, 'test-only-secret');
    expect(await verifyLoginGrant(token, 'test-only-secret', 'telegram')).toEqual(grant);
    expect(await verifyLoginGrant(token, 'wrong-secret', 'telegram')).toBeNull();
    expect(await verifyLoginGrant(token, 'test-only-secret', 'sms')).toBeNull();
    expect(await verifyLoginGrant(token, 'test-only-secret', 'telegram', grant.exp)).toBeNull();
    expect(await verifyLoginGrant(token + 'x', 'test-only-secret', 'telegram')).toBeNull();
  });
  it('cannot select another user or an unassigned role', () => {
    expect(choiceAllowed(grant, { user_id: 'two', role: 'diagnostics', full_name: '' })).toBe(true);
    expect(choiceAllowed(grant, { user_id: 'one', role: 'admin', full_name: '' })).toBe(false);
    expect(choiceAllowed(grant, { user_id: 'foreign', role: 'patient', full_name: '' })).toBe(false);
  });
  it('resolves two phone accounts and every assigned role, without maybeSingle', async () => {
    const rows = { profiles: [{ user_id: 'one', full_name: 'First' }, { user_id: 'two', full_name: 'Second' }], user_roles: [{ user_id: 'one', role: 'patient' }, { user_id: 'two', role: 'admin' }, { user_id: 'two', role: 'diagnostics' }] };
    const db = { from: (table: string) => ({ select: () => ({ eq: () => ({ order: async () => ({ data: rows[table] }) }), in: async () => ({ data: rows[table] }) }) }) };
    expect(await loadLoginChoices(db, grant.phone)).toEqual([{ user_id: 'one', full_name: 'First', role: 'patient' }, { user_id: 'two', full_name: 'Second', role: 'admin' }, { user_id: 'two', full_name: 'Second', role: 'diagnostics' }]);
  });
  it('refuses lookup errors rather than reporting no account', async () => {
    const db = { from: () => ({ select: () => ({ eq: () => ({ order: async () => ({ error: { message: 'failure' } }) }) }) }) };
    await expect(loadLoginChoices(db, grant.phone)).rejects.toThrow('Hisoblarni');
  });
  it('rejects unsigned selection before accessing private records', async () => {
    const from = vi.fn();
    expect(await selectAccountLogin({ from }, { selection_token: 'forged', user_id: 'one', role: 'admin' }, 'telegram', 'test-only-secret')).toHaveProperty('error');
    expect(from).not.toHaveBeenCalled();
  });
  it('consumes a selection once and rechecks current phone membership and roles', async () => {
    let stamp = grant.stamp;
    let role = 'patient';
    let filterStamp = '';
    let nextStamp = '';
    const issue = vi.fn(async () => ({ data: { properties: { hashed_token: 'test-only-link' } } }));
    const db = {
      from: (table: string) => ({
        select: () => ({
          eq: () => ({ order: async () => ({ data: [{ user_id: 'one', full_name: 'First' }] }) }),
          in: async () => ({ data: [{ user_id: 'one', role }] }),
        }),
        update: (value: { updated_at: string }) => {
          nextStamp = value.updated_at;
          const chain = {
            eq: (column: string, value: string) => { if (column === 'updated_at') filterStamp = value; return chain; },
            select: () => ({ maybeSingle: async () => {
              if (filterStamp !== stamp) return { data: null };
              stamp = nextStamp; return { data: { phone: grant.phone } };
            } }),
          };
          return chain;
        },
      }),
      auth: { admin: { getUserById: async () => ({ data: { user: { email: 'test@example.com' } } }), generateLink: issue } },
    };
    const selection_token = await signLoginGrant(grant, 'test-only-secret');
    const body = { selection_token, user_id: 'one', role: 'patient' };
    expect(await selectAccountLogin(db, body, 'telegram', 'test-only-secret')).toHaveProperty('selected_role', 'patient');
    expect(await selectAccountLogin(db, body, 'telegram', 'test-only-secret')).toHaveProperty('error');
    expect(issue).toHaveBeenCalledTimes(1);
    role = 'clinic';
    expect(await selectAccountLogin(db, body, 'telegram', 'test-only-secret')).toHaveProperty('error', 'Bu kabinetga kirishga ruxsat yo‘q.');
    expect(issue).toHaveBeenCalledTimes(1);
  });

});

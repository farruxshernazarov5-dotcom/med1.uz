import { describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({
  rpc: vi.fn(), getSession: vi.fn(), handlers: {} as Record<string, Function>,
  permissions: 'granted', register: vi.fn(),
}));
vi.mock('./nativeApp', () => ({ isNativeApp: () => true }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: m.rpc, auth: { getSession: m.getSession } } }));
vi.mock('./voiceNotify', () => ({ voiceNotifyOn: () => false, getVoiceId: () => 'kore' }));
vi.mock('@capacitor/push-notifications', () => ({ PushNotifications: {
  checkPermissions: async () => ({ receive: m.permissions }),
  requestPermissions: async () => ({ receive: m.permissions }), createChannel: vi.fn(),
  addListener: async (name: string, cb: Function) => { m.handlers[name] = cb; return { remove: vi.fn() }; },
  register: m.register,
} }));
describe('Native push registration', () => {
  it('reports denied permissions and reclaims the token after a failed write/account change', async () => {
    const { initNativePush, getNativePushStatus } = await import('./nativePush');
    m.permissions = 'denied';
    await initNativePush();
    expect(getNativePushStatus()).toBe('denied');
    expect(m.register).not.toHaveBeenCalled();
    m.permissions = 'granted';
    m.getSession.mockResolvedValue({ data: { session: { user: { id: 'first-account' } } } });
    m.rpc.mockResolvedValue({ error: null });
    await initNativePush();
    m.rpc.mockResolvedValueOnce({ error: new Error('offline') });
    await m.handlers.registration({ value: 'test-device-token' });
    expect(getNativePushStatus()).toBe('failed');
    m.getSession.mockResolvedValue({ data: { session: { user: { id: 'second-account' } } } });
    await initNativePush();
    expect(getNativePushStatus()).toBe('ready');
    expect(m.rpc.mock.calls.filter(([name]) => name === 'claim_push_token')).toHaveLength(2);
    expect(m.register).toHaveBeenCalledTimes(1);
  });
});

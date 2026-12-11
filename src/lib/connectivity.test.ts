import { afterEach, describe, expect, it, vi } from 'vitest';
const native = vi.hoisted(() => ({ enabled: false, connected: true }));
vi.mock('./nativeApp', () => ({ isNativeApp: () => native.enabled, PUBLIC_SITE: 'https://med1.uz' }));
vi.mock('@capacitor/network', () => ({ Network: { getStatus: async () => ({ connected: native.connected }) } }));
import { checkInternetConnection } from './connectivity';
afterEach(() => { vi.unstubAllGlobals(); native.enabled = false; native.connected = true; });
describe('Internet verification', () => {
  it('treats a 401 from a sign-in protected preview host as online', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('Unauthorized', { status: 401 })));
    expect(await checkInternetConnection()).toBe(true);
  });
  it('probes public med1.uz with no-cors in the app and accepts an opaque reply', async () => {
    native.enabled = true;
    const fetcher = vi.fn().mockResolvedValue({ type: 'opaque', ok: false } as Response);
    vi.stubGlobal('fetch', fetcher);
    expect(await checkInternetConnection()).toBe(true);
    expect(fetcher.mock.calls[0][0]).toMatch(/^https:\/\/med1\.uz\/robots.txt\?/);
    expect(fetcher.mock.calls[0][1]).toMatchObject({ mode: 'no-cors' });
  });
  it('falls back to a second host when med1.uz does not answer', async () => {
    native.enabled = true;
    const fetcher = vi.fn().mockRejectedValueOnce(new TypeError('timeout')).mockResolvedValueOnce({ type: 'opaque' } as Response);
    vi.stubGlobal('fetch', fetcher);
    expect(await checkInternetConnection()).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it('does not report connected when Android says the connection is down', async () => {
    native.enabled = true; native.connected = false;
    const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
    expect(await checkInternetConnection()).toBe(false);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('reports offline only when every probe fails at network level', async () => {
    native.enabled = true;
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    expect(await checkInternetConnection()).toBe(false);
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
const native = vi.hoisted(() => ({ enabled: false, connected: true }));
vi.mock('./nativeApp', () => ({ isNativeApp: () => native.enabled, PUBLIC_SITE: 'https://med1.uz' }));
vi.mock('@capacitor/network', () => ({ Network: { getStatus: async () => ({ connected: native.connected }) } }));
import { checkInternetConnection } from './connectivity';
afterEach(() => { vi.unstubAllGlobals(); native.enabled = false; native.connected = true; });
describe('Internet verification', () => {
  it('rejects a locally served HTML file instead of claiming internet works', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>bundled app</html>')));
    expect(await checkInternetConnection()).toBe(false);
  });
  it('uses public HTTPS on Android and accepts the real robots response', async () => {
    native.enabled = true;
    const fetcher = vi.fn().mockResolvedValue(new Response('User-agent: *\nDisallow:'));
    vi.stubGlobal('fetch', fetcher);
    expect(await checkInternetConnection()).toBe(true);
    expect(fetcher.mock.calls[0][0]).toMatch(/^https:\/\/med1\.uz\/robots.txt\?/);
  });
  it('does not report connected when Android says the connection is down', async () => {
    native.enabled = true; native.connected = false;
    const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
    expect(await checkInternetConnection()).toBe(false);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('rejects HTTP failure even with a robots response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('User-agent: *', { status: 503 })));
    expect(await checkInternetConnection()).toBe(false);
  });
  it('accepts an opaque reply on Android when the public site sends no CORS headers', async () => {
    native.enabled = true;
    const opaque = { type: 'opaque', ok: false } as Response;
    const fetcher = vi.fn().mockRejectedValueOnce(new TypeError('CORS')).mockResolvedValueOnce(opaque);
    vi.stubGlobal('fetch', fetcher);
    expect(await checkInternetConnection()).toBe(true);
    expect(fetcher.mock.calls[1][1]).toMatchObject({ mode: 'no-cors' });
  });
  it('stays offline on Android when even the opaque probe fails', async () => {
    native.enabled = true;
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    expect(await checkInternetConnection()).toBe(false);
  });
});

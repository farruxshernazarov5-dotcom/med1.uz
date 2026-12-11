import { isNativeApp, PUBLIC_SITE } from './nativeApp';

const PROBE_TIMEOUT_MS = 8000;
/** Backup host so one slow or blocked server never makes the whole app look offline. */
const BACKUP_PROBE = 'https://www.gstatic.com/generate_204';

/** Any HTTP reply (even 401/404/503, or an opaque no-cors reply) proves the network reached a server. */
async function reachable(url: string, init: RequestInit): Promise<boolean> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  try {
    await fetch(url, { cache: 'no-store', ...init, signal: controller.signal });
    return true;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Only a network-level failure counts as offline. In the app the page itself is a bundled
 * localhost file, so we probe public HTTPS hosts with no-cors (med1.uz sends no CORS headers).
 * On the website the same origin is probed; preview hosts answer 401 without cookies, which
 * still proves the connection works.
 */
export async function checkInternetConnection(): Promise<boolean> {
  if (!navigator.onLine) return false;
  const stamp = `connection=${Date.now()}`;
  if (isNativeApp()) {
    try {
      const { Network } = await import('@capacitor/network');
      if (!(await Network.getStatus()).connected) return false;
    } catch { /* The HTTPS probe remains authoritative on older builds. */ }
    const init: RequestInit = { mode: 'no-cors', credentials: 'omit' };
    if (await reachable(`${PUBLIC_SITE}/robots.txt?${stamp}`, init)) return true;
    return reachable(`${BACKUP_PROBE}?${stamp}`, init);
  }
  if (await reachable(`${window.location.origin}/robots.txt?${stamp}`, { credentials: 'same-origin' })) return true;
  return reachable(`${BACKUP_PROBE}?${stamp}`, { mode: 'no-cors', credentials: 'omit' });
}

import { isNativeApp, PUBLIC_SITE } from './nativeApp';

/** A bundled localhost file proves nothing about internet access. */
export async function checkInternetConnection(): Promise<boolean> {
  if (!navigator.onLine) return false;
  if (isNativeApp()) {
    try {
      const { Network } = await import('@capacitor/network');
      if (!(await Network.getStatus()).connected) return false;
    } catch { /* The HTTPS probe remains authoritative on older builds. */ }
  }
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);
  try {
    const origin = isNativeApp() ? PUBLIC_SITE : window.location.origin;
    const response = await fetch(`${origin}/robots.txt?connection=${Date.now()}`, {
      cache: 'no-store', credentials: 'omit', signal: controller.signal,
    });
    return response.ok && /user-agent\s*:/i.test(await response.text());
  } catch { return false; }
  finally { window.clearTimeout(timer); }
}

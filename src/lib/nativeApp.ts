/**
 * Native mobile (Capacitor) helpers.
 * Every function degrades gracefully in the browser — no native plugin is
 * required for the web build to keep working.
 */

import { deepLinkPath } from "./deepLinks";
import { clickMiniAppCheckoutUrl, installClickMiniApp, type ClickIssuedCheckout } from "./clickMiniApp";

let cachedNative: boolean | null = null;

export function isNativeApp(): boolean {
  if (cachedNative !== null) return cachedNative;
  if (typeof window === "undefined") return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  cachedNative = Boolean(cap?.isNativePlatform?.());
  return cachedNative;
}

/** Public website used in links that leave the device (referrals, payment returns, emails). */
export const PUBLIC_SITE = "https://med1.uz";

/**
 * Origin for shareable or externally-opened links. Inside the phone app the
 * page origin is `https://localhost`, and in the editor it is a preview host,
 * so both are replaced with the real website.
 */
export function publicOrigin(): string {
  if (typeof window === "undefined" || isNativeApp()) return PUBLIC_SITE;
  const { origin, hostname } = window.location;
  if (hostname === "localhost" || hostname === "127.0.0.1" || hostname.endsWith(".lovableproject.com") || hostname.startsWith("id-preview--")) return PUBLIC_SITE;
  return origin;
}

export function nativePlatform(): "ios" | "android" | "web" {
  if (typeof window === "undefined") return "web";
  const cap = (window as unknown as { Capacitor?: { getPlatform?: () => string } }).Capacitor;
  const p = cap?.getPlatform?.();
  return p === "ios" || p === "android" ? p : "web";
}

/** Light tap feedback; silently ignored on the web. */
export async function hapticTap(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    const { Haptics, ImpactStyle } = await import("@capacitor/haptics");
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    /* ignore */
  }
}

/** Configure status bar + keyboard behaviour once at startup. */
export async function initNativeChrome(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    const { StatusBar, Style } = await import("@capacitor/status-bar");
    await StatusBar.setStyle({ style: Style.Light });
    if (nativePlatform() === "android") {
      await StatusBar.setBackgroundColor({ color: "#ffffff" });
      await StatusBar.setOverlaysWebView({ overlay: false });
    }
  } catch {
    /* ignore */
  }
  try {
    const { Keyboard, KeyboardResize } = await import("@capacitor/keyboard");
    await Keyboard.setResizeMode({ mode: KeyboardResize.Native });
  } catch {
    /* ignore */
  }
}

/**
 * Hardware back button: close any open overlay first, then go back in history,
 * and only exit the app from the home screen.
 */
export async function registerBackButton(onBack: () => boolean): Promise<() => void> {
  if (!isNativeApp()) return () => {};
  try {
    const { App } = await import("@capacitor/app");
    const handle = await App.addListener("backButton", () => {
      const handled = onBack();
      if (!handled) App.exitApp();
    });
    return () => {
      void handle.remove();
    };
  } catch {
    return () => {};
  }
}

/** Custom scheme registered in AndroidManifest/Info.plist for the Google sign-in hand-off. */
export const NATIVE_AUTH_SCHEME = "uz.medall.app";

/** Receive med1.uz and custom-scheme links while the native app is already open. */
export async function registerDeepLinks(onPath: (path: string) => void, onAuth?: (url: string) => void): Promise<() => void> {
  if (!isNativeApp()) return () => {};
  try {
    const { App } = await import("@capacitor/app");
    const handle = await App.addListener("appUrlOpen", ({ url }) => {
      // Sign-in hand-off: never routed through history (it carries session tokens).
      if (url.startsWith(`${NATIVE_AUTH_SCHEME}://app-auth`)) { onAuth?.(url); return; }
      const path = deepLinkPath(url);
      if (path) onPath(path);
    });
    return () => { void handle.remove(); };
  } catch {
    return () => {};
  }
}

let launchLinkChecked = false;
/** The link (for example a home screen widget tap) that cold-started the app, read once. */
export async function consumeLaunchDeepLink(): Promise<string | null> {
  if (launchLinkChecked || !isNativeApp()) return null;
  launchLinkChecked = true;
  try {
    const { App } = await import("@capacitor/app");
    const url = (await App.getLaunchUrl())?.url;
    return url && !url.startsWith(`${NATIVE_AUTH_SCHEME}://app-auth`) ? deepLinkPath(url) : null;
  } catch {
    return null;
  }
}

/** Subscribe to connectivity changes (native + browser fallback). */
export function watchNetwork(cb: (online: boolean) => void): () => void {
  if (typeof window === "undefined") return () => {};

  let disposed = false;
  let revision = 0;
  const verify = async () => {
    const current = ++revision;
    const { checkInternetConnection } = await import('./connectivity');
    const online = await checkInternetConnection();
    if (!disposed && current === revision) cb(online);
  };
  const onOnline = () => void verify();
  const onOffline = () => { revision++; if (!disposed) cb(false); };
  const onVisible = () => { if (document.visibilityState === 'visible') void verify(); };
  window.addEventListener('online', onOnline);
  window.addEventListener('offline', onOffline);
  document.addEventListener('visibilitychange', onVisible);
  void verify();
  const timer = isNativeApp() ? window.setInterval(() => {
    if (document.visibilityState === 'visible') void verify();
  }, 30000) : undefined;
  let removeNative: (() => void) | undefined;
  if (isNativeApp()) void (async () => {
    try {
      const { Network } = await import('@capacitor/network');
      const handle = await Network.addListener('networkStatusChange', s => {
        if (!s.connected) onOffline(); else void verify();
      });
      if (disposed) void handle.remove();
      else removeNative = () => void handle.remove();
    } catch { /* Browser events and HTTPS probe still work. */ }
  })();
  return () => {
    disposed = true;
    revision++;
    window.removeEventListener('online', onOnline);
    window.removeEventListener('offline', onOffline);
    document.removeEventListener('visibilitychange', onVisible);
    if (timer !== undefined) window.clearInterval(timer);
    removeNative?.();
  };
}

/**
 * Opens a Click/Payme checkout. In the phone app it opens inside the app
 * (an in-app browser sheet over Med ALL) and calls `onClosed` when the user
 * returns, so balances can refresh. On the website it navigates normally.
 */
export async function openCheckout(url: string, onClosed?: () => void, issued?: ClickIssuedCheckout): Promise<void> {
  if (!/^https:\/\//i.test(url)) throw new Error("Noto‘g‘ri to‘lov havolasi");
  await installClickMiniApp();
  url = clickMiniAppCheckoutUrl(url, issued);
  if (!isNativeApp()) {
    window.location.href = url;
    return;
  }
  try {
    const { Browser } = await import("@capacitor/browser");
    const handle = await Browser.addListener("browserFinished", () => {
      void handle.remove();
      window.dispatchEvent(new CustomEvent("med1:checkout-closed"));
      onClosed?.();
    });
    (await import("./resumeHome")).beginExternalFlow();
    await Browser.open({ url, presentationStyle: "popover", toolbarColor: "#0A2540" });
  } catch {
    window.location.href = url;
  }
}

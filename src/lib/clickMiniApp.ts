/** Official contract: https://one-platform.click.uz/merchant-docs/reference#sdk */
export interface ClickInitResult {
  sdkVersion: string;
  platform: "ios" | "android" | "unknown";
  capabilities: Record<string, boolean>;
  context: {
    theme: string;
    locale: string;
    safeArea: { top: number; right: number; bottom: number; left: number };
  };
}

interface ClickSDK {
  init(): Promise<ClickInitResult>;
  ready(): Promise<void>;
  close?(): void;
  context?: ClickInitResult["context"] | null;
}

type ClickWindow = Window & {
  ClickSDK?: ClickSDK;
  ClickSDKAndroid?: { postMessage(message: string): void };
  webkit?: { messageHandlers?: { ClickSDK?: { postMessage(message: unknown): void } } };
};

export type ClickMiniAppState = {
  active: boolean;
  theme?: "light" | "dark";
  platform?: ClickInitResult["platform"];
};

let state: ClickMiniAppState = { active: false };
let initialization: Promise<void> | undefined;
let readiness: Promise<void> | undefined;
const listeners = new Set<() => void>();

export const getClickMiniAppState = () => state;
export function subscribeClickMiniApp(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function meta(name: string): string {
  return document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)?.content.trim() ?? "";
}

/** Request headers are NOT readable by a static SPA. Hosting must inject these
 * meta values per request (see docs/CLICK_MINIAPP.md); never persist or log them.
 * This session is not a Med1 login and must be verified server-side before use. */
export function getClickWebSession(): string | null {
  const value = meta("click-web-session");
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value : null;
}

export type ClickEntry = { token: string | null; theme?: "light" | "dark"; problem: "expired" | "unconfigured" | "error" | null };
let entry: ClickEntry | undefined;
/** Reads the one-time handoff that `click-miniapp-entry` puts in the URL fragment and removes it
 * from the address at once; the token is single-use and is never stored or logged. */
export function consumeClickEntry(): ClickEntry {
  if (entry) return entry;
  const params = new URLSearchParams(window.location.hash.slice(1));
  const token = params.get("ct") ?? "";
  const theme = params.get("theme");
  const problem = params.get("click");
  entry = {
    token: /^[A-Za-z0-9_-]{20,200}$/.test(token) ? token : null,
    theme: theme === "light" || theme === "dark" ? theme : undefined,
    problem: problem === "expired" || problem === "unconfigured" || problem === "error" ? problem : null,
  };
  if (params.has("ct") || params.has("theme") || params.has("click")) {
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  }
  return entry;
}

export function installClickMiniApp(): Promise<void> {
  if (initialization) return initialization;
  const host = window as ClickWindow;
  const sdk = host.ClickSDK;
  // The CDN publishes ClickSDK even in ordinary browsers. Check the native
  // transports used by SDK 1.0.2, not just the global or a user-supplied URL flag.
  const hasBridge = typeof host.ClickSDKAndroid?.postMessage === "function"
    || typeof host.webkit?.messageHandlers?.ClickSDK?.postMessage === "function";
  if (!sdk || !hasBridge) return Promise.resolve();
  initialization = (async () => {
    try {
      const info = await sdk.init();
      const theme = info.context?.theme;
      const headerTheme = meta("click-accept-theme");
      state = {
        active: true,
        platform: info.platform,
        theme: theme === "light" || theme === "dark" ? theme
          : headerTheme === "light" || headerTheme === "dark" ? headerTheme : undefined,
      };
      document.documentElement.classList.add("click-miniapp");
      listeners.forEach((listener) => listener());
    } catch {
      // Failed/unsupported host: the normal website and login remain usable.
      console.warn("Click MiniApp ulanishi mavjud emas");
    }
  })();
  return initialization;
}

/** Called after React's first committed screen, not before UI mounting. */
export async function readyClickMiniApp(): Promise<void> {
  await installClickMiniApp();
  const sdk = (window as ClickWindow).ClickSDK;
  if (!state.active || !sdk) return;
  if (!readiness) readiness = sdk.ready().catch(() => {
    console.warn("Click MiniApp tayyorlik signali yuborilmadi");
  });
  await readiness;
}

export function watchClickSDKLoad() {
  void installClickMiniApp();
  // Covers a deferred CDN load without polling or holding up React rendering.
  document.getElementById("click-miniapp-sdk")?.addEventListener("load", () => {
    void installClickMiniApp();
  }, { once: true });
}

/** Official SDK close is fire-and-forget; never call unrelated host bridges. */
export function returnToClick() {
  const sdk = (window as ClickWindow).ClickSDK;
  if (state.active && typeof sdk?.close === 'function') { sdk.close(); return; }
  window.location.assign('https://my.click.uz');
}

const MED1_HOSTS = new Set([
  "med1.uz",
  "www.med1.uz",
  "my.med1.uz",
  "ai.med1.uz",
  "clinic.med1.uz",
  "dental.med1.uz",
  "doctors.med1.uz",
  "help.med1.uz",
  "verify.med1.uz",
  "admin.med1.uz",
]);

/** Click docs require URL last, with nested encoding and transaction_id suffix. */
export function clickMiniAppReturnUrl(returnUrl: string, miniAppId?: string): string {
  const target = new URL(returnUrl);
  if (target.protocol !== "https:" || !MED1_HOSTS.has(target.hostname) || target.username || target.password || target.port) {
    throw new Error("Click MiniApp qaytish manzili Med1.uz bo‘lishi kerak");
  }
  target.hash = "";
  target.searchParams.delete("transaction_id");
  const separator = target.search ? "&" : "?";
  // Click does not add `mid` itself; without it the screen after payment is not tied to this MiniApp.
  const params = new URLSearchParams(miniAppId && /^[A-Za-z0-9_-]{1,64}$/.test(miniAppId) ? { mid: miniAppId } : {});
  for (const [key, value] of [["auth", "true"], ["hide_cross", "false"], ["show_header", "true"]]) params.set(key, value);
  return `https://my.click.uz/app/webView?${params}&url=${encodeURIComponent(`${target.href}${separator}transaction_id=`)}`;
}

/** What `click-create-invoice` returns for a `miniapp` invoice: the Service ID it signed the invoice with and the registered MiniApp ID. */
export type ClickIssuedCheckout = { serviceId?: string; miniAppId?: string };

/** Adapt only recognized, server-issued Click checkouts; Payme is unchanged.
 * The invoice must carry the dedicated MiniApp Service ID the server issued it with
 * (or the one hosting declares). Never substitute IDs or amounts in the browser. */
export function clickMiniAppCheckoutUrl(url: string, issued?: ClickIssuedCheckout): string {
  if (!state.active) return url;
  const checkout = new URL(url);
  if (checkout.origin !== "https://my.click.uz" || !/^\/services\/pay\/?$/.test(checkout.pathname)) return url;
  const serviceId = issued?.serviceId && /^\d+$/.test(issued.serviceId) ? issued.serviceId : meta("click-miniapp-service-id");
  if (!/^\d+$/.test(serviceId) || checkout.searchParams.get("service_id") !== serviceId) {
    throw new Error("Click MiniApp uchun alohida Service ID sozlanishi kerak");
  }
  const returnUrl = checkout.searchParams.get("return_url");
  if (!returnUrl) throw new Error("Click MiniApp qaytish manzili topilmadi");
  checkout.pathname = "/services/pay/";
  checkout.searchParams.set("return_url", clickMiniAppReturnUrl(returnUrl, issued?.miniAppId));
  return checkout.href;
}
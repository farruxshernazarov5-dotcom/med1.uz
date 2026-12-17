/** Screens the Android home screen widget may open (`med1://widget/<name>`). */
const WIDGET_ROUTES: Record<string, string> = {
  home: "/",
  meds: "/mobile-appointments?panel=reminders",
  visits: "/mobile-appointments?panel=upcoming",
  login: "/auth",
};

/**
 * Turns an incoming link into an in-app route, or null when the link is not ours.
 * Only med1.uz pages, `med1://<path>` and the fixed widget targets are accepted,
 * so outside input can never send the app to another site.
 */
export function deepLinkPath(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "med1:" && parsed.hostname === "widget") return WIDGET_ROUTES[parsed.pathname.replace(/^\//, "")] ?? "/";
    const allowedWebHost = parsed.protocol === "https:" && ["med1.uz", "www.med1.uz"].includes(parsed.hostname);
    const allowedScheme = parsed.protocol === "med1:";
    if (!allowedWebHost && !allowedScheme) return null;
    const path = allowedScheme ? `/${parsed.hostname}${parsed.pathname}` : parsed.pathname;
    return /^\/[A-Za-z0-9/_-]*$/.test(path) ? `${path}${parsed.search}${parsed.hash}` : null;
  } catch {
    return null;
  }
}

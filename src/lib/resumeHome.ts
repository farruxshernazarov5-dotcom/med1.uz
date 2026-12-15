/**
 * Decides whether returning to the app should open Home. Short absences and
 * flows the app itself started (payment, sign-in, camera, sharing) keep the
 * current screen so nothing the user was doing is lost.
 */
export const HOME_AFTER_MS = 20_000;
const FLOW_KEY = "med1_external_flow_at";
const FLOW_MAX_MS = 30 * 60_000;
/** Screens that must survive a trip to another app (codes, payments, partner entry). */
const KEEP_PREFIXES = ["/auth", "/app-bridge", "/click", "/reset-password", "/verify"];

/** Call right before the app opens a browser, another app or a system sheet. */
export const beginExternalFlow = () => { try { sessionStorage.setItem(FLOW_KEY, String(Date.now())); } catch { /* storage blocked */ } };
/** True once per started flow; the marker is cleared so the next plain return goes Home. */
export function consumeExternalFlow(now = Date.now()): boolean {
  try {
    const at = Number(sessionStorage.getItem(FLOW_KEY) ?? 0);
    sessionStorage.removeItem(FLOW_KEY);
    return !!at && now - at < FLOW_MAX_MS;
  } catch { return false; }
}

export type ResumeState = {
  path: string;
  awayMs: number;
  /** Camera/file picker, biometric prompt or an app-started browser is still in progress. */
  busy: boolean;
  /** A dialog is open or a form field holds unsent text. */
  editing: boolean;
  /** A notification tap or deep link chose the screen while the app was away. */
  explicitNavigation: boolean;
};

export function shouldReturnHome(s: ResumeState): boolean {
  if (s.path === "/" || s.busy || s.editing || s.explicitNavigation) return false;
  if (KEEP_PREFIXES.some((p) => s.path === p || s.path.startsWith(`${p}/`))) return false;
  return s.awayMs >= HOME_AFTER_MS;
}

/** Unsent text or an open dialog means the user was in the middle of something. */
export function hasUnsavedInput(doc: Document = document): boolean {
  if (doc.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]')) return true;
  // A message being written, or the field the user was typing in when they left.
  const fields = Array.from(doc.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("textarea"));
  const focused = doc.activeElement;
  if (focused instanceof HTMLInputElement && !["search", "checkbox", "radio", "button", "submit", "range", "file"].includes(focused.type)) fields.push(focused);
  return fields.some((el) => el.value.trim().length > 0);
}

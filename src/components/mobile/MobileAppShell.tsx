import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { CheckCircle2, WifiOff } from "lucide-react";
import MobileBottomNav from "./MobileBottomNav";
import { MobileAIHubSheet } from "./MobileAIHubSheet";
import { CriticalTriageSheet } from "./CriticalTriageSheet";
import { MobileOnboarding } from "./MobileOnboarding";
import { MobileHealthAlerts } from "./MobileHealthAlerts";
import { HealthAutoSync } from "./HealthAutoSync";
import { HomeWidgetSync } from "./HomeWidgetSync";
import { AppLockScreen } from "./AppLockScreen";
import { MobileSmartSearch } from "./MobileSmartSearch";
import { OfflineScreen } from "./OfflineScreen";
import { InterruptionSecurityGate } from "./InterruptionSecurityGate";
import { initGlobalScreenProtection } from "@/lib/secureScreen";
import { isExternalPickerOpen } from "@/lib/appLock";
import { isBiometricPromptActive } from "@/lib/nativeBiometric";
import { consumeExternalFlow, hasUnsavedInput, shouldReturnHome } from "@/lib/resumeHome";
import { registerNotificationTaps, lockNow, registerForegroundReminderSound } from "@/lib/nativeHealth";
import { consumeLaunchDeepLink, initNativeChrome, isNativeApp, registerBackButton, registerDeepLinks, watchNetwork } from "@/lib/nativeApp";
import { goBackSafe } from "@/lib/safeBack";
import { completeNativeOAuth, consumeLaunchAuthUrl } from "@/lib/nativeOAuth";

// A widget, link or notification tap may ask for the screen that was already open;
// the timestamp tells the return-to-Home rule that the user chose it.
let lastExplicitNavigation = 0;

/**
 * Mobile/native shell: safe-area padding, bottom navigation, hardware back
 * button handling and an offline notice. Purely additive — the desktop web
 * experience is unchanged.
 */
const MobileAppShell = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [online, setOnline] = useState(true);
  const [restored, setRestored] = useState(false);
  const [offlineDismissed, setOfflineDismissed] = useState(false);

  useEffect(() => {
    void initNativeChrome();
    void initGlobalScreenProtection();
    if (isNativeApp()) document.documentElement.classList.add("is-native-app");
    document.documentElement.classList.add("has-bottom-nav");
    return () => document.documentElement.classList.remove("has-bottom-nav");
  }, []);

  useEffect(() => {
    let initialized = false;
    return watchNetwork((nextOnline) => {
      setOnline((wasOnline) => {
        if (initialized && !wasOnline && nextOnline) {
          setRestored(true);
          window.setTimeout(() => setRestored(false), 3000);
        }
        initialized = true;
        if (!nextOnline) setOfflineDismissed(false);
        return nextOnline;
      });
    });
  }, []);

  useEffect(() => {
    let dispose = () => {};
    void registerBackButton(() => {
      // 1. Close any open overlay (dialog, sheet, drawer, popover).
      const overlay = document.querySelector('[data-state="open"][role="dialog"], [data-state="open"][role="alertdialog"]');
      if (overlay) {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        return true;
      }
      // 2. Go back inside the app (or to Home when there is no in-app history).
      if (window.location.pathname !== "/") {
        goBackSafe(navigate);
        return true;
      }
      // 3. On the home screen let the system exit the app.
      return false;
    }).then((d) => {
      dispose = d;
    });
    return () => dispose();
  }, [navigate]);

  useEffect(() => {
    let dispose = () => {};
    const finishAuth = async (url: string) => {
      const next = await completeNativeOAuth(url);
      if (next) navigate(next, { replace: true });
    };
    const open = (path: string) => { lastExplicitNavigation = Date.now(); navigate(path); };
    void registerDeepLinks(open, (url) => void finishAuth(url)).then((nextDispose) => { dispose = nextDispose; });
    // A home screen widget tap that started the app opens its section instead of Home.
    void consumeLaunchDeepLink().then((path) => { if (path && path !== "/") open(path); });
    void consumeLaunchAuthUrl().then((url) => { if (url) void finishAuth(url); });
    return () => dispose();
  }, [navigate]);

  useEffect(() => {
    let dispose = () => {};
    let disposeSound = () => {};
    void registerNotificationTaps((path) => { lastExplicitNavigation = Date.now(); navigate(path); }).then((d) => { dispose = d; });
    void registerForegroundReminderSound().then((d) => { disposeSound = d; });
    // Re-lock the medical card whenever the app goes to background.
    const onHide = () => { if (document.visibilityState === "hidden" && !isExternalPickerOpen()) lockNow(); };
    document.addEventListener("visibilitychange", onHide);
    return () => { dispose(); disposeSound(); document.removeEventListener("visibilitychange", onHide); };
  }, [navigate]);

  // A cold native launch starts at Home, and so does every later return to the
  // app. Deep links and notification taps still open their own screen, and a
  // payment, sign-in, camera or half-written message keeps the current one.
  useEffect(() => {
    if (!isNativeApp()) return;
    let disposed = false;
    let timer: number | undefined;
    let left: { at: number; path: string; busy: boolean; editing: boolean } | null = null;
    const removers: Array<() => void> = [];
    void import("@capacitor/app").then(async ({ App }) => {
      const pause = await App.addListener("pause", () => {
        left = { at: Date.now(), path: window.location.pathname, busy: isExternalPickerOpen() || isBiometricPromptActive(), editing: hasUnsavedInput() };
      });
      const resume = await App.addListener("resume", () => {
        const was = left;
        left = null;
        if (!was) return;
        const busy = consumeExternalFlow() || was.busy || isExternalPickerOpen() || isBiometricPromptActive();
        window.clearTimeout(timer);
        // Wait briefly so a notification tap or deep link can choose the screen first.
        timer = window.setTimeout(() => {
          const path = window.location.pathname;
          if (shouldReturnHome({ path, awayMs: Date.now() - was.at, busy, editing: was.editing, explicitNavigation: path !== was.path || lastExplicitNavigation >= was.at })) navigate("/", { replace: true });
        }, 600);
      });
      removers.push(() => void pause.remove(), () => void resume.remove());
      if (disposed) removers.forEach((remove) => remove());
    }).catch(() => { /* plugin missing in an old app build */ });
    return () => { disposed = true; window.clearTimeout(timer); removers.forEach((remove) => remove()); };
  }, [navigate]);

  // Scroll to top on route change — native apps never keep the old scroll.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location.pathname]);

  return (
    <>
      {!online && !offlineDismissed && (
        <OfflineScreen
          onContinueOffline={() => setOfflineDismissed(true)}
          onBackOnline={() => { setOnline(true); setRestored(true); window.setTimeout(() => setRestored(false), 3000); }}
        />
      )}
      {!online && offlineDismissed && (
        <div className="fixed top-0 inset-x-0 z-[60] flex items-center justify-center gap-2 bg-medical-orange px-3 py-1.5 text-xs font-medium text-primary-foreground app-safe-top">
          <WifiOff className="h-3.5 w-3.5" />
          Oflayn rejim — saqlangan ma’lumotlar ko‘rsatilmoqda
        </div>
      )}
      {restored && (
        <div className="fixed top-0 inset-x-0 z-[60] flex items-center justify-center gap-2 bg-medical-green px-3 py-1.5 text-xs font-medium text-primary-foreground app-safe-top" role="status">
          <CheckCircle2 className="h-3.5 w-3.5" /> Internet aloqasi tiklandi
        </div>
      )}
      <MobileAIHubSheet />
      <CriticalTriageSheet />
      <MobileOnboarding />
      <MobileHealthAlerts />
      <HealthAutoSync />
      <HomeWidgetSync />
      <AppLockScreen />
      <MobileSmartSearch />
      <InterruptionSecurityGate />
      <MobileBottomNav />
    </>
  );
};

export default MobileAppShell;

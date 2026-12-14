/**
 * Android FLAG_SECURE / iOS privacy protection. The native app has a global
 * holder, so leaving one sensitive screen never re-enables screenshots elsewhere.
 */
import { useEffect } from "react";
import { isNativeApp } from "./nativeApp";

let holders = 0;
let globalProtection = false;
let pending: Promise<void> = Promise.resolve();

function syncProtection() {
  pending = pending.then(async () => {
    if (!isNativeApp()) return;
    try {
      const { PrivacyScreen } = await import("@capacitor-community/privacy-screen");
      if (globalProtection || holders > 0) await PrivacyScreen.enable();
      else await PrivacyScreen.disable();
    } catch { /* plugin missing in an old APK */ }
  });
}

/** Called once by the native shell: screenshots stay blocked across the whole app. */
export async function initGlobalScreenProtection(): Promise<void> {
  if (!globalProtection) {
    globalProtection = true;
    syncProtection();
  }
  await pending;
}

export function useSecureScreen(active = true) {
  useEffect(() => {
    if (!active) return;
    holders += 1;
    syncProtection();
    return () => {
      holders = Math.max(0, holders - 1);
      syncProtection();
    };
  }, [active]);
}

import { isNativeApp } from "./nativeApp";

export function createInterruptionController(onPause: () => void, onResume: () => void) {
  let paused = false;
  return {
    pause() {
      if (paused) return;
      paused = true;
      onPause();
    },
    resume() {
      if (!paused) return;
      paused = false;
      onResume();
    },
  };
}

/** Phone/video calls and app switching pause the visible app without losing its route. */
export async function registerInterruptionSecurity(onPause: () => void, onResume: () => void): Promise<() => void> {
  if (!isNativeApp()) return () => {};
  const { App } = await import("@capacitor/app");
  const events = createInterruptionController(onPause, onResume);
  const handles = await Promise.all([
    App.addListener("pause", events.pause),
    App.addListener("resume", events.resume),
    App.addListener("appStateChange", ({ isActive }) => { if (isActive) events.resume(); else events.pause(); }),
  ]);
  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    for (const handle of handles) void handle.remove();
  };
}

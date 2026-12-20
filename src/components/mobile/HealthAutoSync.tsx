import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Capacitor } from "@capacitor/core";
import { useAuth } from "@/hooks/useAuth";
import { isAutoSyncOn, syncHealthData } from "@/lib/vitals/healthConnect";
const MIN_GAP = 30 * 60 * 1000;
const lastRun = new Map<string, number>();

/** Refresh on native launch and return; a failed import must not suppress the next retry. */
export const HealthAutoSync = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const userId = user?.id;
  useEffect(() => {
    if (!userId || !Capacitor.isNativePlatform()) return;
    let disposed = false;
    let remove: (() => Promise<void>) | undefined;
    const run = () => {
      if (disposed || !isAutoSyncOn() || Date.now() - (lastRun.get(userId) ?? 0) < MIN_GAP || document.visibilityState !== "visible") return;
      void syncHealthData(userId).then(r => {
        if (!r.failed.includes("sleep")) lastRun.set(userId, Date.now());
        if (r.imported && !disposed) {
          void qc.invalidateQueries({ queryKey: ["sleep-nights"] });
          void qc.invalidateQueries({ queryKey: ["home-health"] });
          void qc.invalidateQueries({ queryKey: ["home-sleep"] });
        }
      }).catch(() => { /* Retry on the next native return; the sleep page explains errors. */ });
    };
    run();
    document.addEventListener("visibilitychange", run);
    void import("@capacitor/app").then(async ({ App }) => {
      const handle = await App.addListener("appStateChange", ({ isActive }) => { if (isActive) run(); });
      if (disposed) await handle.remove(); else remove = () => handle.remove();
    });
    return () => { disposed = true; document.removeEventListener("visibilitychange", run); void remove?.(); };
  }, [userId, qc]);
  return null;
};

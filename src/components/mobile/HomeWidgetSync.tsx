import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { onWidgetRefreshRequest, refreshHomeWidget } from "@/lib/homeWidget";

const MIN_GAP = 5 * 60 * 1000;

/** Keeps the Android home screen widget in step with the account: on launch, on return and when reminders change. */
export const HomeWidgetSync = () => {
  const auth = useAuth();
  const userId = auth?.user?.id ?? null;
  const loading = auth?.loading ?? true;
  useEffect(() => {
    if (loading) return;
    let lastRun = 0;
    const run = (force: boolean) => {
      if (document.visibilityState !== "visible" || (!force && Date.now() - lastRun < MIN_GAP)) return;
      lastRun = Date.now();
      refreshHomeWidget(userId).catch(() => { /* offline — the widget keeps its last values */ });
    };
    const onVisible = () => run(false);
    run(true);
    document.addEventListener("visibilitychange", onVisible);
    const off = onWidgetRefreshRequest(() => run(true));
    return () => { document.removeEventListener("visibilitychange", onVisible); off(); };
  }, [userId, loading]);
  return null;
};

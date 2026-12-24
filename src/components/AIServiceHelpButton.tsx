import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { CircleHelp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MOBILE_AI_SERVICES_WITH_IMAGES } from "@/data/mobileServiceCatalog";
import { MobileServiceDetail } from "@/components/mobile/MobileServiceDetail";

const SEEN = "med1_ai_story_seen_v1";
const CLICK_SEEN = "med1_click_story_seen_v1";

/** Every Med AI service page gets a "?" that replays its 4-frame animated explainer; it auto-plays once per service. */
/** `header` is the Click shell variant: a title-bar button whose explainer opens at every screen width. */
const AIServiceHelpButton = ({ serviceId, header = false }: { serviceId?: string; header?: boolean } = {}) => {
  const seenKey = header ? CLICK_SEEN : SEEN;
  const { pathname } = useLocation();
  const service = MOBILE_AI_SERVICES_WITH_IMAGES.find((s) => (serviceId ? s.id === serviceId : s.path === pathname)) ?? null;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
    if (!service) return;
    try {
      const seen: string[] = JSON.parse(localStorage.getItem(seenKey) ?? "[]");
      if (!seen.includes(service.id)) {
        localStorage.setItem(seenKey, JSON.stringify([...seen, service.id]));
        const t = window.setTimeout(() => setOpen(true), 600);
        return () => window.clearTimeout(t);
      }
    } catch { /* storage blocked */ }
  }, [service?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!service) return null;
  return (
    <>
      {header ? <Button variant="ghost" size="icon" type="button" onClick={() => setOpen(true)} aria-label={`${service.title} haqida yordam`}><CircleHelp className="h-5 w-5" /></Button> : <Button
        size="icon"
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${service.title} haqida yordam`}
        className="fixed bottom-24 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg active:scale-95 lg:bottom-6"
      >
        <CircleHelp className="h-6 w-6" />
      </Button>}
      <MobileServiceDetail service={service} open={open} onOpenChange={setOpen} anyViewport={header} />
    </>
  );
};

export default AIServiceHelpButton;

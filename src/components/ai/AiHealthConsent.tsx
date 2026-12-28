import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ClickHealthConsent from '@/components/click/ClickHealthConsent';
import { MOBILE_AI_SERVICES } from '@/data/mobileAiCatalog';
import { aiConsentServiceId } from '@/data/clickHealthData';

const frame = (node: JSX.Element) => <div className="flex min-h-screen flex-col bg-background"><Header /><main className="flex-1">{node}</main><Footer /></div>;

/** Website AI pages open behind the same "who is it for" question and health-data consent as the Click MiniApp. */
export default function AiHealthConsent({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const serviceId = aiConsentServiceId(pathname, MOBILE_AI_SERVICES);
  if (!serviceId) return <>{children}</>;
  return <ClickHealthConsent key={serviceId} serviceId={serviceId} frame={frame}>{children}</ClickHealthConsent>;
}

import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

// The same pages the website serves; inside the shell they render without the website header and footer.
const pages: Record<string, LazyExoticComponent<ComponentType>> = {
  'symptom-checker': lazy(() => import('@/pages/SymptomCheckerPage')),
  'ai-doctor-chat': lazy(() => import('@/pages/AIDoctorChatPage')),
  'ai-report-analysis': lazy(() => import('@/pages/AIReportAnalysisPage')),
  'ai-health-risk': lazy(() => import('@/pages/AIHealthRiskPage')),
  'ai-radiology': lazy(() => import('@/pages/AIRadiologyPage')),
  'ai-health-assistant': lazy(() => import('@/pages/AIHealthAssistantPage')),
  'ai-pregnancy': lazy(() => import('@/pages/AIPregnancyPage')),
  'ai-baby-care': lazy(() => import('@/pages/AIBabyCarePage')),
  'ai-cosmetology': lazy(() => import('@/pages/AICosmetologyPage')),
  'ai-dietolog': lazy(() => import('@/pages/AIDietologPage')),
  'ai-psixolog': lazy(() => import('@/pages/AIPsixologPage')),
  'ai-farmatsevt': lazy(() => import('@/pages/AIFarmatsevtPage')),
  'ai-fitness': lazy(() => import('@/pages/AIFitnessPage')),
  'ai-vital-signs': lazy(() => import('@/pages/AIVitalSignsPage')),
  'radiology-pulmonology': lazy(() => import('@/pages/AIRadiologyPulmonologyPage')),
  'radiology-brain': lazy(() => import('@/pages/AIRadiologyBrainPage')),
  'radiology-bone': lazy(() => import('@/pages/AIRadiologyBonePage')),
  'radiology-chest-ct': lazy(() => import('@/pages/AIRadiologyChestCTPage')),
  'radiology-mammography': lazy(() => import('@/pages/AIRadiologyMammographyPage')),
  'radiology-abdomen': lazy(() => import('@/pages/AIRadiologyAbdomenPage')),
  'radiology-spine': lazy(() => import('@/pages/AIRadiologySpinePage')),
  'ai-oncology': lazy(() => import('@/pages/AIOncologyPage')),
  'ai-diabetes': lazy(() => import('@/pages/AIDiabetesPage')),
};
const AIServiceHelpButton = lazy(() => import('@/components/AIServiceHelpButton'));
/** Open to everyone on the website too; every other AI tool costs money per request and needs an account. */
const OPEN_SERVICES = new Set(['symptom-checker']);
export const CLICK_AI_PAGE_IDS = Object.keys(pages);

export const ShellLoader = () => <div role="status" aria-label="Yuklanmoqda" className="grid min-h-[50vh] place-items-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;

export default function ClickAiHost({ id, gate }: { id: string; gate: JSX.Element }) {
  const { user, loading } = useAuth();
  const Page = pages[id];
  if (!Page) return null;
  if (!user && !OPEN_SERVICES.has(id)) return loading ? <ShellLoader /> : gate;
  return <Suspense fallback={<ShellLoader />}>
    <Page />
    <AIServiceHelpButton serviceId={id} />
  </Suspense>;
}

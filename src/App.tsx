import { RequireAuthAI } from "@/components/auth/RequireAuthAI";
import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { CreditProvider } from "@/hooks/useCredits";
import ClickMiniAppThemeProvider, { ClickMiniAppReady } from "@/components/ClickMiniAppThemeProvider";
import ErrorBoundary from "@/components/ErrorBoundary";
import ServiceProcessing from "@/components/ServiceProcessing";
const PlatformStatusExperience = lazy(() => import("./components/PlatformStatusExperience"));
const Index = lazy(() => import("./pages/Index"));
import NotFound from "./pages/NotFound";

// Lazy-loaded pages for code splitting
const MedicinePage = lazy(() => import("./pages/MedicinePage"));
const HealthPage = lazy(() => import("./pages/HealthPage"));
const ClinicLinkPage = lazy(() => import("./pages/ClinicLinkPage"));
const DiseasesPage = lazy(() => import("./pages/DiseasesPage"));
const DiseaseDetailPage = lazy(() => import("./pages/DiseaseDetailPage"));
const ArticlesPage = lazy(() => import("./pages/ArticlesPage"));
const ArticleDetailPage = lazy(() => import("./pages/ArticleDetailPage"));
const CategoryArticlesPage = lazy(() => import("./pages/CategoryArticlesPage"));
const ClinicsPage = lazy(() => import("./pages/ClinicsPage"));
const ClinicDetailPage = lazy(() => import("./pages/ClinicDetailPage"));
const NewsDetailPage = lazy(() => import("./pages/NewsDetailPage"));
const UniversityPublicationsPage = lazy(() => import("./pages/UniversityPublicationsPage"));
const KamarovaPublicationsPage = lazy(() => import("./pages/KamarovaPublicationsPage"));
const PublicationVerificationPage = lazy(() => import("./pages/PublicationVerificationPage"));
const VitalReportVerifyPage = lazy(() => import("./pages/VitalReportVerifyPage"));
const MedTechPage = lazy(() => import("./pages/MedTechPage"));
const MedTechDetailPage = lazy(() => import("./pages/MedTechDetailPage"));
const NewsPage = lazy(() => import("./pages/NewsPage"));
const DiagnosticsPage = lazy(() => import("./pages/DiagnosticsPage"));
const PharmaciesPage = lazy(() => import("./pages/PharmaciesPage"));
const BloodBanksPage = lazy(() => import("./pages/BloodBanksPage"));
const MaternityPage = lazy(() => import("./pages/MaternityPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const ServicesPage = lazy(() => import("./pages/ServicesPage"));
const UserGuidePage = lazy(() => import("./pages/UserGuidePage"));
const SitemapPage = lazy(() => import("./pages/SitemapPage"));
const CosmetologyPage = lazy(() => import("./pages/CosmetologyPage"));
const DentalPage = lazy(() => import("./pages/DentalPage"));
const DentalDetailPage = lazy(() => import("./pages/DentalDetailPage"));
const TermDetailPage = lazy(() => import("./pages/TermDetailPage"));
const AuthPage = lazy(() => import("./pages/AuthPage"));
const LinkDevicePage = lazy(() => import("./pages/LinkDevicePage"));
const StaffCheckInPage = lazy(() => import("./pages/StaffCheckInPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const BookingPage = lazy(() => import("./pages/BookingPage"));
const ClinicRegistrationPage = lazy(() => import("./pages/ClinicRegistrationPage"));
const VendorRegistrationPage = lazy(() => import("./pages/VendorRegistrationPage"));
const DiagnosticsRegistrationPage = lazy(() => import("./pages/DiagnosticsRegistrationPage"));
const ForgotPasswordPage = lazy(() => import("./pages/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage"));
const SymptomCheckerPage = lazy(() => import("./pages/SymptomCheckerPage"));
const AIDoctorChatPage = lazy(() => import("./pages/AIDoctorChatPage"));
const AIReportAnalysisPage = lazy(() => import("./pages/AIReportAnalysisPage"));
const AIHealthRiskPage = lazy(() => import("./pages/AIHealthRiskPage"));
const AIServicesPage = lazy(() => import("./pages/AIServicesPage"));
const MaternityRegistrationPage = lazy(() => import("./pages/MaternityRegistrationPage"));
const CosmetologyRegistrationPage = lazy(() => import("./pages/CosmetologyRegistrationPage"));
const DoctorsPage = lazy(() => import("./pages/DoctorsPage"));
const DoctorProfilePage = lazy(() => import("./pages/DoctorProfilePage"));
const DoctorExternalDetailPage = lazy(() => import("./pages/DoctorExternalDetailPage"));
const DoctorRegistrationPage = lazy(() => import("./pages/DoctorRegistrationPage"));
const SmartSearchPage = lazy(() => import("./pages/SmartSearchPage"));
const AIDiagnostikaPage = lazy(() => import("./pages/AIDiagnostikaPage"));
const AIRadiologyPage = lazy(() => import("./pages/AIRadiologyPage"));
const AIHealthAssistantPage = lazy(() => import("./pages/AIHealthAssistantPage"));
const PartnershipPage = lazy(() => import("./pages/PartnershipPage"));
const ReportVerificationPage = lazy(() => import("./pages/ReportVerificationPage"));
const ContractVerifyPage = lazy(() => import("./pages/ContractVerifyPage"));
const PharmacyRegistrationPage = lazy(() => import("./pages/PharmacyRegistrationPage"));
const AIPregnancyPage = lazy(() => import("./pages/AIPregnancyPage"));
const AIBabyCarePage = lazy(() => import("./pages/AIBabyCarePage"));
const AICosmetologyPage = lazy(() => import("./pages/AICosmetologyPage"));
const PricingPage = lazy(() => import("./pages/PricingPage"));
const AIDietologPage = lazy(() => import("./pages/AIDietologPage"));
const AIPsixologPage = lazy(() => import("./pages/AIPsixologPage"));
const AIFarmatsevtPage = lazy(() => import("./pages/AIFarmatsevtPage"));
const AIFitnessPage = lazy(() => import("./pages/AIFitnessPage"));
const AISubscriptionPage = lazy(() => import("./pages/AISubscriptionPage"));
const AIPaymentPage = lazy(() => import("./pages/AIPaymentPage"));
const ContactPage = lazy(() => import("./pages/ContactPage"));
const AdminPage = lazy(() => import("./pages/AdminPage"));
const LegalRequestsPage = lazy(() => import("./pages/LegalRequestsPage"));
const AdminLegalPage = lazy(() => import("./pages/AdminLegalPage"));
const LegalCenterPage = lazy(() => import("./pages/LegalCenterPage"));
const PaymentSafetyPage = lazy(() => import("./pages/PaymentSafetyPage"));
const PaymentGuidePage = lazy(() => import("./pages/PaymentGuidePage"));
const AIVitalSignsPage = lazy(() => import("./pages/AIVitalSignsPage"));
const BloodDonorRegistrationPage = lazy(() => import("./pages/BloodDonorRegistrationPage"));
const DentalRegistrationPage = lazy(() => import("./pages/DentalRegistrationPage"));
const BloodBankRegistrationPage = lazy(() => import("./pages/BloodBankRegistrationPage"));
const PaymentSuccessPage = lazy(() => import("./pages/PaymentSuccessPage"));
const DiagnosticsBookingPage = lazy(() => import("./pages/DiagnosticsBookingPage"));
const DiagnosticsDetailPage = lazy(() => import("./pages/DiagnosticsDetailPage"));
const TermsPage = lazy(() => import("./pages/TermsPage"));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage"));
const HealthDataPage = lazy(() => import("./pages/HealthDataPage"));
const AiHealthConsent = lazy(() => import("./components/ai/AiHealthConsent"));
/** A website AI page: sign-in first, then who it is for and the separate health-data consent. */
const AiPage = ({ children }: { children: ReactNode }) => <RequireAuthAI><AiHealthConsent>{children}</AiHealthConsent></RequireAuthAI>;
const DisclaimerPage = lazy(() => import("./pages/DisclaimerPage"));
const SaasTermsPage = lazy(() => import("./pages/SaasTermsPage"));
const KnowledgePage = lazy(() => import("./pages/KnowledgePage"));
const KnowledgeArticlePage = lazy(() => import("./pages/KnowledgeArticlePage"));
const DevelopersPage = lazy(() => import("./pages/DevelopersPage"));
const PartnerDashboardPage = lazy(() => import("./pages/PartnerDashboardPage"));
const ReferralPage = lazy(() => import("./pages/ReferralPage"));
const ReferralTermsPage = lazy(() => import("./pages/ReferralTermsPage"));
const HambiPartnerAdminPage = lazy(() => import("./pages/admin/HambiPartnerAdminPage"));
const ClickPartnerAdminPage = lazy(() => import("./pages/admin/ClickPartnerAdminPage"));
const AIAnalyticsPage = lazy(() => import("./pages/admin/AIAnalyticsPage"));
const TelegramBotAdminPage = lazy(() => import("./pages/admin/TelegramBotAdminPage"));
const HambiDashboardPage = lazy(() => import("./pages/admin/HambiDashboardPage"));
const HambiReadinessPage = lazy(() => import("./pages/admin/HambiReadinessPage"));
const PaymentSandboxPage = lazy(() => import("./pages/admin/PaymentSandboxPage"));
const PaymeAdminPage = lazy(() => import("./pages/admin/PaymeAdminPage"));
const PaymeCashierPage = lazy(() => import("./pages/PaymeCashierPage"));
const MedCoinAdminPage = lazy(() => import("./pages/admin/MedCoinAdminPage"));
const TaxReportsPage = lazy(() => import("./pages/admin/TaxReportsPage"));
const ApiDocsPage = lazy(() => import("./pages/ApiDocsPage"));
const APICenterPage = lazy(() => import("./pages/admin/APICenterPage"));
const AIOncologyPage = lazy(() => import("./pages/AIOncologyPage"));
const AIDiabetesPage = lazy(() => import("./pages/AIDiabetesPage"));
const AIRadiologyPulmonologyPage = lazy(() => import("./pages/AIRadiologyPulmonologyPage"));
const AIRadiologyBrainPage = lazy(() => import("./pages/AIRadiologyBrainPage"));
const AIRadiologyBonePage = lazy(() => import("./pages/AIRadiologyBonePage"));
const AIRadiologyChestCTPage = lazy(() => import("./pages/AIRadiologyChestCTPage"));
const AIRadiologyMammographyPage = lazy(() => import("./pages/AIRadiologyMammographyPage"));
const AIRadiologyAbdomenPage = lazy(() => import("./pages/AIRadiologyAbdomenPage"));
const AIRadiologySpinePage = lazy(() => import("./pages/AIRadiologySpinePage"));
const AIOrchestratorPage = lazy(() => import("./pages/AIOrchestratorPage"));
const OAuthConsentPage = lazy(() => import("./pages/OAuthConsentPage"));
const TransparencyPage = lazy(() => import("./pages/TransparencyPage"));
const Med1TopPage = lazy(() => import("./pages/Med1TopPage"));
const Med1TopCreatePage = lazy(() => import("./pages/Med1TopCreatePage"));
const Med1TopGuidePage = lazy(() => import("./pages/Med1TopGuidePage"));
const Med1TopMyAdsPage = lazy(() => import("./pages/Med1TopMyAdsPage"));
const SponsorProfilePage = lazy(() => import("./pages/SponsorProfilePage"));
const MobileServicesPage = lazy(() => import("./pages/MobileServicesPage"));
const MobileAppointmentsPage = lazy(() => import("./pages/MobileAppointmentsPage"));
const MobileTipsPage = lazy(() => import("./pages/MobileTipsPage"));
const MobileProfilePage = lazy(() => import("./pages/MobileProfilePage"));
const MobileClassifiedsPage = lazy(() => import("./pages/MobileClassifiedsPage"));
const MobileHealthTestsPage = lazy(() => import("./pages/MobileHealthTestsPage"));
const MobileSleepPage = lazy(() => import("./pages/MobileSleepPage"));
const NutritionTodayPage = lazy(() => import("./pages/NutritionTodayPage"));
const NutritionDetailsPage = lazy(() => import("./pages/NutritionDetailsPage"));
const NutritionAddPage = lazy(() => import("./pages/NutritionAddPage"));
const DietTablePage = lazy(() => import("./pages/DietTablePage"));
const DietReviewPage = lazy(() => import("./pages/DietReviewPage"));
const WellnessResultsPage = lazy(() => import("./pages/WellnessResultsPage"));
const SportPlanPage = lazy(() => import("./pages/SportPlanPage"));
const WorkoutPage = lazy(() => import("./pages/WorkoutPage"));
const AppBridgePage = lazy(() => import("./pages/AppBridgePage"));
const ReelsPage = lazy(() => import('./pages/ReelsPage'));
const ClickMiniAppPage = lazy(() => import("./pages/ClickMiniAppPage"));

const FloatingAISearch = lazy(() => import("./components/FloatingAISearch"));
const FloatingDock = lazy(() => import("./components/FloatingDock"));
const SmartMatchPanel = lazy(() => import("./components/smart-match/SmartMatchPanel").then(m => ({ default: m.SmartMatchPanel })));
const GeoPromoProvider = lazy(() => import("./components/geo/GeoPromoProvider").then(m => ({ default: m.GeoPromoProvider })));
const HambiReturnButton = lazy(() => import("./components/partner/HambiReturnButton"));
import ClickExperience from "./components/partner/ClickExperience";
const NotificationVoiceListener = lazy(() => import('./components/NotificationVoiceListener'));
import CookieConsent from "./components/CookieConsent";
import ReferralCapture from "./components/referral/ReferralCapture";
const YandexAdsManager = lazy(() => import("./components/ads/YandexAdsManager"));
const AIDiagnosticsPanel = lazy(() => import("./components/AIDiagnosticsPanel"));
import SubdomainRouter from "./components/SubdomainRouter";
import { useSyncExternalStore, type ReactNode } from "react";
import { getAppLocked, subscribeAppLocked } from "./lib/appLock";
import { clickShellTarget, isClickPath } from "./lib/clickShell";
import { getClickShellMounted, subscribeClickShellMounted } from "./lib/clickShellContext";
import { getClickMiniAppState, openedByClick, subscribeClickMiniApp } from "./lib/clickMiniApp";
import { isNativeApp } from "./lib/nativeApp";

/** Keeps every screen unmounted while the app lock is shown, so private data is not loaded behind it. */
const AppLockGate = ({ children }: { children: ReactNode }) => {
  const locked = useSyncExternalStore(subscribeAppLocked, getAppLocked, () => false);
  const { pathname } = useLocation();
  return locked && !inClickSession(pathname) ? null : <>{children}</>;
};
const MobileAppShell = lazy(() => import("./components/mobile/MobileAppShell"));
const LaunchSplash = lazy(() => import("./components/mobile/LaunchSplash"));
const AIServiceHelpButton = lazy(() => import("./components/AIServiceHelpButton"));
const BusinessEdgeTab = lazy(() => import("./components/mobile/BusinessEdgeTab").then(m => ({ default: m.BusinessEdgeTab })));


const queryClient = new QueryClient();

// The Click entry owns its compact navigation; native onboarding is unrelated there.
// Once a visitor arrives through Click, every page in that session keeps Click's own menu and no ads.
const inClickSession = (pathname: string) => isClickPath(pathname) || (typeof sessionStorage !== "undefined" && sessionStorage.getItem("med1_click_entry") === "1");

/** The closed Click shell is on screen: by its address, or because the shell itself is mounted. */
const useClickShellOpen = () => {
  const { pathname } = useLocation();
  const shellMounted = useSyncExternalStore(subscribeClickShellMounted, getClickShellMounted, () => false);
  return shellMounted || isClickPath(pathname);
};
/** Inside the real Click app nothing but the shell may open: website addresses go to their shell screen. */
const ClickHostGuard = () => {
  const { pathname, search } = useLocation();
  const host = useSyncExternalStore(subscribeClickMiniApp, getClickMiniAppState, getClickMiniAppState);
  if (!(host.active || openedByClick()) || isClickPath(pathname)) return null;
  return <Navigate to={{ pathname: clickShellTarget(pathname) ?? "/click", search }} replace />;
};
const MobileShellOutsideClick = () => {
  const { pathname } = useLocation();
  const shellOpen = useClickShellOpen();
  return shellOpen || inClickSession(pathname) ? null : <Suspense fallback={null}><MobileAppShell /></Suspense>;
};

const WebsiteExtrasOutsideClick = () => {
  const { pathname } = useLocation();
  if (useClickShellOpen()) return null;
  if (inClickSession(pathname)) return <Suspense fallback={null}><BusinessEdgeTab/><AIServiceHelpButton/></Suspense>;
  // Native already has its own AI/navigation shell; do not mount duplicate web overlays.
  if (isNativeApp()) return <Suspense fallback={null}><BusinessEdgeTab/><AIServiceHelpButton/><HambiReturnButton/></Suspense>;
  return <Suspense fallback={null}><BusinessEdgeTab/><AIServiceHelpButton/><YandexAdsManager/><FloatingAISearch/><FloatingDock/><SmartMatchPanel/><GeoPromoProvider/><HambiReturnButton/><AIDiagnosticsPanel/></Suspense>;
};

const PageLoader = () => (
  <div className="flex items-center justify-center min-h-[60vh]"><ServiceProcessing /></div>
);

// Only the isolated Click namespace omits website controllers and overlays.
const WebsiteOnly = ({ children }: { children: ReactNode }) => (useClickShellOpen() ? null : <>{children}</>);
const App = () => (
  <QueryClientProvider client={queryClient}>
    <ClickMiniAppThemeProvider>
    <AuthProvider>
      <TooltipProvider>
        {!isClickPath(window.location.pathname) && <Suspense fallback={null}><LaunchSplash /></Suspense>}
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <CreditProvider>
          <WebsiteOnly><SubdomainRouter /><ReferralCapture /></WebsiteOnly>
          <MobileShellOutsideClick />
          <WebsiteExtrasOutsideClick />
          <WebsiteOnly><CookieConsent /><ClickExperience />
          <Suspense fallback={null}><NotificationVoiceListener /></Suspense>
          <Suspense fallback={null}><PlatformStatusExperience /></Suspense></WebsiteOnly>
          <ErrorBoundary>
            <Suspense fallback={<PageLoader />}>
              <ClickMiniAppReady />
              <ClickHostGuard />
              <AppLockGate><Routes>
                <Route path="/" element={<Index />} />
                <Route path="/click/*" element={<ClickMiniAppPage />} />
                <Route path="/reels" element={<ReelsPage />} />
                <Route path="/api-docs" element={<ApiDocsPage />} />
                <Route path="/api-docs/*" element={<ApiDocsPage />} />
                <Route path="/medicine" element={<MedicinePage />} />
                <Route path="/medicine/term/:termId" element={<TermDetailPage />} />
                <Route path="/health" element={<HealthPage />} />
                <Route path="/diseases" element={<DiseasesPage />} />
                <Route path="/diseases/:categoryId/:slug" element={<DiseaseDetailPage />} />
                <Route path="/articles" element={<ArticlesPage />} />
                <Route path="/articles/:categoryId" element={<CategoryArticlesPage />} />
                <Route path="/articles/:categoryId/:slug" element={<ArticleDetailPage />} />
                <Route path="/clinics" element={<ClinicsPage />} />
                <Route path="/clinics/:clinicId" element={<ClinicDetailPage />} />
                <Route path="/med-tech" element={<MedTechPage />} />
                <Route path="/med-tech/:equipmentId" element={<MedTechDetailPage />} />
                <Route path="/news" element={<NewsPage />} />
                <Route path="/news/:newsId" element={<NewsDetailPage />} />
                <Route path="/otm/samarqand-davlat-tibbiyot-universiteti/yunusova-aziza" element={<UniversityPublicationsPage />} />
                <Route path="/otm/samarqand-davlat-tibbiyot-universiteti/kamarova-ibodat" element={<KamarovaPublicationsPage />} />
                <Route path="/diagnostics" element={<DiagnosticsPage />} />
                <Route path="/pharmacies" element={<PharmaciesPage />} />
                <Route path="/blood-banks" element={<BloodBanksPage />} />
                <Route path="/maternity" element={<MaternityPage />} />
                <Route path="/cosmetology" element={<CosmetologyPage />} />
                <Route path="/dental" element={<DentalPage />} />
                <Route path="/dental/:slug" element={<DentalDetailPage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/link-device" element={<LinkDevicePage />} />
                <Route path="/app-bridge" element={<AppBridgePage />} />
                <Route path="/check-in" element={<StaffCheckInPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/dashboard/:type" element={<DashboardPage />} />
                <Route path="/booking" element={<BookingPage />} />
                <Route path="/clinic-register" element={<ClinicRegistrationPage />} />
                <Route path="/vendor-register" element={<VendorRegistrationPage />} />
                <Route path="/diagnostics-register" element={<DiagnosticsRegistrationPage />} />
                <Route path="/maternity-register" element={<MaternityRegistrationPage />} />
                <Route path="/cosmetology-register" element={<CosmetologyRegistrationPage />} />
                <Route path="/doctor-register" element={<DoctorRegistrationPage />} />
                <Route path="/doctors" element={<DoctorsPage />} />
                <Route path="/doctors/ext/:slug" element={<DoctorExternalDetailPage />} />
                <Route path="/doctors/:doctorId" element={<DoctorProfilePage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/payment-guides/:slug" element={<PaymentGuidePage />} />
                <Route path="/services" element={<ServicesPage />} />
                <Route path="/mobile-services" element={<MobileServicesPage />} />
                <Route path="/mobile-appointments" element={<MobileAppointmentsPage />} />
                <Route path="/mobile-tips" element={<MobileTipsPage />} />
                <Route path="/mobile-profile" element={<MobileProfilePage />} />
                <Route path="/clinic-link" element={<ClinicLinkPage />} />
                <Route path="/mobile-classifieds" element={<MobileClassifiedsPage />} />
                <Route path="/mobile-health-tests" element={<MobileHealthTestsPage />} />
                <Route path="/sleep" element={<MobileSleepPage />} />
                <Route path="/nutrition" element={<NutritionTodayPage />} />
                <Route path="/nutrition/details" element={<NutritionDetailsPage />} />
                <Route path="/nutrition/add" element={<NutritionAddPage />} />
                <Route path="/nutrition/diet-table" element={<DietTablePage />} />
                <Route path="/diet-review" element={<DietReviewPage />} />
                <Route path="/wellness/results" element={<WellnessResultsPage />} />
                <Route path="/sport" element={<SportPlanPage />} />
                <Route path="/sport/workout" element={<WorkoutPage />} />
                <Route path="/user-guide" element={<UserGuidePage />} />
                <Route path="/help" element={<UserGuidePage />} />
                <Route path="/sitemap" element={<SitemapPage />} />
                <Route path="/symptom-checker" element={<AiHealthConsent><SymptomCheckerPage /></AiHealthConsent>} />
                <Route path="/ai-services" element={<AIServicesPage />} />
                <Route path="/ai-doctor-chat" element={<AiPage><AIDoctorChatPage /></AiPage>} />
                <Route path="/ai-report-analysis" element={<AiPage><AIReportAnalysisPage /></AiPage>} />
                <Route path="/ai-health-risk" element={<AiPage><AIHealthRiskPage /></AiPage>} />
                <Route path="/ai-diagnostika" element={<AiPage><AIDiagnostikaPage /></AiPage>} />
                <Route path="/ai-radiology" element={<AiPage><AIRadiologyPage /></AiPage>} />
                <Route path="/ai-health-assistant" element={<AiPage><AIHealthAssistantPage /></AiPage>} />
                <Route path="/smart-search" element={<SmartSearchPage />} />
                <Route path="/partnership" element={<PartnershipPage />} />
                <Route path="/report/:reportId" element={<ReportVerificationPage />} />
                <Route path="/verify" element={<ReportVerificationPage />} />
                <Route path="/verify/:reportId" element={<ReportVerificationPage />} />
                <Route path="/verify/hambi/:reportId" element={<ReportVerificationPage />} />
                <Route path="/verify/report/:reportId" element={<ReportVerificationPage />} />
                <Route path="/verify/contract/:hashId" element={<ContractVerifyPage />} />
                <Route path="/verify/publication/:certificateId" element={<PublicationVerificationPage />} />
                <Route path="/verify/vital/:code" element={<VitalReportVerifyPage />} />
                <Route path="/pharmacy-register" element={<PharmacyRegistrationPage />} />
                <Route path="/ai-pregnancy" element={<AiPage><AIPregnancyPage /></AiPage>} />
                <Route path="/ai-baby-care" element={<AiPage><AIBabyCarePage /></AiPage>} />
                <Route path="/ai-cosmetology" element={<AiPage><AICosmetologyPage /></AiPage>} />
                <Route path="/pricing" element={<PricingPage />} />
                <Route path="/ai-dietolog" element={<AiPage><AIDietologPage /></AiPage>} />
                <Route path="/ai-psixolog" element={<AiPage><AIPsixologPage /></AiPage>} />
                <Route path="/ai-farmatsevt" element={<AiPage><AIFarmatsevtPage /></AiPage>} />
                <Route path="/ai-fitness" element={<AiPage><AIFitnessPage /></AiPage>} />
                <Route path="/ai-subscription" element={<AISubscriptionPage />} />
                <Route path="/ai-payment" element={<AIPaymentPage />} />
                <Route path="/ai-oncology" element={<AiPage><AIOncologyPage /></AiPage>} />
                <Route path="/ai-diabetes" element={<AiPage><AIDiabetesPage /></AiPage>} />
                <Route path="/ai-radiology/pulmonology" element={<AiPage><AIRadiologyPulmonologyPage /></AiPage>} />
                <Route path="/ai-radiology/brain" element={<AiPage><AIRadiologyBrainPage /></AiPage>} />
                <Route path="/ai-radiology/bone" element={<AiPage><AIRadiologyBonePage /></AiPage>} />
                <Route path="/ai-radiology/chest-ct" element={<AiPage><AIRadiologyChestCTPage /></AiPage>} />
                <Route path="/ai-radiology/mammography" element={<AiPage><AIRadiologyMammographyPage /></AiPage>} />
                <Route path="/ai-radiology/abdomen" element={<AiPage><AIRadiologyAbdomenPage /></AiPage>} />
                <Route path="/ai-radiology/spine" element={<AiPage><AIRadiologySpinePage /></AiPage>} />
                <Route path="/ai-orchestrator" element={<AiPage><AIOrchestratorPage /></AiPage>} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="/admin/seo-monitor" element={<AdminPage initialTab="monitoring" />} />
                <Route path="/admin/payments" element={<Navigate to="/admin/payment-sandbox" replace />} />
                <Route path="/admin/sponsors" element={<AdminPage initialTab="sponsors" />} />
                <Route path="/legal-requests" element={<LegalRequestsPage />} />
                <Route path="/admin/legal" element={<AdminLegalPage />} />
                <Route path="/admin/partners/click" element={<ClickPartnerAdminPage />} />
                <Route path="/admin/click" element={<Navigate to="/admin/partners/click" replace />} />
                <Route path="/admin/partners/:slug" element={<HambiPartnerAdminPage />} />
                <Route path="/admin/partners" element={<HambiPartnerAdminPage />} />
                <Route path="/admin/ai-analytics" element={<AIAnalyticsPage />} />
                <Route path="/admin/telegram-bot" element={<TelegramBotAdminPage />} />
                <Route path="/admin/hambi" element={<HambiDashboardPage />} />
                <Route path="/admin/hambi-readiness" element={<HambiReadinessPage />} />
                <Route path="/admin/payment-sandbox" element={<PaymentSandboxPage />} />
                <Route path="/admin/payme" element={<PaymeAdminPage />} />
                <Route path="/kassa/payme" element={<PaymeCashierPage />} />
                <Route path="/admin/med-coin" element={<MedCoinAdminPage />} />
                <Route path="/admin/tax-reports" element={<TaxReportsPage />} />
                <Route path="/admin/api-center" element={<APICenterPage />} />
                <Route path="/legal-center" element={<LegalCenterPage />} />
                <Route path="/legal" element={<LegalCenterPage />} />
                <Route path="/ai-vital-signs" element={<AiPage><AIVitalSignsPage /></AiPage>} />
                <Route path="/blood-donor-register" element={<BloodDonorRegistrationPage />} />
                <Route path="/dental-register" element={<DentalRegistrationPage />} />
                <Route path="/bloodbank-register" element={<BloodBankRegistrationPage />} />
                <Route path="/payment/success" element={<PaymentSuccessPage />} />
                <Route path="/payment/result" element={<PaymentSuccessPage />} />
                <Route path="/diagnostics/:id/book" element={<DiagnosticsBookingPage />} />
                <Route path="/diagnostics/:id" element={<DiagnosticsDetailPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/payment-safety" element={<PaymentSafetyPage />} />
                <Route path="/health-data" element={<HealthDataPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/disclaimer" element={<DisclaimerPage />} />
                <Route path="/saas-terms" element={<SaasTermsPage />} />
                <Route path="/referral" element={<ReferralPage />} />
                <Route path="/referral-terms" element={<ReferralTermsPage />} />
                <Route path="/knowledge" element={<KnowledgePage />} />
                <Route path="/knowledge/:lang/:slug" element={<KnowledgeArticlePage />} />
                <Route path="/developers" element={<DevelopersPage />} />
                <Route path="/partner" element={<PartnerDashboardPage />} />
                <Route path="/transparency" element={<TransparencyPage />} />
                <Route path="/med1-top" element={<Med1TopPage />} />
                <Route path="/med1-top/guide" element={<Med1TopGuidePage />} />
                <Route path="/med1-top/new" element={<Med1TopCreatePage />} />
                <Route path="/med1-top/my" element={<Med1TopMyAdsPage />} />
                <Route path="/admin/ads" element={<AdminPage initialTab="medical_ads" />} />
                <Route path="/sponsor/:slug" element={<SponsorProfilePage />} />
                <Route path="/.lovable/oauth/consent" element={<OAuthConsentPage />} />
                <Route path="*" element={<NotFound />} />
              </Routes></AppLockGate>
            </Suspense>
          </ErrorBoundary>
          </CreditProvider>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
    </ClickMiniAppThemeProvider>
  </QueryClientProvider>
);

export default App;

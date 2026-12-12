import { isNativeApp } from "@/lib/nativeApp";
import { lazy, Suspense, useEffect, useState } from "react";
import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import SectionTicker from "@/components/SectionTicker";
import HomeServicesMenu from "@/components/HomeServicesMenu";
import { FuturisticBackground } from "@/components/futuristic";
import LazySection from "@/components/perf/LazySection";
import ClickToLoad from "@/components/perf/ClickToLoad";
import { SEO } from "@/components/SEO";
import { MobileHomeQuickServices } from "@/components/mobile/MobileHomeQuickServices";
import { MobileHomeHubs } from "@/components/mobile/MobileHomeHubs";
import { MobileSearchBar } from "@/components/mobile/MobileSmartSearch";
import { MobileRoleCenter } from "@/components/mobile/MobileRoleCenter";

// Below-the-fold — lazy load to reduce initial bundle & LCP
const Footer = lazy(() => import("@/components/Footer"));
const PaymentSafetySection = lazy(() => import("@/components/legal/PaymentSafetySection"));
const PaymentSafetyNotice = lazy(() => import("@/components/legal/PaymentSafetyNotice"));
const LeftMenu = lazy(() => import("@/components/LeftMenu"));
const CenterContent = lazy(() => import("@/components/CenterContent"));
const RightSidebar = lazy(() => import("@/components/RightSidebar"));
const ContactLocationSection = lazy(() => import("@/components/ContactLocationSection"));
const AISearchSection = lazy(() => import("@/components/AISearchSection"));
const HomeNewsSection = lazy(() => import("@/components/HomeNewsSection"));
const HomeSectionsPreview = lazy(() => import("@/components/HomeSectionsPreview"));
const HomeArticlesPreview = lazy(() => import("@/components/HomeArticlesPreview"));
const CosmetologyPromo = lazy(() => import("@/components/CosmetologyPromo"));
const HealthDashboardWidget = lazy(() => import("@/components/HealthDashboardWidget"));
const PartnerClinics = lazy(() => import("@/components/PartnerClinics"));
const AnimatedDoctorsStrip = lazy(() => import("@/components/AnimatedDoctorsStrip"));

const HomeAIServicesSection = lazy(() => import("@/components/HomeAIServicesSection"));
const HomeEcosystemSection = lazy(() => import("@/components/HomeEcosystemSection"));
const AnimatedServicesShowcase = lazy(() => import("@/components/AnimatedServicesShowcase"));
const Med1TopHomeSection = lazy(() => import("@/components/med1top/Med1TopHomeSection"));
const SponsorsLeaderboard = lazy(() => import("@/components/SponsorsLeaderboard"));
const MobileNativeHome = lazy(() => import("@/components/mobile/home/MobileNativeHome"));
const NearbyMap = lazy(() => import("@/components/geo/NearbyMap").then(m => ({ default: m.NearbyMap })));

const Fallback = () => <div className="h-24" aria-hidden />;
const MOBILE_HOME_QUERY = "(max-width: 1023px)";

/** Use the same compact home as the app on phone browsers, without mounting the desktop page underneath. */
function useMobileHomeViewport() {
  const [mobile, setMobile] = useState(() => window.matchMedia(MOBILE_HOME_QUERY).matches);
  useEffect(() => {
    const query = window.matchMedia(MOBILE_HOME_QUERY);
    const update = () => setMobile(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return mobile;
}

const Index = () => {
  const mobileViewport = useMobileHomeViewport();
  // The desktop website stays unchanged; native and phone-web visitors share the mobile home.
  if (isNativeApp() || mobileViewport) {
    return (
      <div className="min-h-screen bg-background text-foreground pb-24">
        <SEO title="Med ALL — Bosh sahifa" description="Med ALL mobil bosh sahifasi" path="/" ogType="website" />
        <Suspense fallback={<div className="h-screen" aria-hidden />}><MobileNativeHome /></Suspense>
        <div className="pl-8"><MobileHomeQuickServices />
        <MobileRoleCenter />
        <Suspense fallback={<Fallback />}><HomeNewsSection /></Suspense></div>
      </div>
    );
  }
  return (
    <div className="dark cinematic-page relative min-h-screen bg-[hsl(200,50%,6%)] text-[hsl(180,25%,96%)] isolate overflow-hidden">
      <SEO
        title="Med1.uz — O'zbekistonning yetakchi raqamli tibbiy portali"
        description="20 000+ tibbiy atama, kasalliklar ma'lumotlari, klinikalar, dorixonalar, diagnostika markazlari va AI tibbiy maslahat — barchasi bitta platformada."
        path="/"
        ogType="website"
      />
      <FuturisticBackground variant="dark" particles={6} aurora className="fixed" />

      <div className="no-cinematic relative z-10">
        <Header />
        <SectionTicker />
        <Suspense fallback={null}><PaymentSafetyNotice /></Suspense>
      </div>

      <div className="no-cinematic relative z-10">
        <HeroSection />
      </div>

      <div className="no-cinematic relative z-10">
        <div className="px-4 pt-4 lg:hidden"><MobileSearchBar /></div>
        <MobileHomeQuickServices />
        <MobileHomeHubs />
        <MobileRoleCenter />
      </div>

      <Suspense fallback={<Fallback />}>
        <div className="no-cinematic relative z-10">
          <AnimatedServicesShowcase />
        </div>
      </Suspense>

      <div className="relative z-10">
        <HomeServicesMenu />

        <Suspense fallback={<Fallback />}>
          <AISearchSection />
        </Suspense>

        <LazySection minHeight={300}>
          <section className="container mx-auto px-4 py-6">
            <ClickToLoad
              label="Yaqin atrofdagi tibbiy xizmatlarni ko'rsatish"
              hint="Xarita alohida yuklanadi — sahifa tezroq ochilishi uchun."
              minHeight={260}
            >
              <Suspense fallback={<Fallback />}>
                <NearbyMap height={400} />
              </Suspense>
            </ClickToLoad>
          </section>
        </LazySection>

        <Suspense fallback={<Fallback />}>
          <section className="py-8 relative">
            <div className="container mx-auto px-4 relative">
              <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr_260px] gap-5">
                <aside className="hidden lg:block">
                  <div className="sticky top-20">
                    <LeftMenu />
                  </div>
                </aside>
                <main>
                  <CenterContent />
                </main>
                <aside className="hidden lg:block">
                  <div className="sticky top-20 space-y-4">
                    <RightSidebar />
                    <HealthDashboardWidget />
                  </div>
                </aside>
              </div>
            </div>
          </section>
        </Suspense>

        <Suspense fallback={<Fallback />}>
          <div className="no-cinematic">
            <HomeAIServicesSection />
          </div>
          <LazySection minHeight={420}>
            <div className="no-cinematic">
              <HomeEcosystemSection />
            </div>
          </LazySection>
          <LazySection minHeight={420}>
            <Med1TopHomeSection />
          </LazySection>
          <LazySection minHeight={360}>
            <SponsorsLeaderboard />
          </LazySection>
          <LazySection minHeight={360}>
            <CosmetologyPromo />
          </LazySection>
          <LazySection minHeight={280}>
            <PartnerClinics />
          </LazySection>
          <LazySection minHeight={280}>
            <AnimatedDoctorsStrip />
          </LazySection>
          <LazySection minHeight={420}>
            <HomeSectionsPreview />
          </LazySection>
          <LazySection minHeight={420}>
            <HomeArticlesPreview />
          </LazySection>
          <LazySection minHeight={420}>
            <HomeNewsSection />
          </LazySection>
          <LazySection minHeight={360}>
            <ContactLocationSection />
          </LazySection>
          <LazySection minHeight={420}><div className="no-cinematic"><PaymentSafetySection /></div></LazySection>
        </Suspense>
      </div>

      <Suspense fallback={<Fallback />}>
        <div className="relative z-10">
          <Footer />
        </div>
      </Suspense>
    </div>
  );
};

export default Index;

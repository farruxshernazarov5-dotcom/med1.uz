import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SEOHead from '@/components/SEOHead';
import { ClickHealthGuide } from '@/components/click/ClickHealthConsent';

/** Which medical data each AI service processes, and the visitor's own consents. */
export default function HealthDataPage() {
  return <div className="flex min-h-screen flex-col bg-background">
    <SEOHead title="Tibbiy ma’lumotlar qo‘llanmasi | Med1.uz" description="Med1.uz AI xizmatlarida qanday tibbiy ma’lumotlar qayta ishlanadi, kim uchun va qanday rozilik bilan; roziliklaringizni ko‘rish va qaytarib olish." canonical="https://med1.uz/health-data" />
    <Header />
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6"><ClickHealthGuide /></main>
    <Footer />
  </div>;
}

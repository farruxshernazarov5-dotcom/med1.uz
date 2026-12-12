import { lazy, Suspense, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Navigate, useLocation, useParams } from "react-router-dom";
import { signInDestination } from "@/lib/authDestination";
const PatientDashboard = lazy(() => import("@/components/dashboard/PatientDashboard"));
const ClinicDashboard = lazy(() => import("@/components/dashboard/ClinicDashboard"));
const AdminDashboard = lazy(() => import("@/components/dashboard/AdminDashboard"));
const VendorDashboard = lazy(() => import("@/components/dashboard/VendorDashboard"));
const DiagnosticsDashboard = lazy(() => import("@/components/dashboard/DiagnosticsDashboard"));
const MaternityDashboard = lazy(() => import("@/components/dashboard/MaternityDashboard"));
const CosmetologyDashboard = lazy(() => import("@/components/dashboard/CosmetologyDashboard"));
const DoctorDashboard = lazy(() => import("@/components/dashboard/DoctorDashboard"));
const PharmacyDashboard = lazy(() => import("@/components/dashboard/PharmacyDashboard"));
const BloodBankDashboard = lazy(() => import("@/components/dashboard/BloodBankDashboard"));
const DentalDashboard = lazy(() => import("@/components/dashboard/DentalDashboard"));
import { getDashboardPath } from "@/lib/dashboard";
import { canOpenRole } from "@/lib/accountRoles";
import PaymentSuccessBanner from "@/components/payments/PaymentSuccessBanner";

const DASHBOARD_MAP: Record<string, React.ComponentType> = {
  admin: AdminDashboard,
  clinic: ClinicDashboard,
  vendor: VendorDashboard,
  diagnostics: DiagnosticsDashboard,
  maternity: MaternityDashboard,
  cosmetology: CosmetologyDashboard,
  doctor: DoctorDashboard,
  pharmacy: PharmacyDashboard,
  bloodbank: BloodBankDashboard,
  dental: DentalDashboard,
  patient: PatientDashboard,
};

const DashboardPage = () => {
  const { user, loading, userRole, userRoles, selectRole } = useAuth();
  const { type } = useParams<{ type?: string }>();
  const location = useLocation();
  useEffect(() => {
    if (type && userRoles.includes(type.toLowerCase()) && userRole !== type.toLowerCase()) selectRole(type.toLowerCase());
  }, [type, userRoles, userRole, selectRole]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin w-10 h-10 border-4 border-secondary border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-muted-foreground text-sm">Yuklanmoqda...</p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to={signInDestination(`${location.pathname}${location.search}${location.hash}`)} replace />;

  // Foydalanuvchining haqiqiy roliga mos dashboard yo'li
  const userDashboardPath = getDashboardPath(userRole);

  // Agar URL'da type yo'q bo'lsa — o'z dashboardiga yuborish
  if (!type) return <Navigate to={`${userDashboardPath}${location.search}${location.hash}`} replace />;

  const dashboardType = type.toLowerCase();
  const DashboardComponent = DASHBOARD_MAP[dashboardType];

  // Agar dashboard turi mavjud emas bo'lsa — o'z dashboardiga
  if (!DashboardComponent) {
    return <Navigate to={userDashboardPath} replace />;
  }

  // QAT'IY ROLE GUARD: Agar URL roli foydalanuvchi roliga mos kelmasa
  // (admin'dan tashqari — admin barcha dashboardlarni ko'ra oladi)
  if (!canOpenRole(userRoles, dashboardType)) {
    return <Navigate to={userDashboardPath} replace />;
  }

  return (
    <>
      <PaymentSuccessBanner />
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-background">
            <div className="animate-spin w-10 h-10 border-4 border-secondary border-t-transparent rounded-full" />
          </div>
        }
      >
        <DashboardComponent />
      </Suspense>
    </>
  );
};

export default DashboardPage;

import AccountRoleSwitcher from "@/components/AccountRoleSwitcher";
import { useState, useMemo, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import {
  LayoutDashboard, LogOut, User, Calendar, Heart, Star, Bell, Activity, MapPin,
  FileText, FolderOpen, Brain, Shield, QrCode, FlaskConical, Pill, ImageIcon,
  Users, Bot, LineChart, CreditCard, Tag, Settings, Sparkles, Home, Stethoscope,
  ClipboardList, Receipt, Lock, Crown, ChevronRight, Menu, Plus, Search,
  Sun, Moon, Gift, Coins, Scale, Headphones,
  CircleHelp,
} from "lucide-react";
import ReferralPanel from "@/components/referral/ReferralPanel";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Link, useSearchParams } from "react-router-dom";
import { useTheme } from "next-themes";
import { useAiAccess } from "@/hooks/useAiAccess";
import { useCredits } from "@/hooks/useCredits";
import UpgradeModal from "@/components/saas/UpgradeModal";

import PatientAppointments from "./PatientAppointments";
import PatientProfileEditor from "./PatientProfileEditor";
import PatientFavorites from "./PatientFavorites";
import PatientReviews from "./PatientReviews";
import PatientHealth from "./PatientHealth";
import PatientNotifications from "./PatientNotifications";
import PatientDocuments from "./PatientDocuments";
import PatientNearby from "./PatientNearby";
import PatientMedicalHistory from "./PatientMedicalHistory";
import { BiometricGate } from "@/components/mobile/BiometricGate";
import { NativeHealthSettings } from "@/components/mobile/NativeHealthSettings";
import PatientAIHistory from "./PatientAIHistory";
import PatientRecommendations from "@/components/patient/PatientRecommendations";
import PatientSecurity from "./PatientSecurity";
import PatientMedicalWorkflow from "./PatientMedicalWorkflow";
import PatientOverview from "@/components/patient/hms/PatientOverview";
import PatientLabResults from "@/components/patient/hms/PatientLabResults";
import PatientPrescriptions from "@/components/patient/hms/PatientPrescriptions";
import PatientFiles from "@/components/patient/hms/PatientFiles";
import PatientHealthTracking from "@/components/patient/hms/PatientHealthTracking";
import PatientFamily from "@/components/patient/hms/PatientFamily";
import PatientAIAssistant from "@/components/patient/hms/PatientAIAssistant";
import PatientPayments from "@/components/patient/hms/PatientPayments";
import MedCoinWallet from "@/components/patient/wallet/MedCoinWallet";
import PatientPromo from "@/components/patient/hms/PatientPromo";
import PatientSettings from "@/components/patient/hms/PatientSettings";
import PatientLegalCenter from "@/components/patient/hms/PatientLegalCenter";
import PremiumPerksPanel from "@/components/premium/PremiumPerksPanel";
import MedCoinOnboarding from "@/components/medcoin/MedCoinOnboarding";
import MedCoinExpiryReminder from "@/components/medcoin/MedCoinExpiryReminder";
import HambiMobileBanner from "@/components/hambi/HambiMobileBanner";
import PatientAIHub from "@/components/patient/PatientAIHub";
import SupportChat from "@/components/support/SupportChat";


type TabId =
  | "overview" | "ai-services" | "ai-assistant" | "ai-history" | "recommendations" | "health" | "tracking" | "support"
  | "appointments" | "nearby" | "workflow"
  | "lab" | "prescriptions" | "files" | "documents" | "history"
  | "wallet" | "payments" | "promo" | "premium" | "partner-referral"
  | "family" | "favorites" | "reviews"
  | "profile" | "notifications" | "security" | "settings" | "legal";

interface NavItem {
  id: TabId;
  label: string;
  icon: any;
  premium?: boolean; // requires non-free tier
  badge?: string;
}

interface NavGroup {
  id: string;
  label: string;
  icon: any;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: "home",
    label: "Asosiy",
    icon: Home,
    items: [
      { id: "overview", label: "Bosh sahifa", icon: LayoutDashboard },
    ],
  },
  {
    id: "medical",
    label: "Tibbiy xizmatlar",
    icon: Stethoscope,
    items: [
      { id: "ai-services", label: "AI xizmatlari", icon: Brain },
      { id: "ai-assistant", label: "AI Yordamchi", icon: Bot },
      { id: "recommendations", label: "AI Tavsiyalar", icon: Sparkles },
      { id: "ai-history", label: "AI tahlillar", icon: Brain, premium: true },
      { id: "health", label: "BMI / Bosim", icon: Activity },
      { id: "tracking", label: "Monitoring", icon: LineChart, premium: true },
    ],
  },
  {
    id: "support",
    label: "Yordam",
    icon: Headphones,
    items: [
      { id: "support", label: "Jonli operator", icon: Headphones, badge: "LIVE" },
    ],
  },
  {
    id: "appointments",
    label: "Qabullar",
    icon: Calendar,
    items: [
      { id: "appointments", label: "Mening qabullarim", icon: Calendar },
      { id: "nearby", label: "Yaqin xizmatlar", icon: MapPin },
      { id: "workflow", label: "QR / Workflow", icon: QrCode },
    ],
  },
  {
    id: "results",
    label: "Natijalar",
    icon: ClipboardList,
    items: [
      { id: "lab", label: "Analiz natijalari", icon: FlaskConical },
      { id: "prescriptions", label: "Retseptlar", icon: Pill },
      { id: "files", label: "Tibbiy fayllar", icon: ImageIcon },
      { id: "documents", label: "Hujjatlar", icon: FileText },
      { id: "history", label: "Tibbiy tarix", icon: FolderOpen },
    ],
  },
  {
    id: "payments",
    label: "To'lovlar",
    icon: Receipt,
    items: [
      { id: "wallet", label: "🪙 Med Coin Wallet", icon: Coins },
      { id: "payments", label: "To'lovlar va cheklar", icon: CreditCard },
      { id: "promo", label: "Aksiyalar", icon: Tag },
      { id: "partner-referral", label: "Referral & Bonus", icon: Gift },
      { id: "premium", label: "💎 Premium", icon: Crown },
    ],
  },
  {
    id: "social",
    label: "Shaxsiy",
    icon: Users,
    items: [
      { id: "family", label: "Oila a'zolari", icon: Users },
      { id: "favorites", label: "Sevimlilar", icon: Heart },
      { id: "reviews", label: "Sharhlarim", icon: Star },
    ],
  },
  {
    id: "settings",
    label: "Sozlamalar",
    icon: Settings,
    items: [
      { id: "profile", label: "Profil", icon: User },
      { id: "notifications", label: "Bildirishnomalar", icon: Bell },
      { id: "security", label: "Xavfsizlik", icon: Shield },
      { id: "legal", label: "Yuridik hujjatlar", icon: Scale },
      { id: "settings", label: "Umumiy sozlamalar", icon: Settings },
    ],
  },
];

// Colours come from [data-tier] tokens in index.css (same palette as /ai-subscription cards)
const TIER_META: Record<string, { label: string; icon: any }> = {
  pro: { label: "Pro", icon: Crown },
  premium: { label: "Premium", icon: Crown },
  standard: { label: "Standard", icon: Sparkles },
  lite: { label: "Lite", icon: Sparkles },
  free: { label: "Bepul", icon: User },
};

const PatientDashboard = () => {
  const { user, profile, signOut } = useAuth();
  const { access, remainingToday } = useAiAccess();
  const { balance, packageTier } = useCredits();
  const { theme, setTheme } = useTheme();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<TabId>(() => (searchParams.get("tab") as TabId) || "overview");
  useEffect(() => {
    const requested = searchParams.get("tab");
    if (requested && NAV_GROUPS.some(group => group.items.some(item => item.id === requested))) {
      setActiveTab(requested as TabId);
    }
  }, [searchParams]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [lockedFeature, setLockedFeature] = useState<string>("");

  const accessTier = access?.tier ?? "free";
  const tier = ["lite", "standard", "premium", "pro"].includes(accessTier)
    ? accessTier
    : packageTier;
  const tierMeta = TIER_META[tier] || TIER_META.free;
  const TierIcon = tierMeta.icon;

  const isPremiumUser = tier !== "free" || balance > 0;
  const tierKey = TIER_META[tier] ? tier : "free";
  const isPaidTier = tierKey !== "free";

  const initials = (profile?.full_name || "")
    .split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  const dailyPct = useMemo(() => {
    if (!access) return 0;
    return Math.min(100, Math.round((access.used_today / Math.max(1, access.daily_limit)) * 100));
  }, [access]);

  const handleTabClick = (item: NavItem) => {
    if (item.premium && !isPremiumUser) {
      setLockedFeature(item.label);
      setUpgradeOpen(true);
      return;
    }
    setActiveTab(item.id);
    setMobileOpen(false);
  };

  const renderContent = () => {
    switch (activeTab) {
      case "overview": return <PatientOverview onNavigate={(t) => setActiveTab(t as TabId)} />;
      case "ai-services": return <PatientAIHub />;
      case "ai-assistant": return <PatientAIAssistant />;
      case "ai-history": return <PatientAIHistory />;
      case "recommendations": return <PatientRecommendations />;
      case "health": return <BiometricGate><PatientHealth /></BiometricGate>;
      case "tracking": return <PatientHealthTracking />;
      case "appointments": return <PatientAppointments />;
      case "nearby": return <PatientNearby />;
      case "workflow": return <PatientMedicalWorkflow />;
      case "lab": return <BiometricGate><PatientLabResults /></BiometricGate>;
      case "prescriptions": return <BiometricGate><PatientPrescriptions /></BiometricGate>;
      case "files": return <BiometricGate><PatientFiles /></BiometricGate>;
      case "documents": return <BiometricGate><PatientDocuments /></BiometricGate>;
      case "history": return <BiometricGate><PatientMedicalHistory /></BiometricGate>;
      case "wallet": return <MedCoinWallet />;
      case "payments": return <PatientPayments />;
      case "promo": return <PatientPromo />;
      case "premium": return <PremiumPerksPanel moduleId="clinic" />;
      case "partner-referral": return <ReferralPanel compact />;
      case "family": return <PatientFamily />;
      case "favorites": return <PatientFavorites />;
      case "reviews": return <PatientReviews />;
      case "profile": return <PatientProfileEditor />;
      case "notifications": return <div className="space-y-6"><NativeHealthSettings /><PatientNotifications /></div>;
      case "security": return <div className="space-y-6"><NativeHealthSettings /><PatientSecurity /></div>;
      case "legal": return <PatientLegalCenter />;
      case "settings": return <PatientSettings />;
      case "support": return <SupportChat />;
      default: return null;
    }
  };

  const Sidebar = () => (
    <div className="flex flex-col h-full w-full bg-card border-r border-border min-h-0">
      {/* User / Tier card */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-3 mb-3">
          <Avatar className={cn("w-11 h-11 border-2", isPaidTier ? "border-transparent tier-ring" : "border-primary/20")}>
            <AvatarImage src={profile?.avatar_url || ""} />
            <AvatarFallback className={cn("font-bold text-sm", isPaidTier ? "tier-soft tier-text" : "bg-primary/10 text-primary")}>
              {initials || <User className="w-5 h-5" />}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground truncate">
              {profile?.full_name || "Foydalanuvchi"}
            </p>
            <p className="text-[11px] text-muted-foreground truncate">{user?.email}</p>
          </div>
        </div>
        <div className="rounded-xl p-2.5 tier-gradient tier-glow">
          <div className="flex items-center justify-between mb-1.5">
            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide">
              <TierIcon className="w-3.5 h-3.5" /> {tierMeta.label}
            </span>
            <Link
              to="/ai-subscription"
              className="text-[10px] bg-white/20 hover:bg-white/30 px-2 py-0.5 rounded-full font-medium transition"
            >
              {tier === "free" ? "Yangilash" : "O'zgartirish"}
            </Link>
          </div>
          <div className="flex items-center justify-between text-[10px] opacity-90">
            <span>AI bugungi: {access?.used_today ?? 0}/{access?.daily_limit ?? 0}</span>
            <span>🪙 {balance} Med Coin</span>
          </div>
          <div className="h-1 bg-white/20 rounded-full overflow-hidden mt-1.5">
            <div className="h-full bg-white/90 transition-all" style={{ width: `${dailyPct}%` }} />
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 min-h-0 overflow-y-auto py-2 px-2 space-y-3">
        {NAV_GROUPS.map((group) => (
          <div key={group.id}>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold px-2.5 mb-1.5 flex items-center gap-1.5">
              <group.icon className="w-3 h-3" /> {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isLocked = item.premium && !isPremiumUser;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleTabClick(item)}
                    className={cn(
                      "flex items-center gap-2.5 w-full px-2.5 py-2 rounded-lg text-[13px] font-medium transition-all group",
                      isActive
                        ? isPaidTier
                          ? "tier-gradient tier-glow"
                          : "bg-primary text-primary-foreground shadow-sm"
                        : "text-foreground/70 hover:text-foreground hover:bg-muted",
                      isLocked && !isActive && "opacity-60"
                    )}
                  >
                    <item.icon className="w-4 h-4 shrink-0" />
                    <span className="truncate flex-1 text-left">{item.label}</span>
                    {isLocked && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
                    {item.badge && (
                      <span className="text-[9px] font-bold bg-rose-500 text-white px-1.5 py-0.5 rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-border space-y-1">
        <Link
          to="/ai-subscription"
          className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-[13px] text-foreground/70 hover:text-foreground hover:bg-muted transition"
        >
          <Sparkles className={cn("w-4 h-4", isPaidTier ? "tier-text" : "text-amber-500")} /> Tariflar
        </Link>
        <button
          onClick={signOut}
          className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg text-[13px] text-foreground/70 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
        >
          <LogOut className="w-4 h-4" /> Chiqish
        </button>
      </div>
    </div>
  );

  return (
    <div data-tier={tierKey} className="fixed inset-0 above-bottom-nav flex bg-background z-10">
      {/* Desktop sidebar — own column, full viewport height */}
      <aside className="hidden lg:flex w-[260px] shrink-0 h-full">
        <Sidebar />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 above-bottom-nav z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-[280px] shadow-2xl flex">
            <Sidebar />
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
        <HambiMobileBanner />
        {/* Top bar */}
        <header className="shrink-0 bg-card border-b border-border flex items-center px-4 gap-3 min-h-[4.75rem] pt-[calc(env(safe-area-inset-top,0px)+1rem)] pb-2 lg:min-h-0 lg:h-14 lg:py-0">
          <button
            className="lg:hidden flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/60 text-foreground active:scale-95"
            onClick={() => setMobileOpen(true)}
            aria-label="Kabinet menyusini ochish"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-foreground text-base truncate">
              Salom, {profile?.full_name?.split(" ")[0] || "Foydalanuvchi"} 👋
            </h1>
          </div>

          <AccountRoleSwitcher />
          {/* Theme toggle (kun/tun) */}
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="p-2 rounded-lg hover:bg-muted text-foreground/70 hover:text-foreground transition"
            aria-label="Mavzuni almashtirish"
            title={theme === "dark" ? "Yorug' rejim" : "Qorong'i rejim"}
          >
            {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          {/* Quick AI status */}
          <div className="hidden sm:flex items-center gap-2">
            <Link
              to="/ai-payment"
              className="flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 transition"
            >
              <Sparkles className="w-3.5 h-3.5" /> {balance}
            </Link>
            <span className="hidden md:flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg tier-gradient">
              <TierIcon className="w-3 h-3" /> {tierMeta.label}
            </span>
          </div>

          <Button asChild size="sm" variant="outline" className="hidden md:inline-flex">
            <Link to="/clinics"><Plus className="w-4 h-4 mr-1" /> Qabul</Link>
          </Button>
        </header>
        {isPaidTier && <div className="tier-strip shrink-0" aria-hidden="true" />}

        {/* Quick actions strip */}
        <div className="shrink-0 px-4 py-3 border-b border-border bg-muted/30 overflow-x-auto">
          <div className="flex gap-2 min-w-max">
            <QuickAction icon={Plus} label="Qabulga yozilish" to="/clinics" />
            <QuickAction icon={Search} label="Shifokor topish" to="/doctors" />
            <QuickAction icon={FlaskConical} label="Analiz topshirish" onClick={() => setActiveTab("workflow")} />
            <QuickAction icon={Brain} label="AI xizmatlari" onClick={() => setActiveTab("ai-services")} highlight tierStyled={isPaidTier} />
            <QuickAction icon={Headphones} label="Jonli yordam" onClick={() => setActiveTab("support")} />
            <QuickAction icon={Pill} label="Dorixonalar" to="/pharmacies" />
            <QuickAction icon={MapPin} label="Yaqin atrofda" onClick={() => setActiveTab("nearby")} />
          </div>
        </div>

        {/* Scrollable content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {access && remainingToday <= 1 && tier !== "pro" && (
            <div className="mb-4 rounded-xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 to-orange-500/10 p-3 flex items-center gap-3">
              <Bell className="w-5 h-5 text-amber-600 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  Bugungi AI limitingiz tugayapti ({remainingToday} qoldi)
                </p>
                <p className="text-xs text-muted-foreground">
                  Cheksiz so'rovlar uchun tarifni yangilang.
                </p>
              </div>
              <Link to="/ai-subscription">
                <Button size="sm" className="bg-amber-500 hover:bg-amber-600 text-white">
                  Yangilash <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>
          )}

          {renderContent()}
        </main>
      </div>

      <UpgradeModal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        reason="feature_blocked"
        moduleId="patient-dashboard"
        feature={lockedFeature}
        currentTier={tier}
      />

      {/* Med Coin onboarding — shown once per browser session on dashboard entry */}
      <MedCoinOnboarding autoOpen storageKey="medcoin-onboarding-dashboard-v2" />
      <MedCoinOnboarding autoOpen={false} open={guideOpen} onClose={() => setGuideOpen(false)} storageKey="medcoin-onboarding-dashboard-v2" />
      <button type="button" onClick={() => setGuideOpen(true)} aria-label="Kabinet bo‘yicha yordam"
        className="fixed bottom-20 right-4 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg lg:bottom-6">
        <CircleHelp className="h-5 w-5" />
      </button>
      <MedCoinExpiryReminder />
    </div>
  );
};

const QuickAction = ({
  icon: Icon, label, to, onClick, highlight, tierStyled,
}: { icon: any; label: string; to?: string; onClick?: () => void; highlight?: boolean; tierStyled?: boolean }) => {
  const cls = cn(
    "flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition border",
    highlight && tierStyled
      ? "tier-gradient tier-glow border-transparent"
      : highlight
      ? "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground border-transparent shadow-sm hover:shadow-md"
      : "bg-card text-foreground/80 border-border hover:bg-muted hover:text-foreground"
  );
  if (to) return <Link to={to} className={cls}><Icon className="w-4 h-4" /> {label}</Link>;
  return <button onClick={onClick} className={cls}><Icon className="w-4 h-4" /> {label}</button>;
};

export default PatientDashboard;

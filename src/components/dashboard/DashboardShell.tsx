import AccountRoleSwitcher from "@/components/AccountRoleSwitcher";
import { useState, ReactNode } from "react";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FuturisticBackground } from "@/components/futuristic";
import ReferralNotificationBell from "@/components/referral/ReferralNotificationBell";
import OrgStatusBanner from "./OrgStatusBanner";
import TierBadge, { TIER_THEME, tierSatisfies, type SaaSTier } from "@/components/saas/TierBadge";
import {
  LogOut, Menu, X, ChevronLeft, ChevronRight, Lock, Sparkles,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface SidebarItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  group?: string;
  locked?: boolean;
  requiredTier?: string;
}

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  iconColor?: string;
  logoUrl?: string;
  sidebarItems: SidebarItem[];
  activeTab: string;
  onTabChange: (tab: string) => void;
  children: ReactNode;
  headerActions?: ReactNode;
  onLockedClick?: (item: SidebarItem) => void;
  /** Joriy SaaS tarifi — UI shu tarifga moslashadi */
  tier?: string | null;
  planStatus?: string | null;
  onUpgradeClick?: () => void;
}

const DashboardShell = ({
  title,
  subtitle,
  icon: TitleIcon,
  iconColor = "text-secondary",
  logoUrl,
  sidebarItems,
  activeTab,
  onTabChange,
  children,
  headerActions,
  onLockedClick,
  tier,
  planStatus,
  onUpgradeClick,
}: DashboardShellProps) => {
  const { signOut } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Group items
  const groups: { label: string; items: SidebarItem[] }[] = [];
  const ungrouped: SidebarItem[] = [];
  const tierKey: SaaSTier = (tier as SaaSTier) in TIER_THEME ? (tier as SaaSTier) : "free";
  const theme = TIER_THEME[tierKey];
  const resolvedItems: SidebarItem[] = sidebarItems.map((item) => ({
    ...item,
    locked: item.locked ?? (tier ? !tierSatisfies(tier, item.requiredTier) : false),
  }));

  resolvedItems.forEach((item) => {
    if (item.group) {
      const existing = groups.find((g) => g.label === item.group);
      if (existing) existing.items.push(item);
      else groups.push({ label: item.group, items: [item] });
    } else {
      ungrouped.push(item);
    }
  });

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo area */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          {logoUrl ? (
            <img src={logoUrl} alt="" className="w-10 h-10 rounded-xl object-cover border border-white/20" />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-[hsl(214,84%,56%)] flex items-center justify-center">
              <TitleIcon className="w-5 h-5 text-white" />
            </div>
          )}
          {!collapsed && (
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white truncate">{title}</h2>
              {subtitle && <p className="text-[10px] text-white/40 truncate">{subtitle}</p>}
              {tier && <TierBadge tier={tier} status={planStatus} className="mt-1" />}
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
        {ungrouped.length > 0 && ungrouped.map((item) => (
          <SidebarButton
            key={item.id}
            item={item}
            active={activeTab === item.id}
            collapsed={collapsed}
            onClick={() => {
              if (item.locked) { onLockedClick?.(item); return; }
              onTabChange(item.id); setMobileOpen(false);
            }}
          />
        ))}
        {groups.map((group) => (
          <div key={group.label} className="mt-4">
            {!collapsed && (
              <p className={cn(
                "text-[10px] uppercase tracking-wider font-semibold px-3 mb-1.5 flex items-center gap-1.5",
                group.label === "PREMIUM" ? "text-amber-300/80" : "text-white/30"
              )}>
                {group.label === "PREMIUM" && <Sparkles className="w-3 h-3" />}
                {group.label}
              </p>
            )}
            {group.items.map((item) => (
              <SidebarButton
                key={item.id}
                item={item}
                active={activeTab === item.id}
                collapsed={collapsed}
                onClick={() => {
                  if (item.locked) { onLockedClick?.(item); return; }
                  onTabChange(item.id); setMobileOpen(false);
                }}
              />
            ))}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-white/10">
        <button
          onClick={signOut}
          className={cn(
            "flex items-center gap-2 w-full px-3 py-2.5 rounded-xl text-sm text-white/40 hover:text-red-400 hover:bg-white/5 transition-all",
            collapsed && "justify-center"
          )}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Chiqish</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-[hsl(213,73%,10%)] via-[hsl(213,60%,14%)] to-[hsl(213,73%,10%)] flex isolate overflow-hidden">
      <FuturisticBackground variant="dark" particles={10} className="fixed" />
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden md:flex flex-col bg-[hsl(213,73%,15%)]/95 backdrop-blur-xl border-r border-white/10 transition-all duration-300 shrink-0",
          collapsed ? "w-[68px]" : "w-[260px]",
          tier && `ring-1 ring-inset ${theme.ring}`
        )}
      >
        {renderSidebarContent()}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute top-4 -right-3 w-6 h-6 rounded-full bg-[hsl(213,73%,15%)] border border-white/20 flex items-center justify-center text-white/50 hover:text-white transition-colors z-10 hidden md:flex"
          style={{ position: "sticky", bottom: 60 }}
        >
          {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
        </button>
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 above-bottom-nav z-50 md:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-[260px] bg-[hsl(213,73%,15%)]/95 backdrop-blur-xl shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Thumb-reachable cabinet menu button (mobile) */}
      {!mobileOpen && (
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Kabinet menyusini ochish"
          className="fixed bottom-24 left-4 z-40 flex h-14 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground shadow-lg active:scale-95 md:hidden"
        >
          <Menu className="h-5 w-5" /> Menyu
        </button>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="min-h-[4.75rem] pt-[calc(env(safe-area-inset-top,0px)+1rem)] pb-2 md:min-h-0 md:h-16 md:py-0 border-b border-white/10 bg-white/95 dark:bg-[hsl(213,60%,18%)]/95 backdrop-blur-xl flex items-center px-4 md:px-6 gap-3 sticky top-0 z-30">
          <button
            className="md:hidden flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-muted/60 text-foreground transition-colors active:scale-95"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Menyuni yopish" : "Kabinet menyusini ochish"}
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <div className="hidden md:flex items-center gap-2">
            <TitleIcon className={cn("w-5 h-5", iconColor)} />
            <h1 className="text-lg font-bold text-foreground">{title}</h1>
          </div>
          <div className="flex-1" />
          {tier && (
            <div className="flex items-center gap-2">
              <TierBadge tier={tier} status={planStatus} />
              {(tierKey !== "enterprise" || planStatus === "expired") && onUpgradeClick && (
                <Button size="sm" variant="outline" className="h-8 text-xs" onClick={onUpgradeClick}>
                  Tarifni yangilash
                </Button>
              )}
            </div>
          )}
          <AccountRoleSwitcher />
          <ReferralNotificationBell />
          {headerActions}
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 md:p-6 overflow-y-auto">
          <OrgStatusBanner />
          {children}
        </main>
        <footer className="py-3 px-4 text-center text-[11px] text-white/40 border-t border-white/10 bg-[hsl(213,73%,15%)]/40">
          MED-ALL AI SYSTEM MCHJ © 2018–2026. Barcha huquqlar himoyalangan.
        </footer>
      </div>
    </div>
  );
};

const SidebarButton = ({
  item,
  active,
  collapsed,
  onClick,
}: {
  item: SidebarItem;
  active: boolean;
  collapsed: boolean;
  onClick: () => void;
}) => (
  <button
    onClick={onClick}
    className={cn(
      "flex items-center gap-2.5 w-full px-2.5 py-2 rounded-lg text-[13px] font-medium transition-all group relative",
      active
        ? "bg-[hsl(214,84%,56%)] text-white shadow-lg shadow-[hsl(214,84%,56%)]/20"
        : item.locked
          ? "text-white/40 hover:text-white hover:bg-amber-400/10 opacity-80"
          : "text-white/60 hover:text-white hover:bg-white/5",
      collapsed && "justify-center px-2"
    )}
    title={item.locked ? `Premium • ${item.requiredTier?.toUpperCase() || "PRO"} tarif kerak` : undefined}
  >
    <item.icon className={cn("w-4 h-4 shrink-0", item.locked && "opacity-70")} />
    {!collapsed && (
      <span className={cn("truncate", item.locked && "italic")}>{item.label}</span>
    )}
    {!collapsed && item.locked && (
      <span className="ml-auto flex items-center gap-1">
        <span className="text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-gradient-to-r from-amber-400/30 to-orange-400/30 text-amber-200 border border-amber-300/30">
          Pro
        </span>
        <Lock className="w-3 h-3 text-amber-300/80" />
      </span>
    )}
    {collapsed && item.locked && (
      <Lock className="w-2.5 h-2.5 text-amber-300/80 absolute top-1 right-1" />
    )}
    {!collapsed && !item.locked && item.badge !== undefined && item.badge > 0 && (
      <span className={cn(
        "flex items-center justify-center text-[9px] font-bold rounded-full bg-red-500 text-white",
        "ml-auto w-5 h-5"
      )}>
        {item.badge}
      </span>
    )}
  </button>
);

export default DashboardShell;

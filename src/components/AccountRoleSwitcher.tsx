import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { getDashboardPath } from '@/lib/dashboard';
import { ROLE_LABELS } from '@/lib/accountRoles';
export default function AccountRoleSwitcher() {
  const { userRole, userRoles, selectRole } = useAuth();
  const navigate = useNavigate();
  if (userRoles.length < 2) return null;
  return <label className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-foreground">
    <span className="hidden sm:inline">Rolni almashtirish</span>
    <select aria-label="Rolni almashtirish" value={userRole ?? ''} className="h-10 max-w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground"
      onChange={e => { if (selectRole(e.target.value)) navigate(getDashboardPath(e.target.value)); }}>
      {userRoles.map(role => <option key={role} value={role}>{ROLE_LABELS[role] ?? role}</option>)}
    </select>
  </label>;
}

export const ROLE_LABELS: Record<string, string> = {
  admin: 'Admin', patient: 'Bemor', doctor: 'Shifokor', clinic: 'Klinika', diagnostics: 'Diagnostika',
  dental: 'Stomatologiya', pharmacy: 'Dorixona', vendor: 'Medtexnika', maternity: 'Tug‘ruqxona',
  cosmetology: 'Kosmetologiya', bloodbank: 'Qon banki',
};
export function availableRoles(rows: { role: string }[]) {
  return [...new Set(rows.map(r => r.role))].filter(r => r in ROLE_LABELS)
    .sort((a, b) => a === 'admin' ? -1 : b === 'admin' ? 1 : a.localeCompare(b));
}
export function canOpenRole(roles: string[], role: string) { return roles.includes(role) || roles.includes('admin') || (roles.length === 0 && role === 'patient'); }
export function phoneLoginOutcome(data: { error?: string; requires_selection?: boolean; choices?: unknown[]; selection_token?: string; has_account?: boolean; hashed_token?: string }) {
  if (data.error) return 'error';
  if (data.requires_selection && data.choices?.length && data.selection_token) return 'choose';
  if (data.has_account && data.hashed_token) return 'login';
  return 'stay'; // Never turn a lookup/delivery failure into automatic registration.
}

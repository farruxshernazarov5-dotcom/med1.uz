// Both OTP channels use the same account-resolution contract. Never enumerate before verification.
export const LOGIN_ROLES = ['admin', 'patient', 'doctor', 'clinic', 'diagnostics', 'dental', 'pharmacy', 'vendor', 'maternity', 'cosmetology', 'bloodbank'];
export type LoginChoice = { user_id: string; full_name: string; role: string };
type Grant = { phone: string; channel: string; stamp: string; exp: number; choices: string[] };
const keyOf = (c: LoginChoice) => `${c.user_id}:${c.role}`;
const encode = (s: string) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const decode = (s: string) => atob(s.replace(/-/g, '+').replace(/_/g, '/'));
async function key(secret: string) {
  return crypto.subtle.importKey('raw', new TextEncoder().encode(`phone-account-login:v1:${secret}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
export async function signLoginGrant(grant: Grant, secret: string) {
  const payload = encode(JSON.stringify(grant));
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', await key(secret), new TextEncoder().encode(payload)));
  return `${payload}.${encode(String.fromCharCode(...signature))}`;
}
export async function verifyLoginGrant(token: string, secret: string, channel: string, now = Date.now()): Promise<Grant | null> {
  try {
    if (token.length > 20000) return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    const valid = await crypto.subtle.verify('HMAC', await key(secret), Uint8Array.from(decode(sig), c => c.charCodeAt(0)), new TextEncoder().encode(payload));
    if (!valid) return null;
    const g = JSON.parse(decode(payload));
    if (g.channel !== channel || !/^\+998\d{9}$/.test(g.phone) || typeof g.stamp !== 'string' || !Number.isFinite(g.exp) || g.exp <= now || !Array.isArray(g.choices)) return null;
    return g;
  } catch { return null; }
}
export function choiceAllowed(grant: Grant, choice: LoginChoice) { return grant.choices.includes(keyOf(choice)); }
export async function loadLoginChoices(db: any, phone: string): Promise<LoginChoice[]> {
  const { data: profiles, error } = await db.from('profiles').select('user_id, full_name').eq('phone', phone).order('user_id');
  if (error) throw new Error('Hisoblarni tekshirib bo‘lmadi. Qayta urinib ko‘ring.');
  if (!profiles?.length) return [];
  const { data: roles, error: roleError } = await db.from('user_roles').select('user_id, role').in('user_id', profiles.map((p: any) => p.user_id));
  if (roleError) throw new Error('Rollarni tekshirib bo‘lmadi. Qayta urinib ko‘ring.');
  return profiles.flatMap((p: any) => (roles || []).filter((r: any) => r.user_id === p.user_id && LOGIN_ROLES.includes(r.role)).map((r: any) => ({ user_id: p.user_id, full_name: p.full_name || 'Med1.uz hisobi', role: r.role })));
}
/** Single place that turns an already verified account choice into a one-time sign-in token. */
export async function finishLogin(db: any, choice: LoginChoice) {
  const { data, error } = await db.auth.admin.getUserById(choice.user_id);
  if (error || !data?.user?.email) return { error: 'Hisobga kirib bo‘lmadi. Email orqali kirishni sinab ko‘ring.' };
  const { data: link, error: linkError } = await db.auth.admin.generateLink({ type: 'magiclink', email: data.user.email });
  if (linkError || !link?.properties?.hashed_token) return { error: 'Kirishni yakunlab bo‘lmadi. Yangi kod bilan urinib ko‘ring.' };
  return { success: true, verified: true, has_account: true, hashed_token: link.properties.hashed_token, selected_role: choice.role };
}
export async function beginAccountLogin(db: any, phone: string, channel: 'sms' | 'telegram', secret: string) {
  const choices = await loadLoginChoices(db, phone);
  if (!choices.length) return { success: true, verified: true, has_account: false, message: 'Bu raqam uchun faol kabinet topilmadi. Email orqali kirishni sinab ko‘ring.' };
  if (choices.length === 1) return finishLogin(db, choices[0]);
  const table = channel === 'sms' ? 'sms_otp' : 'telegram_otp';
  const { data, error } = await db.from(table).select('updated_at').eq('phone', phone).single();
  if (error || !data?.updated_at) return { error: 'Kirishni tasdiqlab bo‘lmadi. Yangi kod so‘rang.' };
  const selection_token = await signLoginGrant({ phone, channel, stamp: data.updated_at, exp: Date.now() + 5 * 60000, choices: choices.map(keyOf) }, secret);
  return { success: true, verified: true, has_account: true, requires_selection: true, choices, selection_token };
}
export async function selectAccountLogin(db: any, body: any, channel: 'sms' | 'telegram', secret: string) {
  if (typeof body.selection_token !== 'string' || typeof body.user_id !== 'string' || typeof body.role !== 'string') return { error: 'Hisob va rolni tanlang.' };
  const g = await verifyLoginGrant(body.selection_token, secret, channel);
  if (!g) return { error: 'Tanlash muddati tugagan. Yangi kod so‘rang.' };
  const choices = await loadLoginChoices(db, g.phone);
  const choice = choices.find(c => c.user_id === body.user_id && c.role === body.role && choiceAllowed(g, c));
  if (!choice) return { error: 'Bu kabinetga kirishga ruxsat yo‘q.' };
  // Compare-and-swap consumes the grant across concurrent requests and server instances.
  const { data, error } = await db.from(channel === 'sms' ? 'sms_otp' : 'telegram_otp')
    .update({ updated_at: new Date(Math.max(Date.now(), Date.parse(g.stamp)) + 1).toISOString() }).eq('phone', g.phone).eq('updated_at', g.stamp).select('phone').maybeSingle();
  if (error || !data) return { error: 'Tanlash allaqachon ishlatilgan yoki yangi kod so‘ralgan. Yangi kod so‘rang.' };
  return finishLogin(db, choice);
}

// Request-aware Click MiniApp entry. Click opens this URL with the user's `web-session`
// request header; a static site cannot read it. The session is verified with Click, mapped to
// one dedicated patient account per Click client, and the browser is redirected into the
// closed shell with a single-use token in the URL fragment (fragments are not sent to servers).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';
import { finishLogin } from '../_shared/phoneAccountLogin.ts';

const SHELL = 'https://med1.uz/click';
const Session = z.string().uuid();
const ClickUser = z.object({
  client_id: z.number().int().positive(),
  name: z.string().max(80).nullish(), surname: z.string().max(80).nullish(),
});

const SHELL_PATH = /^\/click(?:\/[a-z0-9-]{1,40}){0,3}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Where inside the shell to land: only a shell screen, plus the ids Click appends after a payment. */
function landing(url: URL) {
  const to = url.searchParams.get('to') ?? '';
  const query = new URLSearchParams();
  const payment = url.searchParams.get('payment_id') ?? '';
  const transaction = url.searchParams.get('transaction_id') ?? '';
  if (UUID.test(payment)) query.set('payment_id', payment);
  if (/^\d{1,20}$/.test(transaction)) query.set('transaction_id', transaction);
  const search = query.toString();
  return `https://med1.uz${SHELL_PATH.test(to) ? to : '/click'}${search ? `?${search}` : ''}`;
}

function redirectTo(target: string, params: Record<string, string | undefined>) {
  // `via` tells the shell it was opened by Click, so it stays closed for the whole visit.
  const hash = new URLSearchParams(Object.entries({ via: 'click', ...params }).filter((pair): pair is [string, string] => !!pair[1])).toString();
  return new Response(null, { status: 302, headers: {
    Location: `${target}#${hash}`,
    'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer',
  } });
}

Deno.serve(async req => {
  if (req.method !== 'GET') return new Response('Method not allowed', { status: 405 });
  const accepted = req.headers.get('accept-theme');
  const acceptedTheme = accepted === 'light' || accepted === 'dark' ? accepted : undefined;
  const language = (req.headers.get('accept-language') ?? '').trim().slice(0, 2).toLowerCase();
  const target = landing(new URL(req.url));
  const redirect = (params: Record<string, string | undefined>) => redirectTo(target, { lang: ['uz', 'ru', 'en'].includes(language) ? language : undefined, ...params });
  const theme = acceptedTheme;
  // Only the launch header counts: never a query string, cookie or client-chosen account.
  const session = Session.safeParse(req.headers.get('web-session'));
  if (!session.success) return redirect({ theme });
  const key = (Deno.env.get('CLICK_MINIAPP_API_KEY') || Deno.env.get('click_mini_app_token') || '').trim();
  if (!key) return redirect({ theme, click: 'unconfigured' });
  try {
    const response = await fetch('https://one-platform.click.uz/merchant/v1/get-user', {
      method: 'GET', redirect: 'error', signal: AbortSignal.timeout(8000),
      headers: { 'X-Miniapp-Api-Key': key, 'X-Click-Web-Session': session.data },
    });
    if (response.status === 401) return redirect({ theme, click: 'expired' });
    if (!response.ok) { console.error('click get-user status', response.status); return redirect({ theme, click: 'error' }); }
    const user = ClickUser.safeParse(await response.json());
    if (!user.success) return redirect({ theme, click: 'error' });
    const clientId = user.data.client_id;

    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const binding = () => db.from('click_accounts').select('user_id').eq('click_client_id', clientId).maybeSingle();
    let { data: bound } = await binding();
    if (!bound) {
      // One dedicated patient account per Click client. It is never matched to an existing
      // account by phone, so a Click session cannot open somebody's professional cabinet.
      const full_name = [user.data.name, user.data.surname].filter(Boolean).join(' ').slice(0, 120);
      const { data: created, error } = await db.auth.admin.createUser({
        email: `click${clientId}.${crypto.randomUUID().slice(0, 8)}@click.med1.uz`, email_confirm: true,
        user_metadata: { full_name, role: 'patient', source: 'click' },
      });
      if (error || !created.user) return redirect({ theme, click: 'error' });
      const { error: bindError } = await db.from('click_accounts').insert({ click_client_id: clientId, user_id: created.user.id });
      if (bindError) {
        // A simultaneous launch bound this client first: keep that account, drop the spare one.
        await db.auth.admin.deleteUser(created.user.id);
        ({ data: bound } = await binding());
        if (!bound) return redirect({ theme, click: 'error' });
      } else bound = { user_id: created.user.id };
    }
    const login = await finishLogin(db, { user_id: bound.user_id, full_name: '', role: 'patient' });
    if (!('hashed_token' in login) || !login.hashed_token) return redirect({ theme, click: 'error' });
    return redirect({ ct: login.hashed_token, theme });
  } catch {
    return redirect({ theme, click: 'error' });
  }
});

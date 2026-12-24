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

function redirect(params: Record<string, string | undefined>) {
  const hash = new URLSearchParams(Object.entries(params).filter((pair): pair is [string, string] => !!pair[1])).toString();
  return new Response(null, { status: 302, headers: {
    Location: hash ? `${SHELL}#${hash}` : SHELL,
    'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer',
  } });
}

Deno.serve(async req => {
  if (req.method !== 'GET') return new Response('Method not allowed', { status: 405 });
  const accepted = req.headers.get('accept-theme');
  const theme = accepted === 'light' || accepted === 'dark' ? accepted : undefined;
  // Only the launch header counts: never a query string, cookie or client-chosen account.
  const session = Session.safeParse(req.headers.get('web-session'));
  if (!session.success) return redirect({ theme });
  const key = Deno.env.get('CLICK_MINIAPP_API_KEY');
  if (!key) return redirect({ theme, click: 'unconfigured' });
  try {
    const response = await fetch('https://one-platform.click.uz/merchant/v1/get-user', {
      method: 'GET', redirect: 'error', signal: AbortSignal.timeout(8000),
      headers: { 'X-Miniapp-Api-Key': key, 'X-Click-Web-Session': session.data },
    });
    if (response.status === 401) return redirect({ theme, click: 'expired' });
    if (!response.ok) return redirect({ theme, click: 'error' });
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

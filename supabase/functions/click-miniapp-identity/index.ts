import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';

const headers = { ...corsHeaders, 'Access-Control-Allow-Headers': `${corsHeaders['Access-Control-Allow-Headers']}, x-click-web-session`, 'Cache-Control': 'private, no-store', 'Content-Type': 'application/json' };
const Session = z.string().uuid();
const ClickUser = z.object({ client_id: z.number().int().positive() });
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'GET') return json({ code: 'METHOD_NOT_ALLOWED' }, 405);
  const session = Session.safeParse(req.headers.get('X-Click-Web-Session'));
  if (!session.success) return json({ code: 'INVALID_SESSION' }, 401);
  const key = (Deno.env.get('CLICK_MINIAPP_API_KEY') || Deno.env.get('click_mini_app_token') || '').trim();
  if (!key) return json({ code: 'MINIAPP_NOT_CONFIGURED' }, 503);
  try {
    // Session is a bearer credential. Verify it with Click on every request;
    // never log it, persist it or return the upstream profile to the browser.
    const response = await fetch('https://one-platform.click.uz/merchant/v1/get-user', {
      method: 'GET', redirect: 'error', signal: AbortSignal.timeout(8000),
      headers: { 'X-Miniapp-Api-Key': key, 'X-Click-Web-Session': session.data },
    });
    if (response.status === 401) return json({ code: 'CLICK_REAUTH_REQUIRED' }, 401);
    if (!response.ok) return json({ code: 'CLICK_UNAVAILABLE' }, 502);
    const user = ClickUser.safeParse(await response.json());
    if (!user.success) return json({ code: 'CLICK_INVALID_RESPONSE' }, 502);
    // Verification is NOT a Med1 JWT or permission to access an existing account.
    return json({ verified: true });
  } catch {
    return json({ code: 'CLICK_UNAVAILABLE' }, 502);
  }
});

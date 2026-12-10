/** FCM is delivered by Android even when the app's WebView is not running. */
import { supabase } from '@/integrations/supabase/client';
import { isNativeApp } from './nativeApp';

export type NativePushStatus = 'idle' | 'registering' | 'ready' | 'denied' | 'failed';
let status: NativePushStatus = 'idle';
let started = false;
let token: string | null = null;
let initializing: Promise<void> | null = null;
const listeners = new Set<() => void>();
export const getNativePushStatus = () => status;
export const subscribeNativePush = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const setStatus = (next: NativePushStatus) => { status = next; listeners.forEach(fn => fn()); };

async function claimToken() {
  if (!token) return;
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return;
  const platform = /iPhone|iPad/i.test(navigator.userAgent) ? 'ios' : 'android';
  const { error } = await supabase.rpc('claim_push_token' as never, { _token: token, _platform: platform } as never);
  if (error) { setStatus('failed'); return; }
  setStatus('ready');
  await syncPushVoice();
}

export async function initNativePush(): Promise<void> {
  if (!isNativeApp()) return;
  if (initializing) return initializing;
  // Reclaim the same OS token after an account change or a failed database write.
  if (started && token) { await claimToken(); return; }
  initializing = (async () => {
    const handles: { remove: () => Promise<void> }[] = [];
    try {
      setStatus('registering');
      const { PushNotifications: p } = await import('@capacitor/push-notifications');
      let perm = await p.checkPermissions();
      if (perm.receive === 'prompt' || perm.receive === 'prompt-with-rationale') perm = await p.requestPermissions();
      if (perm.receive !== 'granted') { setStatus('denied'); return; }
      if (!started) {
        await p.createChannel({ id: 'med_all_push', name: 'Med ALL xabarlari', importance: 5, visibility: 0, vibration: true });
        for (const v of ['kore', 'aoede', 'leda', 'zephyr']) for (const k of ['message', 'transfer', 'wallet', 'ai', 'coin'])
          await p.createChannel({ id: `medall_voice_${v}_${k}`, name: `Med ALL ovozli xabar (${v}, ${k})`, importance: 5, visibility: 0, vibration: true, sound: `medall_${v}_${k}` });
        handles.push(await p.addListener('registration', async ({ value }) => { token = value; await claimToken(); }));
        handles.push(await p.addListener('registrationError', () => { setStatus('failed'); }));
        handles.push(await p.addListener('pushNotificationReceived', ({ id, title, body }) => {
          void import('./voiceNotify').then(m => m.speakNotification(id, title ?? 'Yangi xabar', body));
        }));
        handles.push(await p.addListener('pushNotificationActionPerformed', ({ notification }) => {
          const path = String(notification.data?.path ?? '');
          if (path.startsWith('/') && !path.startsWith('//') && !/[\\\x00-\x1f]/.test(path)) window.location.assign(path);
        }));
        started = true;
      }
      await p.register();
    } catch {
      if (handles.length) { await Promise.all(handles.map(h => h.remove())); started = false; }
      setStatus('failed');
    } finally { initializing = null; }
  })();
  return initializing;
}

/** Sync the account preference without storing private notification content. */
export async function syncPushVoice(): Promise<void> {
  if (!isNativeApp()) return;
  const m = await import('./voiceNotify');
  const voice = m.voiceNotifyOn('general') ? m.getVoiceId() : 'off';
  await supabase.rpc('set_push_voice' as never, { _voice: voice } as never);
}

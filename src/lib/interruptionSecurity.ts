import { isNativeApp } from "./nativeApp";

/** What the phone reports: ringing, a cellular call, an internet (video/voice) call or nothing. */
export type CallState = "idle" | "ringing" | "call" | "voip";

const OWN_CALL_KEY = "med1_own_call_at";
const OWN_CALL_MS = 3 * 60 * 60_000;
/** Med1's own video visit runs in Jitsi; the app must stay usable beside it. */
export const markOwnCall = () => { try { sessionStorage.setItem(OWN_CALL_KEY, String(Date.now())); } catch { /* storage blocked */ } };
const ownCallActive = (now: number) => {
  try { const at = Number(sessionStorage.getItem(OWN_CALL_KEY) ?? 0); return !!at && now - at < OWN_CALL_MS; } catch { return false; }
};

/** Live microphone tracks opened by the app itself (voice input, recordings). */
let liveMicTracks = 0;
let micWatchInstalled = false;
function watchOwnMicrophone() {
  if (micWatchInstalled || typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return;
  micWatchInstalled = true;
  const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = async (constraints?: MediaStreamConstraints) => {
    const stream = await original(constraints);
    for (const track of stream.getAudioTracks()) {
      liveMicTracks += 1;
      let counted = true;
      const release = () => { if (counted) { counted = false; liveMicTracks = Math.max(0, liveMicTracks - 1); } };
      track.addEventListener("ended", release);
      const stop = track.stop.bind(track);
      track.stop = () => { release(); stop(); };
    }
    return stream;
  };
}

/**
 * The app locks for a ringing or active phone call always, and for an internet
 * call only when the audio session is not the app's own microphone or video visit.
 */
export function isForeignCall(state: CallState, ctx: { ownMic: boolean; ownCall: boolean }): boolean {
  if (state === "ringing" || state === "call") return true;
  return state === "voip" && !ctx.ownMic && !ctx.ownCall;
}

export function createInterruptionController(onPause: () => void, onResume: () => void) {
  let paused = false;
  return {
    pause() {
      if (paused) return;
      paused = true;
      onPause();
    },
    resume() {
      if (!paused) return;
      paused = false;
      onResume();
    },
  };
}

type CallStatePlugin = {
  getState(): Promise<{ state: CallState }>;
  addListener(event: "callStateChange", cb: (e: { state: CallState }) => void): Promise<{ remove(): Promise<void> }>;
};

/**
 * Locks the visible app while a phone/video call is ringing or in progress and
 * releases it when the call ends. Plain app switching no longer flashes the lock;
 * screenshots and the recent-apps preview stay hidden by the global screen protection.
 */
export async function registerInterruptionSecurity(onPause: () => void, onResume: () => void): Promise<() => void> {
  if (!isNativeApp()) return () => {};
  watchOwnMicrophone();
  const events = createInterruptionController(onPause, onResume);
  const apply = (state: CallState) => {
    if (isForeignCall(state, { ownMic: liveMicTracks > 0, ownCall: ownCallActive(Date.now()) })) events.pause();
    else events.resume();
  };
  const removers: Array<() => void> = [];
  try {
    const { registerPlugin } = await import("@capacitor/core");
    // Wrapped in an object: a plugin proxy must never be a Promise resolution value.
    const box = { p: registerPlugin<CallStatePlugin>("CallState") };
    const check = () => box.p.getState().then((r) => apply(r.state)).catch(() => { /* app build without call detection */ });
    const handle = await box.p.addListener("callStateChange", (e) => apply(e.state));
    removers.push(() => void handle.remove());
    const { App } = await import("@capacitor/app");
    const resumeHandle = await App.addListener("resume", () => void check());
    removers.push(() => void resumeHandle.remove());
    await check();
  } catch { /* an older app build has no call detection */ }
  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    removers.forEach((remove) => remove());
  };
}

# Native integration rules
- Connectivity counts any HTTP or opaque no-cors reply from a remote host as online (native probes public med1.uz, then a backup host; web probes its own origin), never bundled localhost files, because preview hosts answer 401 and med1.uz sends no CORS headers.
- Biometric authentication uses one shared in-flight prompt and excludes its background transition from auto-lock, preventing Android prompt cancellation races.
- Native Google failures stay in the app; never silently replace account-picker errors with browser login.
- Native push reclaims the OS token on account hydration and exposes permission/claim failures; OS FCM delivery replaces a perpetually running WebView.
- Account role helpers distinguish authorized role lists from the active display choice; phone login failures stay on login rather than implying registration.
- Global native screen protection must not be disabled by the last sensitive screen unmounting; call interruptions preserve the route and resume automatically after the security overlay.
- Closed-app spoken notifications use matching v2 channel IDs in `nativePush.ts` and `emedinfo-bot`, with MP3 resources copied by `scripts/patch-android.mjs`; changing one side requires changing and testing both.
- The Android `CallState` plugin is generated and registered in MainActivity by `scripts/patch-android.mjs` and reads only the audio mode, because phone-state permissions are not justified for Play review; `interruptionSecurity.ts` ignores internet-call mode during the app's own microphone use or Jitsi visit.

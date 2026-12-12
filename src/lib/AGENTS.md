# Native integration rules
- Connectivity counts any HTTP or opaque no-cors reply from a remote host as online (native probes public med1.uz, then a backup host; web probes its own origin), never bundled localhost files, because preview hosts answer 401 and med1.uz sends no CORS headers.
- Biometric authentication uses one shared in-flight prompt and excludes its background transition from auto-lock, preventing Android prompt cancellation races.
- Native Google failures stay in the app; never silently replace account-picker errors with browser login.
- Native push reclaims the OS token on account hydration and exposes permission/claim failures; OS FCM delivery replaces a perpetually running WebView.
- Account role helpers distinguish authorized role lists from the active display choice; phone login failures stay on login rather than implying registration.

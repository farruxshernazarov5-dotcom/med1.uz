# Native integration rules
- Connectivity probes public HTTPS robots content, never bundled localhost files; OS connection flags alone do not prove internet access.
- Biometric authentication uses one shared in-flight prompt and excludes its background transition from auto-lock, preventing Android prompt cancellation races.
- Native Google failures stay in the app; never silently replace account-picker errors with browser login.
- Native push reclaims the OS token on account hydration and exposes permission/claim failures; OS FCM delivery replaces a perpetually running WebView.

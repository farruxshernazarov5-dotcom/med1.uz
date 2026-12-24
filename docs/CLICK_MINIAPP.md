# Med1.uz — Click MiniApp readiness

Official references (rechecked 2026-12-24):
- https://one-platform.click.uz/merchant-docs/reference#frontend/description/introduction
- https://one-platform.click.uz/merchant-docs-frontend-json
- https://one-platform.click.uz/merchant-docs-sdk-json
- SDK CDN: https://s3.click.uz/click-one-backend/miniapp-sdk.js (currently 1.0.2)

## Implemented

The `/click/*` namespace now has a closed, lightweight first-stage AI catalogue. It has no website header/footer, Business menu, account menu, advertisements, cookie banner, external links or website routes. Catalogue cards open `/click/ai/<catalogue-id>`; `/click/test` and `/click/help` stay inside the shell. Old `/click/profile` and `/click/appointments` entries return to the catalogue. Routes outside `/click` keep their existing behavior.

This first stage deliberately does not execute AI requests or take payments. There are no Google/Microsoft/email/phone sign-in controls. A Med1 browser login is never treated as Click identity. The test service is visibly priced at **1 000 UZS** and marked inactive; pressing a disabled button cannot create an invoice. Existing website billing and Prepare/Complete callbacks are unchanged.

`click-miniapp-identity` validates a UUID bearer session and calls `GET https://one-platform.click.uz/merchant/v1/get-user` server-side with `X-Click-Web-Session` and `X-Miniapp-Api-Key`. It returns only `{ verified: true }`, never the Click profile, phone, account IDs or a Med1 login token. All responses use `private, no-store`; no upstream payloads or session values are logged. The dedicated `CLICK_MINIAPP_API_KEY` is not currently configured. Billing secret keys are NOT this API key.

`/admin/partners/click` is unchanged; its existing attribution and requests are not proof of Click identity.

The deferred CDN script in `index.html` exposes `window.ClickSDK`. A single native-host handshake runs through `init()`; `ready()` runs after React commits its first screen. The site's existing login is unchanged. Loading the SDK in a normal browser does not activate MiniApp mode: the native Android/iOS transport and successful handshake are required.

Host `context.theme` temporarily overrides the theme through the existing theme provider. It does not overwrite `med1-theme`. `getClickMiniAppState()` exposes platform/theme; `getClickWebSession()` reads the optional per-request session handoff without storing or logging it. No Click session is trusted as a Med1 login.

Recognized Click invoice URLs opened through `openCheckout()` are adapted in MiniApp mode. Amount, service, merchant and transaction fields remain server-owned; Payme and ordinary web/Capacitor checkout behavior remain unchanged. Payment success continues to rely on the existing signature-verified Prepare/Complete callbacks, never a return URL parameter.

## Hosting handoff required

Click sends launch context as **HTTP request headers**: `web-session`, `accept-theme`, `accept-platform`, `Accept-Language`. JavaScript in a static Vite SPA cannot read its initial request headers. The current static hosting does not automatically expose them. Do not fake session detection using URL parameters, localStorage or a second unrelated request.

When launching behind a request-aware hosting layer/reverse proxy, insert these meta tags into the HTML head **per initial request**, before serving it:

```html
<meta name="click-web-session" content="VALIDATED_REQUEST_SESSION_UUID">
<meta name="click-accept-theme" content="light">
<meta name="click-miniapp-service-id" content="DEDICATED_MINIAPP_SERVICE_ID">
```

The placeholders above describe deployment inputs, not credentials to commit. Allow only a UUID for the session, `light`/`dark` for theme, and digits for Service ID; HTML-escape all inserted values. Responses containing sessions must use `Cache-Control: private, no-store` and bypass shared CDN caches. Do not insert Click API keys, merchant secret keys or user profiles into HTML. The shell can now request server-side session verification. Auto-login/account binding and payment authorization remain a separate guarded integration; verification alone must not grant access to a Med1 account.

## MiniApp billing (implemented 2026-12-11)

Dedicated credentials are stored only as backend secrets: `CLICK_MINIAPP_SERVICE_ID`, `CLICK_MINIAPP_MERCHANT_ID`, `CLICK_MINIAPP_SECRET_KEY`, `CLICK_MINIAPP_MERCHANT_USER_ID`. Website `CLICK_*` secrets are unchanged.
- Client sends only `channel: "miniapp"` after a successful native handshake; `click-create-invoice` builds the invoice with MiniApp IDs and stores `metadata.click_channel`.
- `click-prepare`/`click-complete` select the secret by the callback `service_id`, verify the MD5 signature, and reject a payment whose stored channel differs from the signing service. Unknown service IDs get `-3`.
- `click-fiscal` uses the payment's channel credentials.

## Before enabling real MiniApp payments

1. Agree MiniApp billing/fiscalization with Click (Didox). Click requires a **new, separate MiniApp Service ID**; existing website Service IDs cannot be reused.
2. Configure the invoice backend with the issued service/merchant credentials through the secure secret store, without breaking existing web billing. Declare the matching public MiniApp Service ID in the hosting meta above. Until it matches the server-issued invoice, MiniApp checkout deliberately refuses to redirect. Never replace a Service ID client-side: that would desynchronize callback signature verification.
3. Confirm the existing Prepare/Complete HTTPS callbacks, server IP/port whitelist and fiscalization; ask Click to activate the issued MiniApp service.
4. Register the Med1 MiniApp URL and test in real Click iOS/Android. No test IDs are supplied by Click's current docs.

## Payment deep link

```text
https://my.click.uz/services/pay/?service_id=...&merchant_id=...&amount=...&transaction_param=...&return_url=ENCODED_RETURN
```

`ENCODED_RETURN` is URL-encoded once by the outer checkout query. Before that encoding, it is:

```text
https://my.click.uz/app/webView?auth=true&hide_cross=false&show_header=true&url=ENCODED_MED1_URL
```

The inner `url` is last and includes an encoded trailing `transaction_id=`; existing Med1 return queries are preserved. `show_header=true` retains the Click top bar. Updated official documentation requires the registered MiniApp `mid` explicitly and says the platform will not add it. The existing legacy adapter has no `mid`; do NOT enable first-stage payments until a Click-only adapter includes the issued MiniApp ID and launch-matching `hide_cross`, `auth`, and `show_header`. No guessed MiniApp ID is committed. The transaction ID received on return is informational only, not proof of payment.

## Verification

Run `bunx vitest run src/lib/clickMiniApp.test.ts`. Browser checks should cover a normal page, successful Android/iOS handshake, ready after render, failed handshake, dark/light host themes and encoded payment return. Browser bridge mocks test the contract, not real Click hosting/session forwarding or actual money movement. Those require the registered MiniApp, dedicated credentials and real-device launch.

## Stage-one hosting and authorization handoff (2026-12-24)

### Required deployment inputs

- Register a dedicated HTTPS `/click` entry behind a request-aware VDS/reverse-proxy handler; keep all other paths on their existing hosting unchanged. A static redirect to the SPA cannot transfer launch headers.
- Obtain the MiniApp **API key** from Click One and save it privately as `CLICK_MINIAPP_API_KEY` in Project Settings → Secrets. This is distinct from `CLICK_MINIAPP_SECRET_KEY` used for billing signatures.
- Obtain the actual MiniApp ID (`mid`) and launch flags from Click. MiniApp Service ID and Merchant ID are separate identifiers.

### Request-aware handler contract

1. Only process GET HTML requests under `/click` or `/click/`. Read the initial `web-session` header; support `X-Click-Web-Session` only if agreed with Click. Reject conflicting values. Do not take the session from a query string, client account ID or existing Med1 cookie.
2. Accept one UUID and one allowlisted theme (`light`/`dark`); validate the dedicated numeric Service ID from deployment configuration, not caller input. Strip any pre-existing Click meta tags from the upstream SPA HTML, then insert the three documented meta tags with HTML escaping. Missing/invalid session means no session tag: the shell remains in a non-paying state.
3. Serve the same hashed Vite assets, rewriting ONLY the HTML for the Click namespace. Set `Cache-Control: private, no-store`, bypass all shared caches for that HTML, never cache a response under a session-insensitive key, and exclude bearer headers from access/APM/error logs. Use HTTPS and a restrictive referrer policy. Do not copy private keys or the user profile into HTML.
4. The shell passes the in-memory session to `click-miniapp-identity`; that function verifies it directly with Click. Verification failure/expiry never falls back to website login. Click docs state a 30-minute session life; a 401 tells the user to reopen Click.
5. Before paid execution, implement a separate server-owned Click-client-ID → dedicated patient principal binding, with database uniqueness and no phone-only automatic linking to existing professional accounts. Existing account linking requires an independently proven Med1 session and explicit consent. Store no raw web-session. Issue a short-lived, audience-bound authorization only after live verification; keep this separate from ordinary website sign-in.

### Paid test-service handoff (not enabled)

- Add a server-owned catalogue record for `click-test` with amount **1000 UZS**; the client sends the service code, not an authoritative amount. No production order was created in this stage.
- The verified Click principal must authorize an existing server-owned invoice, using the dedicated MiniApp credentials and the existing signature-checked `click-prepare`/`click-complete` chain. Never call the current Med1-JWT invoice creator with a Click session or anonymous key as a substitute.
- Any shared `click-create-invoice` extension must be explicitly MiniApp-only and continue enforcing unchanged website pricing, consent and contract rules. Retry must reuse one pending invoice for the same owner/service/channel.
- Return into `/click/test` with an opaque payment UUID, an explicitly issued `mid`, and launch-matching flags. Keep the inner URL last and doubly encode it as documented. Read payment state server-side for the verified owner; query parameters and SDK handshake are not settlement proof.
- Exercise one real **1 000 UZS** payment only after Click activates the dedicated service, static-IP allowlisting and fiscalization. Click docs do not supply sandbox billing IDs; do not silently use website service IDs.

### Technical-failure refund procedure

1. Reconcile the server invoice and signed Complete callback; distinguish unpaid/pending from genuinely paid. A timeout or return URL never triggers a refund by itself.
2. If paid but fulfilment failed, record an owner-scoped support case with the payment UUID and a fixed technical-failure reason; do not expose other users' payments or ask for card numbers/session tokens.
3. An authorized operator checks the transaction in Click Merchant/Click Business and requests cancellation/refund there (supported by the official frontend documentation). This stage has no invented refund API and does not mark a payment refunded locally before provider confirmation.
4. Reconcile the provider-confirmed reversal through the existing guarded refund/ledger flow, revoke any granted benefit once, and send the existing payment-status notification. Make repeated callbacks/actions idempotent; retain a minimal audit of payment ID, status, timestamp and operator, not keys or raw Click profiles.
5. Test paid→failed→provider-refunded and repeated reversal before enabling the paid test button. Until verified, show a pending support state rather than claiming instant/automatic refund or a guaranteed timeframe.

### Acceptance checks completed in this stage

Automated tests cover catalogue-ID allowlisting, rejected website/external paths and the 1 000 UZS constant. Browser checks cover desktop/mobile catalogue, internal details/help/back navigation, inactive Click-only test payment and old Click cabinet redirects. These checks do not prove a real Click session, money movement or refund; those require the deployment inputs above and a real Click launch.

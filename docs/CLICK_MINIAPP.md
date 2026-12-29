# Med1.uz — Click MiniApp readiness

Official references (rechecked 2026-12-24):
- https://one-platform.click.uz/merchant-docs/reference#frontend/description/introduction
- https://one-platform.click.uz/merchant-docs-frontend-json
- https://one-platform.click.uz/merchant-docs-sdk-json
- SDK CDN: https://s3.click.uz/click-one-backend/miniapp-sdk.js (currently 1.0.2)

## Implemented

`/click/*` is one closed shell (`src/pages/ClickMiniAppPage.tsx`, screens in `src/lib/clickShell.ts`). It has its own header and bottom menu (Xizmatlar, Qabullar, Med AI, Profil, Yordam) and no website header/footer, old Click menu, Business tab, advertisements, cookie banner or login form.

- **AI services**: `/click/ai/<catalogue-id>` renders the same page component the website uses, with its "?" explainer. All 23 catalogue services are mapped in `src/components/click/ClickAiHost.tsx`.
- **Appointments / profile**: `/click/appointments`, `/click/profile` render the existing mobile pages.
- **Help, legal**: `/click/help`, `/click/legal`, `/click/legal/{terms,privacy,disclaimer}`.
- **Onboarding**: four steps; a first-time visitor must accept the three documents on step 4 (stored per device).
- **Test payment**: `/click/test` records a 1 000 UZS rehearsal (`click_test_payments`, RPCs `click_test_pay` / `click_test_refund`). No Click billing call and no money movement; it is not proof of the real Prepare/Complete chain.
- **Refund**: `/click/refund` lists the account's real Click payments and files an owner-scoped refund request (`click_partner_requests`), answered in `/admin/partners/click`. The reversal itself is still done by an operator in Click Merchant / Click Business and then reconciled through the guarded refund flow.
- **Containment**: `ClickContainment` (`src/lib/clickShellContext.tsx`) wraps the router navigator, so every Link, `navigate()` and plain anchor inside the shell either opens its shell screen (`clickShellTarget`) or is refused with a notice. Inside a real Click handshake, `ClickHostGuard` in `App.tsx` also sends any website address back into the shell.

## Sign-in through Click (entry function)

The backend function `click-miniapp-entry` is the request-aware entry: register `${VITE_SUPABASE_URL}/functions/v1/click-miniapp-entry` (directly, or behind the existing static-IP proxy forwarding the `web-session` and `accept-theme` headers) as the MiniApp URL in Click One. It:

1. reads only the `web-session` launch header (never a query string or cookie);
2. verifies it with `GET /merchant/v1/get-user` using `CLICK_MINIAPP_API_KEY` or the existing `click_mini_app_token` secret;
3. finds or creates one dedicated patient account for that `client_id` (`click_accounts`, service-only). It never links by phone to an existing account;
4. redirects to `https://med1.uz/click#ct=<single-use token>&theme=<light|dark>`. The shell removes the fragment at once and signs in with the token.

Without the API key it redirects with `click=unconfigured`; an expired session gives `click=expired`. Both leave the shell open with account screens gated and no login form. The saved `click_mini_app_token` is accepted as the API key. Verified so far: redirects for missing/invalid header, missing key, ignored query parameter and an upstream Click rejection with a fake session. NOT verified: a real Click launch and the account-creation path.

The older meta-tag handoff below remains a valid alternative when a VDS serves `/click` itself.

`click-miniapp-identity` validates a UUID bearer session and calls `GET https://one-platform.click.uz/merchant/v1/get-user` server-side with `X-Click-Web-Session` and `X-Miniapp-Api-Key`. It returns only `{ verified: true }`, never the Click profile, phone, account IDs or a Med1 login token. All responses use `private, no-store`; no upstream payloads or session values are logged. The token is read from `CLICK_MINIAPP_API_KEY` or the configured `click_mini_app_token`. Billing secret keys are NOT this API key.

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
- The MiniApp **API key** from Click One is saved privately as `click_mini_app_token` and can also be named `CLICK_MINIAPP_API_KEY`. This is distinct from `CLICK_MINIAPP_SECRET_KEY` used for billing signatures.
- The public MiniApp ID is configured as `CLICK_MINIAPP_ID = "117255"` in `_shared/clickLinks.ts`; an environment value can override it. MiniApp Service ID and Merchant ID are separate identifiers. Launch flags still must match Click One.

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


## Med Coin, help and navigation inside the shell (2026-12-24)

- `/click/coins` (`ClickCoins`) shows the Med Coin balance, per-request costs and the active `payment_packages`; purchase calls `click-create-invoice` with `channel: "miniapp"` and `package_code`, so it returns 503 until the MiniApp Service ID is configured. `/ai-subscription`, `/ai-payment` and `/pricing` links open this screen.
- Each AI screen's title bar holds the photo explainer (`AIServiceHelpButton header`), shown at every width and auto-played once per service after onboarding.
- `DoctorRecommendations` and `Breadcrumb` render nothing inside the shell.
- The catalogue title bar has a `Click` button calling `returnToClick()` (SDK `close`).
- Inside the shell `PaymentMethodPicker` offers Click only and `ClickPayButton` drops Nasiya; links with no shell screen get the `#click-unavailable` marker and are hidden by `[data-click-shell]` in `index.css`.

## Conclusions, documents, languages and prices (2026-12-24)

- `/click/results` (`ClickResults`) lists the server-saved AI answers of the account with a per-service filter, PDF download and delete. `ai-doctor-chat` now saves its streamed answer like the other AI functions.
- Shell screens are trilingual through `useClickTr()`; the language switch is on the catalogue and the onboarding.
- Five MiniApp-only documents (`terms`, `privacy`, `disclaimer`, `payments`, `coins`) live in `src/data/clickLegalDocs.ts`; the catalogue footer links each one and shows the company requisites.
- Help holds 52 questions (`src/data/clickFaq.ts`) with category chips and search.
- Click-only Med Coin packages: `click_coin_40` 18 000, `click_coin_200` 69 000, `click_coin_500` 139 000 so‘m (kind `med_coin_click`).


## Payment link aligned with the official guide, section 2 «Оплаты» (2026-12-29)

Reference: https://one-platform.click.uz/merchant-docs/reference#frontend/description/2-оплаты. This section supersedes the older "Payment deep link" and "Paid test-service handoff" notes above.

- `click-create-invoice` builds the whole MiniApp link on the server (`miniAppReturnUrl` in `_shared/click.ts`): `https://my.click.uz/services/pay/?service_id&merchant_id&amount&transaction_param&return_url`, where `return_url` is `https://my.click.uz/app/webView?mid=<CLICK_MINIAPP_ID>&auth=true&hide_cross=true&show_header=true&url=<page>` with the page last, ending in `transaction_id=`, and the whole value URL-encoded. The browser no longer rewrites it, so paying does not depend on the SDK handshake.
- The page is the entry function with `to=<shell screen>&payment_id=<uuid>`: Click reopens the WebView with a new `web-session`, the entry signs the payer back in and lands on that screen. `to` accepts only `/click/...` screens. `CLICK_MINIAPP_ENTRY_URL` (optional, public) replaces the function address when a proxy on a Med1 domain forwards the launch headers.
- `auth`, `show_header` and `hide_cross` must equal the MiniApp's «Настройка запуска» in Click One. The values are the guide's example; change them in `miniAppReturnUrl` if the cabinet differs.
- The entry adds `via=click` and the `Accept-Language` language to the fragment. `via=click` keeps the tab inside the shell (`openedByClick`) even without the SDK handshake; `returnToClick()` never opens another website.
- `CLICK_MINIAPP_ID` is the public value `117255`; `resolveClickMiniAppId` uses it unless a deployment environment value overrides it. The authorization token is read from `CLICK_MINIAPP_API_KEY` or `click_mini_app_token`. The MiniApp address registered in Click One must be the entry function, otherwise no `web-session` reaches the server and nobody is signed in.

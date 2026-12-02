# Uzum Nasiya production

- API is pinned to https://merchants-api.uzumnasiya.uz. The production token is read only from `UZUM_NASIYA_API_TOKEN`; it is never returned, logged, or stored in client code.
- Sandbox now reads a separate `UZUM_NASIYA_SANDBOX_API_TOKEN`. Do not send the production token to the test server. Existing sandbox contract history is not production history.
- Three months: service price × 1.13, rounded to so‘m, computed server-side. Six/twelve months: base service price, then the bank tariff. Customers see final totals, not internal surcharge percentages.
- The shared payment panel shows 3/6/12 months, requests buyer eligibility and bank calculation, displays the bank total, then requests fresh legal consent before creating a contract. No alternate period is silently selected for production debt.
- Bank WebView owns identification, OTP signing, the binding payment schedule, and collection of monthly installments. MED ALL never collects bank OTP or invents payment dates.
- Products currently use category=12, unit_id=1 from the previously tested integration. Bank merchant validation may reject them; merchant-specific category/unit changes must be confirmed by the bank.
- Quotes, numeric external order IDs and contracts persist server-side in owner-scoped `nasiya_checkouts`. Creation is claimed once; ambiguous network results block another contract and require reconciliation in the merchant cabinet. No automatic create retry.
- A returned browser callback is only navigation. The authenticated check action reads the bank status; status 2 triggers merchant confirm and a second authoritative status read. Only status 1 authorizes atomic settlement and existing service fulfillment. Bank decline, new/unsigned and cancelled contracts do not grant services.
- `platform_payments.amount` remains the base service amount so a wallet top-up never credits the financed surcharge as cash. Metadata records the bank total/term separately; the customer confirmation screen shows both.
- Bank status checks run on checkout return and while the customer watches the payment screen, with bounded polling. There is no background reconciliation job yet: closed-app contracts may remain pending until the customer returns or operations reconcile them.
- Production debt creation and actual bank signing must be completed by an authorized customer in the bank WebView. Development verification must not create real debt or use the sandbox static OTP in production.

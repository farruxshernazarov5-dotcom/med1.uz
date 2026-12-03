# Payment flows

- Bank-confirmed Nasiya acts are archived in private nasiya-documents storage via uzum-nasiya; creation/confirmation source URLs persist server-side before status reads, owner-only short-lived downloads and atomic first-archive notifications reuse Telegram/FCM forwarding (including push-only accounts), avoiding lost acts, public links and duplicate alerts.

- Production Nasiya uses the uzumnasiya.uz-validated UZUM_NASIYA_API_URL (defaulting to https://merchants-api.uzumnasiya.uz) and UZUM_NASIYA_API_TOKEN; sandbox uses the pinned unfintech.uz host and a separate UZUM_NASIYA_SANDBOX_API_TOKEN, preventing live credentials and test contracts from mixing.
- NasiyaPaymentPanel owns bank quote/term/signing flows for all payment surfaces; immutable owner-scoped nasiya_checkouts and service-only settlement RPCs prevent callback forgery, repeated debt creation and duplicate fulfillment.
- Term/phone changes automatically request a debounced bank quote and discard stale responses; monthly amounts are labelled averages of the bank total, because exact schedules and rounding belong to the bank.
- Restored signing links require a fresh bank status read and flag drafts older than 10 minutes; explicit renewal tries `/contracts/cancel` and when production rejects cancelling unsigned `status=0` drafts (`Полная отмена невозможна`), re-verifies `status=0 && !is_signed` before closing locally and blocks future merchant confirmation on cancelled checkouts, preventing both trapped expired links and duplicate debt.

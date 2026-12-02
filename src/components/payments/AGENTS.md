# Payment flows

- Production Nasiya uses the uzumnasiya.uz-validated UZUM_NASIYA_API_URL (defaulting to https://merchants-api.uzumnasiya.uz) and UZUM_NASIYA_API_TOKEN; sandbox uses the pinned unfintech.uz host and a separate UZUM_NASIYA_SANDBOX_API_TOKEN, preventing live credentials and test contracts from mixing.
- NasiyaPaymentPanel owns bank quote/term/signing flows for all payment surfaces; immutable owner-scoped nasiya_checkouts and service-only settlement RPCs prevent callback forgery, repeated debt creation and duplicate fulfillment.
- Term/phone changes automatically request a debounced bank quote and discard stale responses; monthly amounts are labelled averages of the bank total, because exact schedules and rounding belong to the bank.
- Restored signing links require a fresh bank status read; explicit renewal cancels only unsigned pending contracts using the bank order ID and verifies status 5 before another quote, preventing duplicate debt after activation expiry.

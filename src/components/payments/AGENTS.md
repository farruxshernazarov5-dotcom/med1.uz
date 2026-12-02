# Payment flows

- Production Nasiya uses the pinned production API and UZUM_NASIYA_API_TOKEN; sandbox uses a separate UZUM_NASIYA_SANDBOX_API_TOKEN, preventing live credentials and test contracts from mixing.
- NasiyaPaymentPanel owns bank quote/term/signing flows for all payment surfaces; immutable owner-scoped nasiya_checkouts and service-only settlement RPCs prevent callback forgery, repeated debt creation and duplicate fulfillment.
- Term/phone changes automatically request a debounced bank quote and discard stale responses; monthly amounts are labelled averages of the bank total, because exact schedules and rounding belong to the bank.

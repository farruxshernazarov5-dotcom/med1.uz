# Uzum Nasiya sandbox

The admin-only `uzum-nasiya-admin` function reads the separate `UZUM_NASIYA_SANDBOX_API_TOKEN` from server secrets. Never copy it into browser code, logs, payload dumps or screenshots. It is separate from Uzum Bank Merchant credentials.

The endpoint is pinned to `https://merchants-api.unfintech.uz` and the buyer to the provider-supplied test number. Production checkout remains unchanged and must not become available simply because a sandbox token exists.

In `/admin/payment-sandbox`, check the test buyer, enter the base price and the provider's category/unit IDs, then create a test contract. These IDs are intentionally not fabricated or taken as approved merchant configuration from examples.

Server flow: `/api/v1/buyers/check-status` → `/api/v1/orders/calculate` → `/api/v1/orders`. Only verified buyers with a limit and an available three-month tariff matching the existing agreed total are eligible. Base price is passed to the provider; no second markup is added. Missing/mismatching tariffs stop creation.

Returned signing/registration URLs must be HTTPS on the documented provider domains. Open the bank's WebView to complete its test confirmation; OTP is entered only there, never collected/stored by MED ALL. Creation alone is not activation or payment. No wallet credit, referral reward, production payment or automatic contract confirmation occurs.

The button locks after creation or an ambiguous creation result. There is no automatic retry. Check the bank's orders before starting another test after a timeout or refusal during creation. `ext_order_id` is a unique test reference, not a claimed guarantee of provider idempotency.

Reference: https://developer.uzumbank.uz/nasiya/ (Partner API 1.0.2).
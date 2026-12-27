# Click MiniApp shell rules

- Click shell copy is written as `useClickTr()` (uz, ru, en) triples beside its markup; its legal documents (`clickLegalDocs.ts`) and FAQ (`clickFaq.ts`) are MiniApp-specific data, so the website's versioned documents and translations are never altered for Click.
- Click MiniApp Med Coin packages are `payment_packages` rows of kind `med_coin_click` with their own prices; website and wallet purchases read only `med_coin`, so the two price lists cannot leak into each other.
- Saved AI answers come only from the server (`saveAssistantHistory` after the response completes); Click reads them in `ClickResults` and reuses `downloadAiReport` for PDF.
- Homepage, mobile shell, launch splash and website-only overlays are lazy imports excluded from Click startup, so hidden website UI does not delay the partner entry.
- Every AI service in the shell opens through `ClickHealthConsent`: who it is for (self or child) and the separate health-data statements from `clickHealthData.ts`; the agreed text is an insert-only `click_health_consents` row stamped by the server and withdrawn only through `click_revoke_health_consent`, because Click requires this consent apart from the general terms.

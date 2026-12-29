# Mobile UI Rules

- The patient mobile shell owns global navigation, AI sheets, connectivity feedback, and the mobile services hub so shared web pages remain unchanged.
- Mobile service navigation uses `src/data/mobileServiceCatalog.ts` as the single route inventory shared by the catalogue, home shortcuts, and AI hub, preventing link drift.
- Mobile service cards use `mobileServiceImages.ts`, while each educational detail uses four service-specific generated frames and copy from `mobileServiceStories.ts`, preventing generic visual reuse.
- Mobile service education is presented through the shared catalogue detail overlay, so every service keeps one visual explanation and canonical destination.
- Fixed bottom-anchored overlays (cookie/geo banners, floating dock) must clear the mobile bottom navigation by using `bottom-16`/`bottom-20` with an `lg:` reset.
- The mobile "Foydali maslahatlar" hub reads its menus, frames and phrases only from `src/data/mobileTipsCatalog.ts`, keeping cards, stories and onboarding in sync.
- Mobile Profile uses `mobileProfileCatalog.ts` for menu identity and three generated photo frames; reuse existing account-backed patient components in profile sections rather than duplicating medical or payment logic.
- Mobile Profile security exposes real Auth password updates and other-session sign-out; never present mock devices or mock login history as account security records.
- Mobile role education reads one role catalogue and generated triptych per role, so registration choices, destinations, plans, and help stories cannot drift.
- The Med ALL Business edge tab (`BusinessEdgeTab`) is the single entry to the 10 roles and the classifieds board on web and app, reusing `RoleGrid`/`RoleStoryDialog`; it stays available on the shared mobile home, which omits only the duplicate inline role grid.
- Native back goes through `goBackSafe`; cold native launches stay on Home without a last-screen redirect, while explicit deep links and notification taps still open their requested route.
- Native screenshot protection has a process-wide holder in `secureScreen.ts`, and phone/video calls or app switching show `InterruptionSecurityGate` before automatically resuming the preserved route.
- The animated launch screen (LaunchSplash) renders at the app root; it plays on every native launch and once per web session, and skips /click, so it never blocks partner entries.
- Hosted safety image pointers resolve through assetUrl in bundled native apps, because the device's localhost does not serve Lovable CDN paths.
- The shared mobile home (`home/MobileNativeHome.tsx`) renders in the native app and on phone-web viewports below 1024 px; the desktop website home stays untouched, and its location (`homeLocation.ts`) drives ads, health weather and directory links.
- Mobile brand positions (home header, first-launch onboarding) show the Med1.uz logo asset with the "Med1.uz" wordmark, matching the desktop header; the MED ALL wordmark stays only where it names the app itself.

- Mobile home partner advertisements reuse `paymentGuides` and its canonical detail routes, remaining labelled and separate from organic classifieds so service availability is not invented.
- Mobile home uses symmetric section gutters without a page-wide Business offset; its edge tab fits inside the gutter on phones, keeping cards wide and text unobstructed.
- Home engagement additions preserve existing blocks; symptom drafts use navigation state, public Reels load on approach and playback only on selection, and referral reads reuse existing owner codes without creating them on page view, preventing sensitive URL/storage leakage and unnecessary work.
- Home header weather shortcuts and below-gauge advice share one weather state and detail sheet, preventing duplicate requests and mismatched location data.
- Returning to the native app opens Home through `resumeHome.ts` (pure `shouldReturnHome`); app-started external flows call `beginExternalFlow()` and unsent input, pickers, auth/Click routes and notification destinations keep their screen, because a blanket redirect loses codes, payments and photos.
- `InterruptionSecurityGate` locks only for a real ringing/active call reported by the native `CallState` plugin, never for plain pause/resume, because pause events cannot tell a call from app switching and flashed on every return.
- "Parhez va harakat" (home block and the `/nutrition`, `/sport`, `/wellness/results` pages) keeps its rules as pure tested functions in `src/lib/wellness/`, stores meals, water and workouts as `health_records` types and weight/glucose in `patient_health_logs`, and styles only with the `pn-*` tokens, so the diary shares one source with the food scanner and family monitoring and looks the same in both themes.
- A diet table becomes "confirmed" only through `review_diet_plan` run by the doctor the patient asked; clients can insert only `suggested` rows in `diet_plans`, so the app can never present its own suggestion as a doctor's decision.

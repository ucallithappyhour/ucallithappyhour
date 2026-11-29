# Android release checklist

## Work prepared in this change

- Android project using the existing web application and brand assets.
- Debug installation package and unsigned release-bundle build configuration.
- Target API 36, HTTPS-only native network policy, and Custom Tab fallback.
- Signing configuration that reads private material from environment variables.
- Website Digital Asset Links endpoint, which grants no ownership until actual certificate fingerprints are configured.
- Play Store copy, icon, feature graphic, data inventory, and test plan.
- Published privacy and email-based deletion-request pages and in-app links, with Google website verification complete; see `privacy-and-verification-review.md` for status and the request-handling process.

## Account and publication gates

- [ ] Google approves an accepted organization registration document and the representative's identity.
- [ ] Review the organization's current legal name/address against the document, D&B record, and payments profile.
- [x] Verify the organization website through Search Console and Google Play Console (November 29, 2026).
- [x] Declare the account as a trader and save the approved public-profile consent and local-law self-certification (November 29, 2026). Each future app still needs its app-level confirmation and Terms of Service link where applicable.
- [ ] Verify phone numbers after Google's organization/identity prerequisites are satisfied.
- [ ] Create the Play application with package `com.ucallithappyhour.app` once account verification enables that action.
- [ ] Create and privately back up the owner-controlled upload keystore; enable Play App Signing.
- [ ] Add the actual Play app signing certificate SHA-256 fingerprint to `android/app-link-config.json` and deploy the website endpoint.
- [ ] Build a signed release AAB, upload it to a test track, and test that Play-installed build.

## Payments, privacy, and app content

- [ ] Resolve artist onboarding payments. Current `/register` links to Stripe for access to the artist service. TWA packaging does not exempt that flow from Play's Payments policy. Review the current paths and release options in `android-payment-options.md`, then choose the Android onboarding/payment approach before implementation and submission.
- [ ] Review direct performer tips separately from artist-service fees. Peer-to-peer payments and physical live services have different treatment; the app must not misdescribe a digital-service fee as a tip.
- [x] Publish the reviewed privacy policy covering the website and Android app at `https://www.ucallithappyhour.com/privacy`.
- [x] Publish the account-and-associated-data deletion request page and in-app links at `https://www.ucallithappyhour.com/delete-account`.
- [ ] Validate the actual ownership-verification and deletion process using a designated test account before final Play declarations. Requests require manual handling through the support inbox.
- [ ] Complete Data safety with verified collection, sharing, purpose, retention, and deletion answers. The existing website's analytics and account collection still count inside a TWA.
- [ ] Provide any review access needed for artist-only functionality, without placing production credentials in the repository.
- [ ] Complete content rating, target audience, countries, ads, and other relevant Play declarations.
- [ ] Upload real Android phone screenshots and reviewed listing assets.

## Device test plan

### Owner-reported device check — November 29, 2026

The owner installed `UCallItHappyHour-Test.apk` on his 2024 Motorola Android phone and reported that it operates smoothly. The test build opens the live website with browser controls, as expected while certificate linking is unconfigured. This is user-reported feedback; the exact phone model and Android version were not recorded.

The signed Play-installed build, verified full-screen launch, dedicated test-gig requests, external-link return, offline recovery, and the broader device/accessibility coverage below still need validation.

Use a dedicated test artist and test gig. Do not send requests to a live performer's queue or run a real payment for testing.

1. Install the debug APK on an Android phone with a supported, up-to-date browser. Confirm app name, icon, launch, back navigation, and normal Custom Tab fallback while links are unverified.
2. After release signing and asset-link deployment, install through Play's test track and confirm the verified full-screen launch.
3. Open a `https://www.ucallithappyhour.com/<test-artist>` link from a QR/browser and check that the correct profile opens.
4. Check song search, selecting an upcoming gig, request dialog validation, and optional dedication text. Submit only to a designated test gig and clean up test data through the normal application workflow.
5. Confirm external artist/tip sites open with appropriate browser controls, then return successfully. Do not execute a real payment.
6. Confirm artist login and sign-out work; no password is stored by the native wrapper.
7. Disconnect the network and verify the offline page, then reconnect and retry. The service worker deliberately does not queue financial transactions or song-request POSTs.
8. Check Android 7/API 24 or the oldest supported device available, Android 16/API 36, small and large screens, portrait/landscape, keyboard display, and screen-reader labels.

## Official references

- Target API: https://support.google.com/googleplay/android-developer/answer/11926878
- TWA and certificate linking: https://developer.android.com/develop/ui/views/layout/webapps/guide-trusted-web-activities-version2
- Payments: https://support.google.com/googleplay/android-developer/answer/9858738
- Account deletion: https://support.google.com/googleplay/android-developer/answer/13327111
- Store assets: https://support.google.com/googleplay/android-developer/answer/9866151

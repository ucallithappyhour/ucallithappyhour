# Android payment options — review before release

Reviewed November 29, 2026 against Google's current primary policy pages. No payment behavior has been changed. The website's approved Cyber Week sale remains in place.

## Current paths in the app

- `app/page.tsx` links to paid artist registration from the home page.
- `app/pwa-installer.tsx` links to artist registration from the welcome dialog.
- `app/register/page.tsx` creates a registration, calls `/api/create-checkout-session`, then navigates to the returned Stripe checkout URL.
- `app/account/page.tsx` exposes artist referral links that also lead to registration.
- `app/[artistSlug]/page.tsx` and `app/[artistSlug]/request-song/page.tsx` open the performer's external tip link. The request page also has premium-song prompts; those need separate review from unconditional tips.

Inference from these paths: the artist setup fee provides access to digital artist-service features used inside the Android app. Wrapping the website in a TWA does not itself resolve Google's billing requirements. A physical marketing-kit component should not be assumed to exempt the whole service purchase.

## Options for the first Play release

| Option | Result for users | Work and conditions |
| --- | --- | --- |
| Free fan use and existing artist accounts, without artist-setup purchases inside Android | Fans can browse and request songs; existing artists can sign in. New paid artist setup remains an independently accessed website activity. | Remove all Android paths leading to paid setup, including home, welcome, referral and registration routes. Keep the regular website experience. Verify that legal/help/account pages do not lead to an unsupported purchase flow. Review performer tips separately. |
| Google Play Billing for artist setup | New artists can purchase the service inside Android. | Integrate supported billing in the TWA/native project, verify purchases on the server, grant setup access securely, handle refunds and restored purchases, and account for platform fees. Reuse the account and artist database. |
| An approved external-billing or external-links program | Eligible users can follow a supported external checkout path. | Enrollment and approval, supported regions, required APIs and disclosures, reporting, fees and customer support apply. A normal Stripe link alone is insufficient. The current US external content links program is limited to US users and territories. |

The first option is a candidate for a simpler initial release because it avoids adding artist-setup purchasing to Android. It changes the Android onboarding experience and needs the owner's product decision before implementation. It is not a promise of Play approval.

## Performer tips and premium songs

Google treats a transfer as a peer-to-peer tip when all of it goes to the creator and it does not unlock digital content or services. Verify the actual funds flow and benefits before relying on that exception. Premium-song amounts or benefits must be reviewed separately; labeling a payment a tip does not establish the exception. A transaction for a live physical service may have different treatment, which must be checked against the real offer.

## Remaining decisions and checks

- Choose the Android artist-setup purchase path before the final signed build.
- Confirm whether unconditional performer tips and premium-song payments stay in the first Android release, using their actual payment and benefit details.
- Test every visible path and direct Android route into registration or payment. Hiding one button does not remove the rest of the flow.
- Keep payment credentials and review-account credentials out of source control.
- Recheck the selected program's terms when enrolling or submitting; programs can change.

## Official references

- Payments policy: https://support.google.com/googleplay/android-developer/answer/9858738
- Consumption-only apps, different platform experiences, direct tips and mixed services: https://support.google.com/googleplay/android-developer/answer/10281818
- US external content links requirements: https://support.google.com/googleplay/android-developer/answer/16470497

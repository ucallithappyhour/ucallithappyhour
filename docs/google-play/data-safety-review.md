# Data safety review draft

This inventory is based on the repository, not a completed audit of production settings. It is preparation for the Play form; do not submit it as final declarations without reviewing the live service and vendor settings.

| Observed data or feature | Code evidence | Review needed |
| --- | --- | --- |
| Optional fan name and dedication | Song-request form and `/api/song-request` | Personal information and user-provided text; purpose and retention |
| Fan email for future-show updates | Artist request page inserts audience email records | Marketing consent, recipients, unsubscribe and deletion process |
| Artist/agent contact name, email, phone, and account identity | Registration/account flows and Supabase authentication | Personal information, account management, optional/required fields |
| Artist profile, gigs, catalog, website/social/tip links | Artist account and public profile pages | Public content and associated account data |
| Analytics visitor identifier, page path, referrer, event type, gig association | `lib/analytics.ts`, `/api/analytics-event` | Device/other identifiers, app activity, analytics purpose, retention and sharing treatment |
| Artist setup payment status and related registration records | Stripe checkout/webhook routes | Financial/purchase data, payment processor role, retention obligations |
| Authentication/session and hosting logs | Supabase, Vercel, and browser behavior | Review vendor settings and logs; code alone cannot establish every stored field |
| Email delivery | Resend registration and welcome-email routes | Vendor processing and marketing versus transactional use |

The Android wrapper adds no camera, microphone, contacts, precise location, advertising SDK, or native notification permission. It still displays the web service and inherits its data practices. HTTPS is configured, but a final encryption declaration must account for all relevant service/vendor endpoints.

Draft `/privacy` and `/delete-account` pages now describe the observed data practices and provide an email request path. They require owner review and deployment, and the business must be ready to verify ownership and fulfill account-and-associated-data deletion requests. A page alone does not prove that the operational deletion process is complete; confirm the workflow before marking it available in the Play form.

Business contact for the reviewed policy: U Call It Happy Hour, LLC — u.call.it.happy.hour@gmail.com.

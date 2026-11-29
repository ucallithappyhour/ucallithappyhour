# Privacy, deletion requests, and website verification

Published November 29, 2026 through PR #13, production commit `15db35ff6f5b513f78e7550c54923e1e6809780d`. Both public pages and their navigation links were checked on the live website. Google Search Console confirmed ownership using the HTML tag, and Google Play Console now shows **Website verified** under the business Google account.

## Published public resources

- `https://www.ucallithappyhour.com/privacy`: the reviewed privacy policy based on the existing data inventory, naming U Call It Happy Hour, LLC and its business support email.
- `https://www.ucallithappyhour.com/delete-account`: a public, no-login-required deletion request page with working email links, plain contact information, separate account/fan instructions, ownership verification, and retention disclosures.
- Footer links throughout the app, plus a prominent deletion link in the artist account page. Legal pages do not trigger the installation welcome modal.

The deletion pathway is an email request to `u.call.it.happy.hour@gmail.com`, not an automatic database purge. Google explicitly allows a customer-service email pathway, but the business must actually handle the requests and remove associated personal data. Do not mark this requirement complete merely because a page exists.

Publication was reviewed and approved. The business must keep the text aligned with actual practices and ensure the support process below is staffed and usable. The policy does not invent a fixed deletion deadline, claim that data is never sold, or promise removal of financial records that must be retained.

## Deletion-request handling

1. Monitor the business support inbox for account deletion, fan-data deletion, and show-email opt-out requests.
2. Verify the requester's ownership through the existing registered email or another appropriate support process. Do not rely only on an account identifier supplied in the message body, and do not request passwords or card information.
3. Identify the requester's account, linked artist/agent profile, and associated personal data. Review dependencies and ownership so another artist's or fan's data is not removed by mistake.
4. Explain the expected completion time and any specific information that must be retained, including the reason. Fulfill the request promptly and within applicable requirements.
5. Complete the approved deletion/anonymization of associated application data and authentication access, and request relevant provider deletion where necessary. Do not interpret deleting an auth user alone as deleting all associated application records.
6. Confirm completion and explain any retained records. Verify the process first using a designated test account and test data, not a real artist account.

## Website verification

Google Search Console's URL-prefix property `https://www.ucallithappyhour.com/` is verified under `u.call.it.happy.hour@gmail.com`. The existing organization website URL in Play Console matched this property, and Play Console confirmed **Website verified** after its verification request.

The Google verification token is public website-verification data, not a password. `app/layout.tsx` includes Google's provided `google-site-verification` metadata. A preview URL cannot establish ownership of the production `www` origin.

Completed publication and verification:

1. Deploy the reviewed metadata to `https://www.ucallithappyhour.com/`.
2. Check the public homepage's HTML contains the expected Google verification tag.
3. Complete the Google Search Console verification for the business Gmail account, then return to Google Play's website verification task.
4. Keep the verification tag in place after success. This remains an ongoing requirement.

The account-level trader declaration was saved on November 29, 2026 after approval of the public-profile consent and local-law self-certification. Each future app still requires its app-level trader confirmation and Terms of Service link where applicable.

The organization registration document, phone verification prerequisites, Play App Signing, payment-policy work, and remaining Android testing remain separate release requirements. The owner has installed the test APK and reported smooth operation; signed Play-track and broader device testing remain open.

Official references:

- https://support.google.com/googleplay/android-developer/answer/13327111
- https://support.google.com/googleplay/android-developer/answer/10144311
- https://support.google.com/webmasters/answer/9008080#meta_tag_verification

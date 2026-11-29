import type { Metadata } from 'next';
import Link from 'next/link';
import styles from '../legal.module.css';

export const metadata: Metadata = {
  title: 'Delete account or data | U Call It Happy Hour',
  description: 'Request deletion of your U Call It Happy Hour account and associated personal data, or removal of fan data.',
};

const email = 'u.call.it.happy.hour@gmail.com';
const accountRequest = `mailto:${email}?subject=${encodeURIComponent('Delete my U Call It Happy Hour account')}&body=${encodeURIComponent(
  'Please delete my U Call It Happy Hour account and associated personal data.\n\nAccount email:\nArtist or agent profile link (optional):\n'
)}`;
const fanRequest = `mailto:${email}?subject=${encodeURIComponent('Delete my U Call It Happy Hour fan data')}&body=${encodeURIComponent(
  'Please remove my fan contact information or song-request data from U Call It Happy Hour.\n\nEmail or name used:\nArtist, show date, or profile link (if known):\nDetails to help identify my information:\n'
)}`;

export default function DeleteAccountPage() {
  return (
    <main className={styles.page}>
      <Link href="/">U Call It Happy Hour home</Link>
      <h1>Delete your account or data</h1>
      <p className={styles.intro}>
        You can request deletion of your U Call It Happy Hour account and its
        associated personal data by email. You can use this page even if you
        have uninstalled the app or cannot sign in.
      </p>

      <section className={styles.requestBox} aria-labelledby="account-deletion-heading">
        <h2 id="account-deletion-heading">Artist or agent account</h2>
        <p>
          Email us from the address associated with your account. Include the
          account email and, if available, your artist or agent profile link.
          Ask for the account and associated personal data to be deleted.
        </p>
        <a className={styles.button} href={accountRequest}>Email an account-deletion request</a>
      </section>

      <section className={styles.requestBox} aria-labelledby="fan-deletion-heading">
        <h2 id="fan-deletion-heading">Fan contact or song-request data</h2>
        <p>
          You do not need a fan account. Tell us the name or email you used and
          the artist, show date, or page involved so we can identify the
          information you want removed. You can also ask to stop future-show emails.
        </p>
        <a className={styles.button} href={fanRequest}>Email a fan-data request</a>
      </section>

      <p>
        If the buttons do not open an email app, send your request directly to{' '}
        <a href={`mailto:${email}`}>{email}</a>.
        {' '}Do not send passwords, payment-card numbers, or identity documents.
      </p>

      <h2>What happens next</h2>
      <p>
        We will confirm ownership before removing account information and
        respond with the next steps and expected completion time. If you cannot
        use the account&apos;s email address, contact us and explain the problem
        so we can help verify the request.
      </p>
      <p>
        An account-deletion request covers the account and associated personal
        information, including related profile, contact, and request data.
        Public artist content associated with a deleted account will be removed
        or disconnected from that account as appropriate. Some transaction or
        security records may be retained when needed for legal, accounting,
        security, or fraud-prevention purposes; we will explain any applicable retention.
      </p>
      <p>
        Uninstalling the app or clearing browser storage does not by itself
        delete information held by the service. See our{' '}
        <Link href="/privacy">privacy policy</Link> for more about how information is handled.
      </p>
    </main>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import styles from '../legal.module.css';

export const metadata: Metadata = {
  title: 'Privacy policy | U Call It Happy Hour',
  description: 'How U Call It Happy Hour handles account information, song requests, fan contacts, and service data.',
};

export default function PrivacyPage() {
  return (
    <main className={styles.page}>
      <Link href="/">U Call It Happy Hour home</Link>
      <h1>Privacy policy</h1>
      <p className={styles.updated}>Updated November 29, 2026</p>
      <p className={styles.intro}>
        U Call It Happy Hour, LLC operates the U Call It Happy Hour website and
        Android app. This policy explains the information used to connect fans
        and performers and how to contact us about your data.
      </p>

      <h2>Information you provide</h2>
      <ul>
        <li>Song requests and suggestions, including an optional name or dedication and the artist or performance you select.</li>
        <li>Your email address if you choose to sign up for future-show updates.</li>
        <li>Artist and agent account information, such as your name, email address, phone number, profile content, and account credentials handled by our authentication provider.</li>
        <li>Gigs, song catalogs, social and website links, and payment or tip links you add to your artist profile.</li>
        <li>Registration and payment-status information needed to provide artist setup services.</li>
        <li>Information you send when contacting us for support or making a privacy request.</li>
      </ul>

      <h2>Service and usage information</h2>
      <p>
        The service uses a browser-stored visitor identifier to help manage song
        request limits and understand usage. We record events such as artist-page
        visits, request-page visits, submitted requests, and tip-link clicks,
        along with the page, referring site, and associated artist or gig. Browser
        storage also supports sign-in sessions and installation preferences.
      </p>
      <p>
        Our hosting and service providers process technical information needed
        to deliver requests, maintain security, diagnose failures, and operate
        the website and app.
      </p>

      <h2>How information is used</h2>
      <p>
        We use information to deliver song requests, manage artist and agent
        accounts, display profiles and gigs, process registrations, provide
        support, manage request limits, and understand and improve the service.
        If you provide your email for future-show updates, it can be used for
        those updates.
      </p>

      <h2>Artists, public content, and service providers</h2>
      <p>
        The performer whose page you use may see requests, dedications, and fan
        contact information you provide to them. Artist profiles, gig listings,
        and links supplied for public display are visible to other visitors.
      </p>
      <p>
        We use Supabase for account and application data services, Vercel for
        hosting, Resend for email delivery, and Stripe for artist setup payments.
        These providers process information for the relevant service. Payment
        details entered in Stripe checkout are handled by Stripe. Opening an
        artist&apos;s external payment, social, or website link takes you to a
        service with its own privacy practices.
      </p>

      <h2>Retention</h2>
      <p>
        Information is retained while needed to operate the service, support
        accounts and requests, resolve issues, and meet applicable legal,
        accounting, security, or fraud-prevention requirements. Some transaction
        or security records may need to be retained after an account is closed.
        When responding to a deletion request, we will explain any information
        that needs to be retained and the reason.
      </p>

      <h2 id="your-choices">Your choices and deletion requests</h2>
      <p>
        You can choose whether to include optional information in a request or
        provide your email for future-show updates. You can contact us to ask
        about your information, request a correction, stop future-show emails,
        or request deletion of your account and associated personal data.
      </p>
      <p>
        Visit <Link href="/delete-account">Delete account or data</Link> for the
        request process. A fan account is not required to request removal of fan
        contact information or request data.
      </p>

      <h2>Contact</h2>
      <p>
        U Call It Happy Hour, LLC<br />
        <a href="mailto:u.call.it.happy.hour@gmail.com">u.call.it.happy.hour@gmail.com</a>
      </p>
    </main>
  );
}

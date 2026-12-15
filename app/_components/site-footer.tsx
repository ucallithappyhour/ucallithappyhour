import Link from 'next/link';
import styles from '../legal.module.css';

export default function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <nav aria-label="Merch, privacy and support" className={styles.footerLinks}>
        <Link href="/merch">Merch</Link>
        <Link href="/privacy">Privacy policy</Link>
        <Link href="/delete-account">Delete account or data</Link>
        <a href="mailto:u.call.it.happy.hour@gmail.com">Contact</a>
      </nav>
      <p>U Call It Happy Hour, LLC</p>
    </footer>
  );
}

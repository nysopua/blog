import { component$ } from '@builder.io/qwik';
import { dotOnline } from '~/styles/patterns.css';
import * as styles from './footer.css';

export const Footer = component$(() => {
  const year = new Date().getFullYear();

  return (
    <footer class={styles.footer}>
      <div class={styles.footerInner}>
        <div class={styles.copyright}>
          <span class={styles.symbol}>&gt;</span> {year} NYSOPUA.DEV
        </div>
        <div class={styles.status}>
          <span class={dotOnline} />
          SYSTEM ONLINE
        </div>
      </div>
    </footer>
  );
});

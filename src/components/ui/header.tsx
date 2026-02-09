import { component$ } from '@builder.io/qwik';
import { Link } from '@builder.io/qwik-city';
import { textGlitch } from '~/styles/patterns.css';
import * as styles from './header.css';

export const Header = component$(() => {
  return (
    <header class={styles.header}>
      <div class={styles.headerInner}>
        <Link href="/" class={styles.logo}>
          <span class={`${textGlitch} ${styles.logoText}`} data-text="NYSOPUA.DEV">
            NYSOPUA.DEV
          </span>
        </Link>
        <nav class={styles.nav}>
          <Link href="/blog" class={styles.navLink}>
            Blog
          </Link>
        </nav>
      </div>
    </header>
  );
});

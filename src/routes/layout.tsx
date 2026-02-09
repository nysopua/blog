import { component$, Slot } from '@builder.io/qwik';
import { useLocation } from '@builder.io/qwik-city';
import { Header } from '~/components/ui/header';
import { Footer } from '~/components/ui/footer';
import { loading } from '~/styles/patterns.css';
import * as styles from './layout.css';

export default component$(() => {
  const loc = useLocation();

  return (
    <div class={styles.layout}>
      <Header />
      {loc.isNavigating && <div class={loading} />}
      <main class={styles.main}>
        <Slot />
      </main>
      <Footer />
    </div>
  );
});

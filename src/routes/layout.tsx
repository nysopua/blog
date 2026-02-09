import { component$, Slot } from '@builder.io/qwik';
import { Header } from '~/components/ui/header';
import { Footer } from '~/components/ui/footer';
import * as styles from './layout.css';

export default component$(() => {
  return (
    <div class={styles.layout}>
      <Header />
      <main class={styles.main}>
        <Slot />
      </main>
      <Footer />
    </div>
  );
});

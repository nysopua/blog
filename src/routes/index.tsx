import { component$ } from '@builder.io/qwik';
import type { DocumentHead, StaticGenerateHandler } from '@builder.io/qwik-city';
import { Link } from '@builder.io/qwik-city';
import { textGlitch, textFlicker, btnNeon, cursor } from '~/styles/patterns.css';
import * as styles from './index.css';

export default component$(() => {
  return (
    <div class={styles.hero}>
      <div class={styles.heroContent}>
        <h1 class={styles.title}>
          <span class={`${textGlitch} ${textFlicker} ${styles.titleMain}`} data-text="NYSOPUA">
            NYSOPUA
          </span>
          <span class={styles.titleSub}>.DEV</span>
        </h1>
        <p class={styles.tagline}>
          <span class={styles.prompt}>&gt;</span> Software Engineer
          <span class={cursor} />
        </p>
        <div class={styles.actions}>
          <Link href="/blog" class={btnNeon}>
            Enter Blog
          </Link>
        </div>
      </div>
      <div class={styles.decoration}>
        <div class={styles.hexGrid}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} class={styles.hex} />
          ))}
        </div>
      </div>
    </div>
  );
});

export const head: DocumentHead = {
  title: 'NYSOPUA.DEV | Tech Blog',
  meta: [
    {
      name: 'description',
      content: 'tech blog powered by Notion and Qwik.',
    },
  ],
};

export const onStaticGenerate: StaticGenerateHandler = async () => {
  return {
    params: [],
  };
};

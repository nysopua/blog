import { component$ } from '@builder.io/qwik';
import { Link } from '@builder.io/qwik-city';
import { card, tag } from '~/styles/patterns.css';
import * as styles from './post-card.css';

type PostCardProps = {
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: Date;
  tags: Array<{ id: string; name: string; color: string }>;
};

export const PostCard = component$<PostCardProps>((props) => {
  const formattedDate = props.publishedAt.toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <article class={`${card} ${styles.cardWrapper}`}>
      <Link href={`/blog/${props.slug}`} class={styles.link}>
        <div class={styles.meta}>
          <time class={styles.date}>{formattedDate}</time>
          {props.tags.length > 0 && (
            <div class={styles.tags}>
              {props.tags.map((t) => (
                <span key={t.id} class={`${tag} ${styles.tagItem}`}>
                  {t.name}
                </span>
              ))}
            </div>
          )}
        </div>
        <h2 class={styles.title}>{props.title}</h2>
        {props.excerpt && <p class={styles.excerpt}>{props.excerpt}</p>}
        <div class={styles.readMore}>
          <span class={styles.arrow}>{'>'}</span> READ MORE
        </div>
      </Link>
    </article>
  );
});

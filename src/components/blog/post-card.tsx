import { component$ } from '@builder.io/qwik';
import { Link } from '@builder.io/qwik-city';
import type { PublishedPost } from '~/lib/domain/post';
import { card, tag } from '~/styles/patterns.css';
import * as styles from './post-card.css';

type PostCardProps = {
  post: PublishedPost;
};

export const PostCard = component$<PostCardProps>(({ post }) => {
  const formattedDate = new Date(post.publishedAt).toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <article class={`${card} ${styles.cardWrapper}`}>
      <Link href={`/blog/${post.slug}`} class={styles.link}>
        <div class={styles.meta}>
          <time class={styles.date}>{formattedDate}</time>
          {post.tags.length > 0 && (
            <div class={styles.tags}>
              {post.tags.map((t) => (
                <span key={t.id} class={`${tag} ${styles.tagItem}`}>
                  {t.name}
                </span>
              ))}
            </div>
          )}
        </div>
        <h2 class={styles.title}>{post.title}</h2>
        {post.excerpt && <p class={styles.excerpt}>{post.excerpt}</p>}
        <div class={styles.readMore}>
          <span class={styles.arrow}>{'>'}</span> READ MORE
        </div>
      </Link>
    </article>
  );
});

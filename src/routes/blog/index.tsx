import { component$ } from '@builder.io/qwik';
import { routeLoader$, type DocumentHead } from '@builder.io/qwik-city';
import { PostCard } from '~/components/blog/post-card';
import { getPostRepository } from '~/lib/server/notion';
import type { PublishedPost } from '~/lib/domain/post';
import { container } from '~/styles/patterns.css';
import * as styles from './index.css';

type SerializedPost = Omit<PublishedPost, 'publishedAt'> & {
  publishedAt: string;
};

export const usePublishedPosts = routeLoader$(async (event): Promise<SerializedPost[]> => {
  const repository = getPostRepository(event);
  const result = await repository.findAllPublished();

  if (result._tag === 'Err') {
    console.error('Failed to fetch posts:', result.error);
    return [];
  }

  return result.value.map((post) => ({
    ...post,
    publishedAt: post.publishedAt.toISOString(),
  }));
});

export default component$(() => {
  const postsSignal = usePublishedPosts();
  const posts = postsSignal.value.map((post) => ({
    ...post,
    publishedAt: new Date(post.publishedAt),
  })) as PublishedPost[];

  return (
    <div class={container}>
      <header class={styles.header}>
        <h1 class={styles.title}>
          <span class={styles.prompt}>&gt;</span> BLOG
        </h1>
        <p class={styles.subtitle}>
          Thoughts on software engineering, functional programming, and technology.
        </p>
      </header>

      {posts.length === 0 ? (
        <div class={styles.empty}>
          <p class={styles.emptyText}>No posts yet.</p>
          <p class={styles.emptyHint}>
            <span class={styles.emptyBlinkingCursor} /> Initializing content stream...
          </p>
        </div>
      ) : (
        <div class={styles.grid}>
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
});

export const head: DocumentHead = {
  title: 'Blog | NYSOPUA.DEV',
  meta: [
    {
      name: 'description',
      content: 'Articles on software engineering, functional programming, and technology.',
    },
  ],
};

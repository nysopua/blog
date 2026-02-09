import { component$ } from '@builder.io/qwik';
import { routeLoader$, type DocumentHead, type StaticGenerateHandler } from '@builder.io/qwik-city';
import { PostCard } from '~/components/blog/post-card';
import { getPostRepository } from '~/lib/server/notion';
import { container } from '~/styles/patterns.css';
import * as styles from './index.css';

type PostSummary = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  publishedAt: string;
  tags: Array<{ id: string; name: string; color: string }>;
};

export const usePublishedPosts = routeLoader$(async (event): Promise<PostSummary[]> => {
  // Cache for 1 hour, stale-while-revalidate for 1 day
  event.cacheControl({
    public: true,
    maxAge: 3600,
    sMaxAge: 3600,
    staleWhileRevalidate: 86400,
  });

  const repository = getPostRepository(event);
  const result = await repository.findAllPublished();

  if (result._tag === 'Err') {
    console.error('Failed to fetch posts:', result.error);
    return [];
  }

  // Only return fields needed for the list view (exclude content)
  return result.value.map((post) => ({
    id: post.id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    publishedAt: post.publishedAt.toISOString(),
    tags: post.tags.map((t) => ({ id: t.id, name: t.name, color: t.color })),
  }));
});

export default component$(() => {
  const postsSignal = usePublishedPosts();
  const posts = postsSignal.value;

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
            <PostCard
              key={post.id}
              slug={post.slug}
              title={post.title}
              excerpt={post.excerpt}
              publishedAt={new Date(post.publishedAt)}
              tags={post.tags}
            />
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

export const onStaticGenerate: StaticGenerateHandler = async () => {
  return {
    params: [],
  };
};

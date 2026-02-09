import { component$ } from '@builder.io/qwik';
import { routeLoader$, type DocumentHead, type StaticGenerateHandler } from '@builder.io/qwik-city';
import { getPublishedSlugs } from '~/lib/server/ssg';
import { getPostRepository } from '~/lib/server/notion';
import { createSlug } from '~/lib/domain/post';
import { blocksToHtml } from '~/lib/adapters/notion/block-converter';
import type { Post } from '~/lib/domain/post';
import { container, containerNarrow, btnNeon, tag } from '~/styles/patterns.css';
import * as styles from './index.css';

type SerializedPost = {
  _tag: 'Published' | 'Draft';
  id: string;
  title: string;
  slug: string;
  content: string;
  tags: Array<{ id: string; name: string; color: string }>;
  excerpt?: string;
  publishedAt?: string;
  createdAt?: string;
};

const serializePost = async (post: Post): Promise<SerializedPost> => {
  const content = await blocksToHtml(post.content);
  const base = {
    _tag: post._tag,
    id: post.id,
    title: post.title,
    slug: post.slug,
    content,
    tags: post.tags.map((t) => ({ id: t.id, name: t.name, color: t.color })),
  };

  if (post._tag === 'Published') {
    return {
      ...base,
      _tag: 'Published',
      excerpt: post.excerpt,
      publishedAt: post.publishedAt.toISOString(),
    };
  }

  return {
    ...base,
    _tag: 'Draft',
    createdAt: post.createdAt.toISOString(),
  };
};

export const usePost = routeLoader$(async (event): Promise<SerializedPost | null> => {
  // Cache for 1 hour, stale-while-revalidate for 1 day
  event.cacheControl({
    public: true,
    maxAge: 3600,
    sMaxAge: 3600,
    staleWhileRevalidate: 86400,
  });

  const slug = event.params['slug'];
  const slugResult = createSlug(slug);

  if (slugResult._tag === 'Err') {
    event.status(404);
    return null;
  }

  const repository = getPostRepository(event);
  const result = await repository.findBySlug(slugResult.value);

  if (result._tag === 'Err') {
    console.error('Failed to fetch post:', result.error);
    event.status(500);
    return null;
  }

  if (!result.value) {
    event.status(404);
    return null;
  }

  if (result.value._tag === 'Draft') {
    event.status(404);
    return null;
  }

  return await serializePost(result.value);
});

export default component$(() => {
  const postSignal = usePost();
  const post = postSignal.value;

  if (!post) {
    return (
      <div class={container}>
        <div class={styles.notFound}>
          <h1 class={styles.notFoundTitle}>404</h1>
          <p class={styles.notFoundText}>Post not found</p>
          <p class={styles.notFoundHint}>
            <span class={styles.prompt}>&gt;</span> ERROR: Resource unavailable
          </p>
        </div>
      </div>
    );
  }

  const date = post._tag === 'Published' && post.publishedAt
    ? new Date(post.publishedAt)
    : post.createdAt
      ? new Date(post.createdAt)
      : null;

  const formattedDate = date?.toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <article class={`${container} ${containerNarrow} ${styles.article}`}>
      <header class={styles.header}>
        <div class={styles.meta}>
          {formattedDate && <time class={styles.date}>{formattedDate}</time>}
          {post.tags.length > 0 && (
            <div class={styles.tags}>
              {post.tags.map((t) => (
                <span key={t.id} class={tag}>
                  {t.name}
                </span>
              ))}
            </div>
          )}
        </div>
        <h1 class={styles.title}>{post.title}</h1>
      </header>

      <div
        class={styles.content}
        dangerouslySetInnerHTML={post.content}
      />

      <footer class={styles.footer}>
        <a href="/blog" class={`${btnNeon} ${styles.backLink}`}>
          <span class={styles.arrow}>{'<'}</span> Back to Blog
        </a>
      </footer>
    </article>
  );
});

export const head: DocumentHead = ({ resolveValue }) => {
  const post = resolveValue(usePost);

  if (!post) {
    return {
      title: 'Not Found | NYSOPUA.DEV',
    };
  }

  return {
    title: `${post.title} | NYSOPUA.DEV`,
    meta: [
      {
        name: 'description',
        content: post.excerpt || `${post.title} - NYSOPUA.DEV Blog`,
      },
    ],
  };
};

export const onStaticGenerate: StaticGenerateHandler = async () => {
  const slugs = await getPublishedSlugs();

  return {
    params: slugs.map((slug) => ({ slug })),
  };
};

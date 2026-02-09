import { describe, it, expect } from 'vitest';
import { createGetPublishedPostsUseCase } from '@/lib/use-cases/get-published-posts';
import { createGetPostBySlugUseCase } from '@/lib/use-cases/get-post-by-slug';
import { createFakePostRepository } from '../../doubles/fake-post-repository';
import type { PublishedPost, DraftPost } from '@/lib/domain/post';

describe('GetPublishedPostsUseCase', () => {
  const publishedPost: PublishedPost = {
    _tag: 'Published',
    id: 'post-1' as any,
    title: 'Published Post' as any,
    slug: 'published-post' as any,
    content: [],
    tags: [],
    excerpt: 'Test excerpt',
    publishedAt: new Date('2024-01-15'),
  };

  const draftPost: DraftPost = {
    _tag: 'Draft',
    id: 'post-2' as any,
    title: 'Draft Post' as any,
    slug: 'draft-post' as any,
    content: [],
    tags: [],
    createdAt: new Date('2024-01-10'),
  };

  it('returns only published posts', async () => {
    const repository = createFakePostRepository([publishedPost, draftPost]);
    const getPublishedPosts = createGetPublishedPostsUseCase(repository);

    const result = await getPublishedPosts();

    expect(result._tag).toBe('Ok');
    if (result._tag === 'Ok') {
      expect(result.value).toHaveLength(1);
      expect(result.value[0].slug).toBe('published-post');
    }
  });

  it('returns empty array when no posts exist', async () => {
    const repository = createFakePostRepository([]);
    const getPublishedPosts = createGetPublishedPostsUseCase(repository);

    const result = await getPublishedPosts();

    expect(result._tag).toBe('Ok');
    if (result._tag === 'Ok') {
      expect(result.value).toHaveLength(0);
    }
  });
});

describe('GetPostBySlugUseCase', () => {
  const publishedPost: PublishedPost = {
    _tag: 'Published',
    id: 'post-1' as any,
    title: 'Test Post' as any,
    slug: 'test-post' as any,
    content: [],
    tags: [],
    excerpt: 'Test',
    publishedAt: new Date('2024-01-15'),
  };

  it('retrieves post by existing slug', async () => {
    const repository = createFakePostRepository([publishedPost]);
    const getPostBySlug = createGetPostBySlugUseCase(repository);

    const result = await getPostBySlug('test-post');

    expect(result._tag).toBe('Ok');
    if (result._tag === 'Ok') {
      expect(result.value).not.toBeNull();
      expect(result.value?.slug).toBe('test-post');
    }
  });

  it('returns null for non-existent slug', async () => {
    const repository = createFakePostRepository([publishedPost]);
    const getPostBySlug = createGetPostBySlugUseCase(repository);

    const result = await getPostBySlug('non-existent');

    expect(result._tag).toBe('Ok');
    if (result._tag === 'Ok') {
      expect(result.value).toBeNull();
    }
  });

  it('returns error for invalid slug', async () => {
    const repository = createFakePostRepository([publishedPost]);
    const getPostBySlug = createGetPostBySlugUseCase(repository);

    const result = await getPostBySlug('Invalid Slug');

    expect(result._tag).toBe('Err');
    if (result._tag === 'Err') {
      expect(result.error.type).toBe('InvalidSlug');
    }
  });
});

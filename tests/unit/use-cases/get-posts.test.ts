import { describe, it, expect } from 'vitest';
import { createGetPublishedPostsUseCase } from '@/lib/use-cases/get-published-posts';
import { createGetPostBySlugUseCase } from '@/lib/use-cases/get-post-by-slug';
import { createFakePostRepository } from '../../doubles/fake-post-repository';
import { createTestDraftPost, createTestPublishedPost } from '../../helpers/fixtures';

describe('GetPublishedPostsUseCase', () => {
  const publishedPost = createTestPublishedPost({
    id: 'post-1',
    title: 'Published Post',
    slug: 'published-post',
    excerpt: 'Test excerpt',
  });

  const draftPost = createTestDraftPost({
    id: 'post-2',
    title: 'Draft Post',
    slug: 'draft-post',
  });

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
  const publishedPost = createTestPublishedPost({
    id: 'post-1',
    title: 'Test Post',
    slug: 'test-post',
    excerpt: 'Test',
  });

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

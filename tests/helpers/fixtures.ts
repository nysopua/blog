import type { DraftPost, PublishedPost } from '@/lib/domain/post';
import { createSlug, createPostId, createTitle } from '@/lib/domain/post';
import type { Slug, PostId } from '@/lib/domain/types';
import type { NonEmptyString } from '@/lib/shared/branded';

const unwrap = <T>(result: { _tag: 'Ok'; value: T } | { _tag: 'Err'; error: unknown }): T => {
  if (result._tag === 'Err') {
    throw new Error(`Invalid test data: ${JSON.stringify(result.error)}`);
  }
  return result.value;
};

export const testSlug = (s: string): Slug => unwrap(createSlug(s));
export const testPostId = (s: string): PostId => unwrap(createPostId(s));
export const testTitle = (s: string): NonEmptyString => unwrap(createTitle(s));

export const createTestDraftPost = (overrides: Partial<{
  id: string;
  title: string;
  slug: string;
  createdAt: Date;
}> = {}): DraftPost => ({
  _tag: 'Draft',
  id: testPostId(overrides.id ?? 'post-1'),
  title: testTitle(overrides.title ?? 'Draft'),
  slug: testSlug(overrides.slug ?? 'draft'),
  content: [],
  tags: [],
  createdAt: overrides.createdAt ?? new Date(),
});

export const createTestPublishedPost = (overrides: Partial<{
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  publishedAt: Date;
}> = {}): PublishedPost => ({
  _tag: 'Published',
  id: testPostId(overrides.id ?? 'post-1'),
  title: testTitle(overrides.title ?? 'Published'),
  slug: testSlug(overrides.slug ?? 'published'),
  content: [],
  tags: [],
  excerpt: overrides.excerpt ?? '',
  publishedAt: overrides.publishedAt ?? new Date(),
});

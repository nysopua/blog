import { describe, it, expect } from 'vitest';
import {
  createDraftPost,
  createPublishedPost,
  isDraft,
  isPublished,
  getDisplayDate,
  type DraftPost,
  type PublishedPost,
} from '@/lib/domain/post';

describe('createDraftPost', () => {
  const validInput = {
    id: 'post-123',
    title: 'Test Post',
    slug: 'test-post',
    content: [],
    tags: [],
    createdAt: new Date('2024-01-01'),
  };

  it('creates a draft post with valid input', () => {
    const result = createDraftPost(validInput);
    expect(result._tag).toBe('Ok');
    if (result._tag === 'Ok') {
      expect(result.value._tag).toBe('Draft');
      expect(result.value.title).toBe('Test Post');
      expect(result.value.slug).toBe('test-post');
    }
  });

  it('rejects empty ID', () => {
    const result = createDraftPost({ ...validInput, id: '' });
    expect(result._tag).toBe('Err');
    if (result._tag === 'Err') {
      expect(result.error.type).toBe('InvalidPostId');
    }
  });

  it('rejects empty title', () => {
    const result = createDraftPost({ ...validInput, title: '' });
    expect(result._tag).toBe('Err');
    if (result._tag === 'Err') {
      expect(result.error.type).toBe('EmptyTitle');
    }
  });

  it('rejects whitespace-only title', () => {
    const result = createDraftPost({ ...validInput, title: '   ' });
    expect(result._tag).toBe('Err');
    if (result._tag === 'Err') {
      expect(result.error.type).toBe('EmptyTitle');
    }
  });

  it('rejects invalid slug', () => {
    const result = createDraftPost({ ...validInput, slug: 'Invalid Slug' });
    expect(result._tag).toBe('Err');
    if (result._tag === 'Err') {
      expect(result.error.type).toBe('InvalidSlug');
    }
  });
});

describe('createPublishedPost', () => {
  const validInput = {
    id: 'post-456',
    title: 'Published Post',
    slug: 'published-post',
    content: [],
    tags: [],
    excerpt: 'This is an excerpt',
    publishedAt: new Date('2024-01-15'),
  };

  it('creates a published post with valid input', () => {
    const result = createPublishedPost(validInput);
    expect(result._tag).toBe('Ok');
    if (result._tag === 'Ok') {
      expect(result.value._tag).toBe('Published');
      expect(result.value.excerpt).toBe('This is an excerpt');
    }
  });

  it('rejects empty ID', () => {
    const result = createPublishedPost({ ...validInput, id: '' });
    expect(result._tag).toBe('Err');
  });
});

describe('type guards', () => {
  const draftPost: DraftPost = {
    _tag: 'Draft',
    id: 'post-1' as any,
    title: 'Draft' as any,
    slug: 'draft' as any,
    content: [],
    tags: [],
    createdAt: new Date(),
  };

  const publishedPost: PublishedPost = {
    _tag: 'Published',
    id: 'post-2' as any,
    title: 'Published' as any,
    slug: 'published' as any,
    content: [],
    tags: [],
    excerpt: '',
    publishedAt: new Date(),
  };

  it('isDraft returns true for draft posts', () => {
    expect(isDraft(draftPost)).toBe(true);
    expect(isDraft(publishedPost)).toBe(false);
  });

  it('isPublished returns true for published posts', () => {
    expect(isPublished(publishedPost)).toBe(true);
    expect(isPublished(draftPost)).toBe(false);
  });
});

describe('getDisplayDate', () => {
  it('returns createdAt for draft posts', () => {
    const createdAt = new Date('2024-01-01');
    const draft: DraftPost = {
      _tag: 'Draft',
      id: 'post-1' as any,
      title: 'Draft' as any,
      slug: 'draft' as any,
      content: [],
      tags: [],
      createdAt,
    };
    expect(getDisplayDate(draft)).toBe(createdAt);
  });

  it('returns publishedAt for published posts', () => {
    const publishedAt = new Date('2024-01-15');
    const published: PublishedPost = {
      _tag: 'Published',
      id: 'post-2' as any,
      title: 'Published' as any,
      slug: 'published' as any,
      content: [],
      tags: [],
      excerpt: '',
      publishedAt,
    };
    expect(getDisplayDate(published)).toBe(publishedAt);
  });
});

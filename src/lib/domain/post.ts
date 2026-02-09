import type { NonEmptyString } from '../shared/branded';
import { createNonEmptyString } from '../shared/branded';
import { ok, err, type Result } from '../shared/result';
import type {
  PostId,
  Slug,
  Tag,
  NotionBlocks,
  ValidationError,
} from './types';

const SLUG_PATTERN = /^[a-z0-9-]+$/;

export const createSlug = (s: string): Result<Slug, ValidationError> => {
  if (s.length === 0 || !SLUG_PATTERN.test(s)) {
    return err({ type: 'InvalidSlug', value: s });
  }
  return ok(s as Slug);
};

export const createPostId = (s: string): Result<PostId, ValidationError> => {
  if (s.length === 0) {
    return err({ type: 'InvalidPostId', value: s });
  }
  return ok(s as PostId);
};

export const createTitle = (
  s: string
): Result<NonEmptyString, ValidationError> => {
  const title = createNonEmptyString(s);
  if (title === null) {
    return err({ type: 'EmptyTitle', value: s });
  }
  return ok(title);
};

export type DraftPost = {
  readonly _tag: 'Draft';
  readonly id: PostId;
  readonly title: NonEmptyString;
  readonly slug: Slug;
  readonly content: NotionBlocks;
  readonly tags: readonly Tag[];
  readonly createdAt: Date;
};

export type PublishedPost = {
  readonly _tag: 'Published';
  readonly id: PostId;
  readonly title: NonEmptyString;
  readonly slug: Slug;
  readonly content: NotionBlocks;
  readonly tags: readonly Tag[];
  readonly excerpt: string;
  readonly publishedAt: Date;
};

export type Post = DraftPost | PublishedPost;

export const isDraft = (post: Post): post is DraftPost =>
  post._tag === 'Draft';

export const isPublished = (post: Post): post is PublishedPost =>
  post._tag === 'Published';

export const getDisplayDate = (post: Post): Date => {
  switch (post._tag) {
    case 'Draft':
      return post.createdAt;
    case 'Published':
      return post.publishedAt;
  }
};

export type CreateDraftInput = {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
  readonly content: NotionBlocks;
  readonly tags: readonly Tag[];
  readonly createdAt: Date;
};

export type CreatePublishedInput = {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
  readonly content: NotionBlocks;
  readonly tags: readonly Tag[];
  readonly excerpt: string;
  readonly publishedAt: Date;
};

export const createDraftPost = (
  input: CreateDraftInput
): Result<DraftPost, ValidationError> => {
  const idResult = createPostId(input.id);
  if (idResult._tag === 'Err') return idResult;

  const titleResult = createTitle(input.title);
  if (titleResult._tag === 'Err') return titleResult;

  const slugResult = createSlug(input.slug);
  if (slugResult._tag === 'Err') return slugResult;

  return ok({
    _tag: 'Draft',
    id: idResult.value,
    title: titleResult.value,
    slug: slugResult.value,
    content: input.content,
    tags: input.tags,
    createdAt: input.createdAt,
  });
};

export const createPublishedPost = (
  input: CreatePublishedInput
): Result<PublishedPost, ValidationError> => {
  const idResult = createPostId(input.id);
  if (idResult._tag === 'Err') return idResult;

  const titleResult = createTitle(input.title);
  if (titleResult._tag === 'Err') return titleResult;

  const slugResult = createSlug(input.slug);
  if (slugResult._tag === 'Err') return slugResult;

  return ok({
    _tag: 'Published',
    id: idResult.value,
    title: titleResult.value,
    slug: slugResult.value,
    content: input.content,
    tags: input.tags,
    excerpt: input.excerpt,
    publishedAt: input.publishedAt,
  });
};

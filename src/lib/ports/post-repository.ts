import type { Result } from '../shared/result';
import type { Post, PublishedPost, DraftPost } from '../domain/post';
import type { Slug } from '../domain/types';

export type RepositoryError =
  | { readonly type: 'NotFound'; readonly slug: string }
  | { readonly type: 'NetworkError'; readonly message: string }
  | { readonly type: 'ParseError'; readonly message: string }
  | { readonly type: 'RateLimited'; readonly retryAfter: number };

export type PostRepository = {
  readonly findBySlug: (
    slug: Slug
  ) => Promise<Result<Post | null, RepositoryError>>;

  readonly findAllPublished: () => Promise<
    Result<readonly PublishedPost[], RepositoryError>
  >;

  readonly findAllDrafts: () => Promise<
    Result<readonly DraftPost[], RepositoryError>
  >;

  readonly findById: (
    id: string
  ) => Promise<Result<Post | null, RepositoryError>>;
};

import type { Result } from '../shared/result';
import { err } from '../shared/result';
import { createSlug } from '../domain/post';
import type { Post } from '../domain/post';
import type { PostRepository, RepositoryError } from '../ports/post-repository';

export type GetPostBySlugError =
  | RepositoryError
  | { readonly type: 'InvalidSlug'; readonly value: string };

export type GetPostBySlugUseCase = (
  slugStr: string
) => Promise<Result<Post | null, GetPostBySlugError>>;

export const createGetPostBySlugUseCase =
  (repository: PostRepository): GetPostBySlugUseCase =>
  async (slugStr: string) => {
    const slugResult = createSlug(slugStr);

    if (slugResult._tag === 'Err') {
      return err({ type: 'InvalidSlug', value: slugStr });
    }

    return repository.findBySlug(slugResult.value);
  };

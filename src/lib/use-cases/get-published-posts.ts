import type { Result } from '../shared/result';
import type { PublishedPost } from '../domain/post';
import type { PostRepository, RepositoryError } from '../ports/post-repository';

export type GetPublishedPostsUseCase = () => Promise<
  Result<readonly PublishedPost[], RepositoryError>
>;

export const createGetPublishedPostsUseCase =
  (repository: PostRepository): GetPublishedPostsUseCase =>
  async () => {
    return repository.findAllPublished();
  };

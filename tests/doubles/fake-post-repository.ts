import { ok } from '@/lib/shared/result';
import type { PostRepository } from '@/lib/ports/post-repository';
import type { Post, PublishedPost, DraftPost } from '@/lib/domain/post';
import { isPublished, isDraft } from '@/lib/domain/post';
import type { Slug } from '@/lib/domain/types';

export const createFakePostRepository = (
  posts: Post[] = []
): PostRepository => ({
  findBySlug: async (slug: Slug) =>
    ok(posts.find((p) => p.slug === slug) ?? null),

  findAllPublished: async () =>
    ok(posts.filter((p): p is PublishedPost => isPublished(p))),

  findAllDrafts: async () =>
    ok(posts.filter((p): p is DraftPost => isDraft(p))),

  findById: async (id: string) => ok(posts.find((p) => p.id === id) ?? null),
});

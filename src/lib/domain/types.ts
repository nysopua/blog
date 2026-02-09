import type { Brand, NonEmptyString } from '../shared/branded';

export type PostId = Brand<string, 'PostId'>;
export type Slug = Brand<string, 'Slug'>;
export type TagId = Brand<string, 'TagId'>;

export type ValidationError =
  | { readonly type: 'InvalidSlug'; readonly value: string }
  | { readonly type: 'EmptyTitle'; readonly value: string }
  | { readonly type: 'InvalidPostId'; readonly value: string };

export type NotionBlock = {
  readonly id: string;
  readonly type: string;
  readonly content: unknown;
};

export type NotionBlocks = readonly NotionBlock[];

export type Tag = {
  readonly id: TagId;
  readonly name: NonEmptyString;
  readonly color: string;
};

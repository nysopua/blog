import type { NonEmptyString } from '../shared/branded';
import { createNonEmptyString } from '../shared/branded';
import { ok, err, type Result } from '../shared/result';
import type { TagId, Tag } from './types';

export type TagValidationError =
  | { readonly type: 'EmptyTagName'; readonly value: string }
  | { readonly type: 'InvalidTagId'; readonly value: string };

export const createTagId = (s: string): Result<TagId, TagValidationError> => {
  if (s.length === 0) {
    return err({ type: 'InvalidTagId', value: s });
  }
  return ok(s as TagId);
};

export const createTagName = (
  s: string
): Result<NonEmptyString, TagValidationError> => {
  const name = createNonEmptyString(s);
  if (name === null) {
    return err({ type: 'EmptyTagName', value: s });
  }
  return ok(name);
};

export type CreateTagInput = {
  readonly id: string;
  readonly name: string;
  readonly color: string;
};

export const createTag = (
  input: CreateTagInput
): Result<Tag, TagValidationError> => {
  const idResult = createTagId(input.id);
  if (idResult._tag === 'Err') return idResult;

  const nameResult = createTagName(input.name);
  if (nameResult._tag === 'Err') return nameResult;

  return ok({
    id: idResult.value,
    name: nameResult.value,
    color: input.color,
  });
};

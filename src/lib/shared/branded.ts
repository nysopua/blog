declare const brand: unique symbol;

export type Brand<T, B> = T & { readonly [brand]: B };

export type NonEmptyString = Brand<string, 'NonEmptyString'>;

export const createNonEmptyString = (
  s: string
): NonEmptyString | null => {
  const trimmed = s.trim();
  return trimmed.length > 0 ? (trimmed as NonEmptyString) : null;
};

export const isNonEmptyString = (s: string): s is NonEmptyString =>
  s.trim().length > 0;

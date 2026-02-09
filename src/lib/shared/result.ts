export type Ok<T> = { readonly _tag: 'Ok'; readonly value: T };
export type Err<E> = { readonly _tag: 'Err'; readonly error: E };
export type Result<T, E> = Ok<T> | Err<E>;

export const ok = <T>(value: T): Ok<T> => ({ _tag: 'Ok', value });
export const err = <E>(error: E): Err<E> => ({ _tag: 'Err', error });

export const isOk = <T, E>(r: Result<T, E>): r is Ok<T> => r._tag === 'Ok';
export const isErr = <T, E>(r: Result<T, E>): r is Err<E> => r._tag === 'Err';

export const map = <T, U, E>(
  r: Result<T, E>,
  f: (t: T) => U
): Result<U, E> => (isOk(r) ? ok(f(r.value)) : r);

export const flatMap = <T, U, E>(
  r: Result<T, E>,
  f: (t: T) => Result<U, E>
): Result<U, E> => (isOk(r) ? f(r.value) : r);

export const mapErr = <T, E, F>(
  r: Result<T, E>,
  f: (e: E) => F
): Result<T, F> => (isErr(r) ? err(f(r.error)) : r);

export const unwrapOr = <T, E>(r: Result<T, E>, defaultValue: T): T =>
  isOk(r) ? r.value : defaultValue;

export const match = <T, E, U>(
  r: Result<T, E>,
  onOk: (t: T) => U,
  onErr: (e: E) => U
): U => (isOk(r) ? onOk(r.value) : onErr(r.error));

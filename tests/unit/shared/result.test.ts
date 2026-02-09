import { describe, it, expect } from 'vitest';
import {
  ok,
  err,
  isOk,
  isErr,
  map,
  flatMap,
  mapErr,
  unwrapOr,
  match,
} from '@/lib/shared/result';

describe('Result type', () => {
  describe('ok / err', () => {
    it('ok creates a success value', () => {
      const result = ok(42);
      expect(result._tag).toBe('Ok');
      expect(result.value).toBe(42);
    });

    it('err creates an error value', () => {
      const result = err('error');
      expect(result._tag).toBe('Err');
      expect(result.error).toBe('error');
    });
  });

  describe('isOk / isErr', () => {
    it('isOk returns true for Ok', () => {
      expect(isOk(ok(1))).toBe(true);
      expect(isOk(err('e'))).toBe(false);
    });

    it('isErr returns true for Err', () => {
      expect(isErr(err('e'))).toBe(true);
      expect(isErr(ok(1))).toBe(false);
    });
  });

  describe('map', () => {
    it('transforms the Ok value', () => {
      const result = map(ok(2), (x) => x * 3);
      expect(result).toEqual(ok(6));
    });

    it('returns Err unchanged', () => {
      const result = map(err('error'), (x: number) => x * 3);
      expect(result).toEqual(err('error'));
    });
  });

  describe('flatMap', () => {
    it('applies function to Ok value', () => {
      const result = flatMap(ok(2), (x) => ok(x * 3));
      expect(result).toEqual(ok(6));
    });

    it('becomes Err when function returns Err', () => {
      const result = flatMap(ok(2), () => err('fail'));
      expect(result).toEqual(err('fail'));
    });

    it('returns Err unchanged', () => {
      const result = flatMap(err('error'), (x: number) => ok(x * 3));
      expect(result).toEqual(err('error'));
    });
  });

  describe('mapErr', () => {
    it('transforms the Err value', () => {
      const result = mapErr(err('error'), (e) => `wrapped: ${e}`);
      expect(result).toEqual(err('wrapped: error'));
    });

    it('returns Ok unchanged', () => {
      const result = mapErr(ok(42), (e: string) => `wrapped: ${e}`);
      expect(result).toEqual(ok(42));
    });
  });

  describe('unwrapOr', () => {
    it('returns value for Ok', () => {
      expect(unwrapOr(ok(42), 0)).toBe(42);
    });

    it('returns default value for Err', () => {
      expect(unwrapOr(err('error'), 0)).toBe(0);
    });
  });

  describe('match', () => {
    it('calls onOk for Ok', () => {
      const result = match(
        ok(42),
        (v) => `value: ${v}`,
        (e) => `error: ${e}`
      );
      expect(result).toBe('value: 42');
    });

    it('calls onErr for Err', () => {
      const result = match(
        err('fail'),
        (v) => `value: ${v}`,
        (e) => `error: ${e}`
      );
      expect(result).toBe('error: fail');
    });
  });
});

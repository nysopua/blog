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

describe('Result型', () => {
  describe('ok / err', () => {
    it('okは成功値を作成する', () => {
      const result = ok(42);
      expect(result._tag).toBe('Ok');
      expect(result.value).toBe(42);
    });

    it('errはエラー値を作成する', () => {
      const result = err('error');
      expect(result._tag).toBe('Err');
      expect(result.error).toBe('error');
    });
  });

  describe('isOk / isErr', () => {
    it('isOkはOkでtrue', () => {
      expect(isOk(ok(1))).toBe(true);
      expect(isOk(err('e'))).toBe(false);
    });

    it('isErrはErrでtrue', () => {
      expect(isErr(err('e'))).toBe(true);
      expect(isErr(ok(1))).toBe(false);
    });
  });

  describe('map', () => {
    it('Okの値を変換する', () => {
      const result = map(ok(2), (x) => x * 3);
      expect(result).toEqual(ok(6));
    });

    it('Errはそのまま返す', () => {
      const result = map(err('error'), (x: number) => x * 3);
      expect(result).toEqual(err('error'));
    });
  });

  describe('flatMap', () => {
    it('Okの値に関数を適用する', () => {
      const result = flatMap(ok(2), (x) => ok(x * 3));
      expect(result).toEqual(ok(6));
    });

    it('関数がErrを返す場合はErrになる', () => {
      const result = flatMap(ok(2), () => err('fail'));
      expect(result).toEqual(err('fail'));
    });

    it('Errはそのまま返す', () => {
      const result = flatMap(err('error'), (x: number) => ok(x * 3));
      expect(result).toEqual(err('error'));
    });
  });

  describe('mapErr', () => {
    it('Errのエラー値を変換する', () => {
      const result = mapErr(err('error'), (e) => `wrapped: ${e}`);
      expect(result).toEqual(err('wrapped: error'));
    });

    it('Okはそのまま返す', () => {
      const result = mapErr(ok(42), (e: string) => `wrapped: ${e}`);
      expect(result).toEqual(ok(42));
    });
  });

  describe('unwrapOr', () => {
    it('Okの場合は値を返す', () => {
      expect(unwrapOr(ok(42), 0)).toBe(42);
    });

    it('Errの場合はデフォルト値を返す', () => {
      expect(unwrapOr(err('error'), 0)).toBe(0);
    });
  });

  describe('match', () => {
    it('Okの場合はonOkを呼ぶ', () => {
      const result = match(
        ok(42),
        (v) => `value: ${v}`,
        (e) => `error: ${e}`
      );
      expect(result).toBe('value: 42');
    });

    it('Errの場合はonErrを呼ぶ', () => {
      const result = match(
        err('fail'),
        (v) => `value: ${v}`,
        (e) => `error: ${e}`
      );
      expect(result).toBe('error: fail');
    });
  });
});

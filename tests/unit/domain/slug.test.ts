import { describe, it, expect } from 'vitest';
import { createSlug } from '@/lib/domain/post';

describe('createSlug', () => {
  it('creates a valid slug', () => {
    const result = createSlug('valid-slug-123');
    expect(result._tag).toBe('Ok');
    if (result._tag === 'Ok') {
      expect(result.value).toBe('valid-slug-123');
    }
  });

  it('accepts numeric-only slugs', () => {
    const result = createSlug('123');
    expect(result._tag).toBe('Ok');
  });

  it('accepts slugs with hyphens', () => {
    const result = createSlug('my-first-post');
    expect(result._tag).toBe('Ok');
  });

  it('rejects slugs with uppercase letters', () => {
    const result = createSlug('Invalid-Slug');
    expect(result._tag).toBe('Err');
    if (result._tag === 'Err') {
      expect(result.error.type).toBe('InvalidSlug');
    }
  });

  it('rejects slugs with Japanese characters', () => {
    const result = createSlug('日本語-slug');
    expect(result._tag).toBe('Err');
    if (result._tag === 'Err') {
      expect(result.error.type).toBe('InvalidSlug');
    }
  });

  it('rejects empty strings', () => {
    const result = createSlug('');
    expect(result._tag).toBe('Err');
    if (result._tag === 'Err') {
      expect(result.error.type).toBe('InvalidSlug');
    }
  });

  it('rejects slugs with spaces', () => {
    const result = createSlug('invalid slug');
    expect(result._tag).toBe('Err');
  });

  it('rejects slugs with underscores', () => {
    const result = createSlug('invalid_slug');
    expect(result._tag).toBe('Err');
  });
});

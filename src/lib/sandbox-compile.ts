/**
 * Compiles a sandbox's source into a `Program`. The build compiles each note's
 * code; the browser loads this module, and Sucrase with it, only to run code
 * the reader has edited.
 */
import { transform } from 'sucrase';
import type { Result } from './sandbox.ts';
import type { Program } from './sandbox-frame.ts';

export function compile(source: string): Result<Program, string> {
  try {
    const { code } = transform(source, { transforms: ['jsx', 'imports'], production: true });
    return { ok: true, value: code as Program };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

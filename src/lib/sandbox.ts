/**
 * Runnable code fences. A fence marked `sandbox` can be run in the article:
 *
 * ```jsx sandbox react="17.0.1" title="src/App.js" panel="console"
 *
 * `panel` is optional: the pane shown first beside the editor, `result` by default.
 *
 * The note states only that the code runs, the React version it was checked
 * with, and the file name. How it runs (editor, sandboxed iframe, React
 * runtime) lives in the blog, so a note stays plain Markdown.
 *
 * This module is the domain core: types, parsers, and pure functions, with no
 * DOM and no I/O. Callers at the edges (the Markdown transformer, the runtime
 * endpoint) turn an `Err` into a build failure.
 */

export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };
const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

/** An exact React version such as `17.0.1`. Only `parseReactVersion` makes one. */
export type ReactVersion = string & { readonly brand: 'ReactVersion' };

export function parseReactVersion(text: string): ReactVersion | undefined {
  return /^\d+\.\d+\.\d+$/.test(text) ? (text as ReactVersion) : undefined;
}

/** How the runtime mounts the app: React 18 replaced `ReactDOM.render` with `createRoot`. */
export type MountApi = 'render' | 'createRoot';

export const mountApi = (version: ReactVersion): MountApi => (Number(version.split('.')[0]) >= 18 ? 'createRoot' : 'render');

/** Where the blog serves the React runtime for a version. */
export const runtimePath = (version: ReactVersion): string => `/sandbox/react-${version}.js`;

/** What the runtime file assigns the modules to, keyed by the specifier code imports them with. */
export const runtimeGlobal = '__sandboxModules';

/** The modules sandbox code may import with a given React version. */
export const runtimeModules = (version: ReactVersion): readonly string[] =>
  mountApi(version) === 'createRoot'
    ? ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client']
    : ['react', 'react/jsx-runtime', 'react-dom'];

/** The pane shown beside the editor: the rendered app, or what the code logged. */
export type Panel = 'result' | 'console';

export type SandboxFence = { react: ReactVersion; file: string; panel: Panel };

export type FenceError =
  | { kind: 'unsupported-lang'; lang: string }
  | { kind: 'missing-react' }
  | { kind: 'inexact-react'; react: string }
  | { kind: 'missing-title' }
  | { kind: 'unknown-panel'; panel: string };

/** A code fence is plain, a sandbox, or a sandbox written wrong. */
export type Fence = { kind: 'plain' } | { kind: 'sandbox'; sandbox: SandboxFence } | { kind: 'invalid'; error: FenceError };

const sandboxLangs = new Set(['js', 'jsx']);
const attribute = (meta: string, name: string): string | undefined => meta.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`))?.[1];

function parseSandbox(lang: string, meta: string): Result<SandboxFence, FenceError> {
  if (!sandboxLangs.has(lang)) return err({ kind: 'unsupported-lang', lang });
  const reactText = attribute(meta, 'react');
  if (reactText === undefined) return err({ kind: 'missing-react' });
  const react = parseReactVersion(reactText);
  if (!react) return err({ kind: 'inexact-react', react: reactText });
  const file = attribute(meta, 'title');
  if (!file) return err({ kind: 'missing-title' });
  const panel = attribute(meta, 'panel') ?? 'result';
  if (panel !== 'result' && panel !== 'console') return err({ kind: 'unknown-panel', panel });
  return ok({ react, file, panel });
}

/** Classifies a fence from its language and the rest of its info string. */
export function parseFence(lang: string, meta: string): Fence {
  if (!/(?:^|\s)sandbox(?:\s|$)/.test(meta)) return { kind: 'plain' };
  const sandbox = parseSandbox(lang, meta);
  return sandbox.ok ? { kind: 'sandbox', sandbox: sandbox.value } : { kind: 'invalid', error: sandbox.error };
}

export function describeFenceError(error: FenceError): string {
  switch (error.kind) {
    case 'unsupported-lang':
      return `a sandbox fence must be js or jsx, not "${error.lang}"`;
    case 'missing-react':
      return 'a sandbox fence needs react="x.y.z"';
    case 'inexact-react':
      return `a sandbox fence needs an exact React version, not react="${error.react}"`;
    case 'missing-title':
      return 'a sandbox fence needs title="..."';
    case 'unknown-panel':
      return `a sandbox fence's panel must be "result" or "console", not "${error.panel}"`;
  }
}

const fenceInfo = /^ {0,3}(?:`{3,}|~{3,})(\w+)[ \t]+(.+)$/gm;

/** Every fence in a note's Markdown that has an info string after the language. */
export const fences = (markdown: string): Fence[] =>
  [...markdown.matchAll(fenceInfo)].map(([, lang, meta]) => parseFence(lang, meta));

/** The React versions a note's sandbox fences run with. Invalid fences are the Markdown transformer's to report. */
export function sandboxVersions(markdown: string): ReactVersion[] {
  const versions = fences(markdown).flatMap((fence) => (fence.kind === 'sandbox' ? [fence.sandbox.react] : []));
  return [...new Set(versions)];
}

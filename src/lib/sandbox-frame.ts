/**
 * The protocol between the page and the sandboxed iframe that runs a fence's
 * code: building the iframe document and parsing what the iframe posts back. Pure functions only; src/lib/sandbox-client.ts does
 * the DOM work.
 *
 * Security model. The iframe has `sandbox="allow-scripts allow-forms"` and no
 * `allow-same-origin`, so its code runs in an opaque origin: it cannot read
 * this page, its cookies or storage, navigate the top window, or open popups.
 * Its CSP lets it run its own inline scripts and the one React runtime file
 * from this site, and fetch nothing else. `allow-forms` is there because
 * without it the browser fires no submit event, so React 19 form actions never
 * run; `form-action 'none'` still stops any form from actually submitting. The page trusts no
 * message from it: a message counts only if it comes from that iframe's window,
 * carries the nonce of the current run, and parses as a `FrameMessage`, and its
 * text is only ever shown with `textContent`.
 */
import { mountApi, type MountApi, type ReactVersion, runtimeGlobal } from './sandbox.ts';

/** Source code turned into a CommonJS function body that `require`s react and react-dom. See ./sandbox-compile.ts. */
export type Program = string & { readonly brand: 'Program' };

export type ConsoleLevel = 'log' | 'info' | 'warn' | 'error';

export type FrameMessage = { type: 'console'; level: ConsoleLevel; text: string };

const consoleLevels: ReadonlySet<string> = new Set<ConsoleLevel>(['log', 'info', 'warn', 'error']);

/** Accepts `data` only when it is a message of the run identified by `nonce`. */
export function parseFrameMessage(data: unknown, nonce: string): FrameMessage | undefined {
  if (typeof data !== 'object' || data === null) return undefined;
  const message = data as Record<string, unknown>;
  if (message.nonce !== nonce) return undefined;
  if (message.type === 'console' && typeof message.level === 'string' && consoleLevels.has(message.level) && typeof message.text === 'string') {
    return { type: 'console', level: message.level as ConsoleLevel, text: message.text };
  }
  return undefined;
}

/* The next two functions run inside the iframe. They are serialized with
 * Function.prototype.toString, so they may refer to nothing outside their own
 * body. */

function frameConsole(nonce: string): void {
  const send = (message: object): void => parent.postMessage({ ...message, nonce }, '*');
  const format = (value: unknown): string => {
    if (typeof value === 'string') return value;
    try {
      return JSON.stringify(value) ?? String(value);
    } catch {
      return String(value);
    }
  };
  for (const level of ['log', 'info', 'warn', 'error'] as const) {
    const original = console[level].bind(console);
    console[level] = (...args: unknown[]) => {
      original(...args);
      send({ type: 'console', level, text: args.map(format).join(' ') });
    };
  }
  addEventListener('error', (event) => send({ type: 'console', level: 'error', text: String(event.message) }));
  addEventListener('unhandledrejection', (event) => send({ type: 'console', level: 'error', text: format(event.reason) }));
}

function frameRun(program: string, mount: 'render' | 'createRoot', globalName: string): void {
  type Api = Record<string, (...args: unknown[]) => unknown>;
  const modules = (window as unknown as Record<string, Record<string, Api>>)[globalName];
  const require = (name: string): Api => {
    if (Object.hasOwn(modules, name)) return modules[name];
    throw new Error(`この実行環境では "${name}" を読み込めない。読み込めるのは ${Object.keys(modules).join('、')} だけ。`);
  };
  const React = require('react');
  const module = { exports: {} as { default?: unknown } };
  try {
    // oxlint-disable-next-line no-new-func -- runs the reader's code, inside the sandboxed iframe, on purpose
    new Function('require', 'module', 'exports', program)(require, module, module.exports);
    const App = module.exports.default;
    if (typeof App !== 'function') throw new Error('export default でコンポーネントを書き出していない。');
    const root = document.getElementById('root');
    const element = React.createElement(App);
    if (mount === 'createRoot') (require('react-dom/client').createRoot(root) as { render(element: unknown): void }).render(element);
    else require('react-dom').render(element, root);
  } catch (error) {
    console.error(String(error));
  }
}

const json = (value: unknown): string => JSON.stringify(value).replace(/</g, '\\u003c');
const attr = (value: string): string => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export type Run = { program: Program; react: ReactVersion; runtimeUrl: string; nonce: string };

/** The `srcdoc` of the iframe for one run. */
export function frameDocument({ program, react, runtimeUrl, nonce }: Run): string {
  const mount: MountApi = mountApi(react);
  const csp = `default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' ${runtimeUrl}; style-src 'unsafe-inline'; img-src data:; form-action 'none'`;
  return `<!doctype html>
<html lang="ja">
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${attr(csp)}">
<style>
  :root { color-scheme: dark; }
  body { margin: 0; padding: 12px 16px; background: #0a0a0f; color: #e0e0e0; font: 15px/1.7 system-ui, 'Hiragino Sans', sans-serif; }
  h1, h2, h3 { margin: 0.75em 0 0.25em; font-size: 1.05em; line-height: 1.4; }
  h1:first-child, h2:first-child, h3:first-child { margin-top: 0; }
  p { margin: 0.25em 0; }
  button { font: inherit; font-size: 0.875em; color: #e0e0e0; background: #1a1a25; border: 1px solid #3a3a4a; border-radius: 4px; padding: 2px 10px; cursor: pointer; }
  button:hover { border-color: #00fff9; }
  button:focus-visible { outline: 2px solid #00fff9; outline-offset: 2px; }
  input, textarea, select { font: inherit; color: #e0e0e0; background: #12121a; border: 1px solid #3a3a4a; border-radius: 4px; padding: 2px 8px; }
  input:focus-visible, textarea:focus-visible, select:focus-visible { outline: 2px solid #00fff9; outline-offset: 1px; }
  ::placeholder { color: #8f8fa8; }
</style>
<script>(${frameConsole.toString()})(${json(nonce)});</script>
<script src="${attr(runtimeUrl)}"></script>
<div id="root"></div>
<script>(${frameRun.toString()})(${json(program)}, ${json(mount)}, ${json(runtimeGlobal)});</script>
</html>`;
}

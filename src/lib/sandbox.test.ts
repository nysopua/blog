import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mountApi, parseFence, parseReactVersion, runtimeModules, runtimePath, sandboxVersions, type ReactVersion } from './sandbox.ts';
import { compile } from './sandbox-compile.ts';
import { frameDocument, parseFrameMessage, type Program } from './sandbox-frame.ts';

const v = (text: string): ReactVersion => parseReactVersion(text) ?? assert.fail(text);

test('a fence without the sandbox flag is plain', () => {
  assert.deepEqual(parseFence('jsx', 'title="src/App.js"'), { kind: 'plain' });
  assert.deepEqual(parseFence('jsx', 'title="sandbox.js"'), { kind: 'plain' });
});

test('a sandbox fence carries its React version and file name', () => {
  assert.deepEqual(parseFence('jsx', 'sandbox react="17.0.1" title="src/App.js"'), {
    kind: 'sandbox',
    sandbox: { react: '17.0.1', file: 'src/App.js', panel: 'result' },
  });
  assert.deepEqual(parseFence('jsx', 'sandbox react="17.0.1" title="src/App.js" panel="console"'), {
    kind: 'sandbox',
    sandbox: { react: '17.0.1', file: 'src/App.js', panel: 'console' },
  });
});

test('a sandbox fence written wrong is invalid, with the reason', () => {
  assert.deepEqual(parseFence('ts', 'sandbox react="17.0.1" title="a.ts"'), { kind: 'invalid', error: { kind: 'unsupported-lang', lang: 'ts' } });
  assert.deepEqual(parseFence('jsx', 'sandbox title="a.js"'), { kind: 'invalid', error: { kind: 'missing-react' } });
  assert.deepEqual(parseFence('jsx', 'sandbox react="^17" title="a.js"'), { kind: 'invalid', error: { kind: 'inexact-react', react: '^17' } });
  assert.deepEqual(parseFence('jsx', 'sandbox react="17.0.1"'), { kind: 'invalid', error: { kind: 'missing-title' } });
  assert.deepEqual(parseFence('jsx', 'sandbox react="17.0.1" title="a.js" panel="log"'), { kind: 'invalid', error: { kind: 'unknown-panel', panel: 'log' } });
});

test('sandboxVersions lists each version once and ignores plain fences', () => {
  const markdown = [
    '```jsx sandbox react="17.0.1" title="a.js"',
    'x',
    '```',
    '```js title="b.js"',
    '```',
    '```jsx sandbox react="17.0.1" title="c.js"',
    '```',
  ].join('\n');
  assert.deepEqual(sandboxVersions(markdown), ['17.0.1']);
});

test('React 18 and later mount with createRoot', () => {
  assert.equal(mountApi(v('17.0.1')), 'render');
  assert.equal(mountApi(v('18.3.1')), 'createRoot');
  assert.equal(runtimePath(v('17.0.1')), '/sandbox/react-17.0.1.js');
});

test('code imports react-dom/client only where it exists', () => {
  assert.deepEqual(runtimeModules(v('17.0.1')), ['react', 'react/jsx-runtime', 'react-dom']);
  assert.deepEqual(runtimeModules(v('19.3.1')), ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client']);
});

test('compile turns JSX and imports into a CommonJS body, and reports syntax errors', () => {
  const program = compile("import React from 'react';\nexport default function App() { return <p>hi</p>; }");
  assert.ok(program.ok);
  assert.match(program.value, /require\('react'\)/);
  assert.match(program.value, /createElement\('p'/);
  assert.equal(compile('function (').ok, false);
});

test('the frame accepts only well-formed messages of the current run', () => {
  assert.deepEqual(parseFrameMessage({ nonce: 'n', type: 'console', level: 'log', text: 'hi' }, 'n'), {
    type: 'console',
    level: 'log',
    text: 'hi',
  });
  assert.equal(parseFrameMessage({ nonce: 'old', type: 'console', level: 'log', text: 'hi' }, 'n'), undefined);
  assert.equal(parseFrameMessage({ nonce: 'n', type: 'console', level: 'debug', text: 'hi' }, 'n'), undefined);
  assert.equal(parseFrameMessage({ nonce: 'n', type: 'console', level: 'log', text: 1 }, 'n'), undefined);
  assert.equal(parseFrameMessage({ nonce: 'n', type: 'height', height: 120 }, 'n'), undefined);
  assert.equal(parseFrameMessage('hi', 'n'), undefined);
});

test('the frame document cannot be broken out of by the code it carries', () => {
  const html = frameDocument({
    program: '"</script><script>alert(1)</script>"' as Program,
    react: v('17.0.1'),
    runtimeUrl: 'https://example.test/sandbox/react-17.0.1.js',
    nonce: 'n',
  });
  assert.equal(html.match(/<script\b/g)?.length, 3);
  assert.match(html, /default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' https:\/\/example\.test\/sandbox\/react-17\.0\.1\.js;/);
  assert.match(html, /form-action 'none'/);
});

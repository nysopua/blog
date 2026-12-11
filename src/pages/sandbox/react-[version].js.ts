import { build } from 'esbuild';
import type { APIRoute, GetStaticPaths } from 'astro';
import { getVisibleNotes } from '../../lib/notes';
import { parseReactVersion, runtimeGlobal, runtimeModules, sandboxVersions } from '../../lib/sandbox';

// Bundles React from the lockfile instead of loading a CDN: the sandbox iframe
// may load scripts from this file alone. Each version a note asks for is a
// package.json alias, e.g. "react-19.3.1": "npm:react@19.3.1", so pnpm pins
// and verifies it. Bundling the npm packages, not their UMD builds, keeps this
// working for React 19, which ships none.

export const getStaticPaths = (async () => {
  const notes = await getVisibleNotes();
  const versions = new Set(notes.flatMap((note) => sandboxVersions(note.body ?? '')));
  return [...versions].map((version) => ({ params: { version } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params }) => {
  const version = parseReactVersion(String(params.version));
  if (!version) return new Response(null, { status: 404 });
  const specifiers = runtimeModules(version);
  const entry = [
    ...specifiers.map((specifier, i) => `import m${i} from ${JSON.stringify(specifier)};`),
    `globalThis[${JSON.stringify(runtimeGlobal)}] = { ${specifiers.map((specifier, i) => `${JSON.stringify(specifier)}: m${i}`).join(', ')} };`,
  ].join('\n');
  const aliases = { react: `react-${version}`, 'react-dom': `react-dom-${version}` };
  let result;
  try {
    result = await build({
      stdin: { contents: entry, resolveDir: process.cwd(), loader: 'js' },
      bundle: true,
      write: false,
      format: 'iife',
      minify: true,
      alias: aliases,
      define: { 'process.env.NODE_ENV': '"production"' },
      logLevel: 'silent',
    });
  } catch (error) {
    throw new Error(
      `A note runs React ${version} in a sandbox. Add "${aliases.react}": "npm:react@${version}" and "${aliases['react-dom']}": "npm:react-dom@${version}" to package.json.`,
      { cause: error },
    );
  }
  return new Response(result.outputFiles[0].text, { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });
};

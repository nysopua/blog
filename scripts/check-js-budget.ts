import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { budget } from './js-budget.ts';

const distDir = resolve(process.argv[2] ?? 'dist');
const origin = 'https://budget.invalid';
const jsTypes = new Set(['', 'module', 'text/javascript', 'application/javascript']);

type PageResult = { route: string; bytes: number; limit: number; reasons: string[]; sources: string[]; errors: string[] };

const attributes = (tag: string): Map<string, string> =>
  new Map(
    [...tag.matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)].map((m) => [
      m[1].toLowerCase(),
      m[2] ?? m[3] ?? m[4] ?? '',
    ]),
  );

function routeOf(htmlFile: string): string {
  const path = `/${relative(distDir, htmlFile).split(sep).join('/')}`;
  return path.endsWith('/index.html') ? path.slice(0, -'index.html'.length) : path;
}

function fileOf(url: URL): string {
  const path = decodeURIComponent(url.pathname);
  return join(distDir, path.endsWith('/') ? `${path}index.html` : path);
}

// Static `import ... from "x"`, bare `import "x"`, and dynamic `import("x")` of a path or URL in an emitted
// module. The bundler may quote with backticks.
const importedUrls = (code: string): string[] =>
  [...code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)(["'`])((?:\.{0,2}\/|https?:)[^"'`]*)\1/g)].map((m) => m[2]);

function checkPage(htmlFile: string): PageResult {
  const route = routeOf(htmlFile);
  const html = readFileSync(htmlFile, 'utf8');
  const features = Object.values(budget.features).filter((feature) => html.includes(feature.marker));
  const override = budget.routes[route];
  const result: PageResult = {
    route,
    bytes: 0,
    limit: override?.bytes ?? features.reduce((sum, feature) => sum + feature.bytes, budget.defaultBytes),
    reasons: override ? [override.reason] : features.map((feature) => feature.reason),
    sources: [],
    errors: [],
  };
  const queue: URL[] = [];

  for (const [, tag, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    const attrs = attributes(tag);
    if (!jsTypes.has((attrs.get('type') ?? '').toLowerCase())) continue;
    const src = attrs.get('src');
    if (src === undefined) {
      const size = Buffer.byteLength(body);
      result.bytes += size;
      result.sources.push(`inline <script> ${size} B`);
    } else queue.push(new URL(src, origin + route));
  }
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
    const attrs = attributes(tag);
    const href = attrs.get('href');
    if (attrs.get('rel')?.toLowerCase().split(/\s+/).includes('modulepreload') && href) queue.push(new URL(href, origin + route));
  }

  const seen = new Set<string>();
  for (let url = queue.shift(); url; url = queue.shift()) {
    if (seen.has(url.href)) continue;
    seen.add(url.href);
    if (url.origin !== origin) {
      result.errors.push(`external script ${url.href} has unknown size`);
      continue;
    }
    const file = fileOf(url);
    if (!existsSync(file)) {
      result.errors.push(`${url.pathname} is referenced but missing from dist`);
      continue;
    }
    const size = statSync(file).size;
    result.bytes += size;
    result.sources.push(`${url.pathname} ${size} B`);
    queue.push(...importedUrls(readFileSync(file, 'utf8')).map((spec) => new URL(spec, url)));
  }
  return result;
}

if (!existsSync(distDir)) {
  console.error(`dist directory not found: ${distDir} (run pnpm build first)`);
  process.exit(1);
}

const pages = readdirSync(distDir, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
  .map((entry) => checkPage(join(entry.parentPath, entry.name)))
  .sort((a, b) => a.route.localeCompare(b.route));

const failed = pages.filter((page) => page.bytes > page.limit || page.errors.length > 0);
const width = Math.max(...pages.map((page) => page.route.length), 'route'.length);
console.log(`${'route'.padEnd(width)}  ${'bytes'.padStart(8)}  ${'budget'.padStart(8)}  status`);
for (const page of pages) {
  const status = failed.includes(page) ? 'OVER' : 'ok';
  console.log(
    `${page.route.padEnd(width)}  ${String(page.bytes).padStart(8)}  ${String(page.limit).padStart(8)}  ${status}${page.reasons.length > 0 ? `  (${page.reasons.join('; ')})` : ''}`,
  );
  for (const line of [...page.sources, ...page.errors]) console.log(`${' '.repeat(width)}    ${line}`);
}

const stale = Object.keys(budget.routes).filter((route) => !pages.some((page) => page.route === route));
for (const route of stale) console.warn(`warning: budget override for ${route} matches no page in dist`);

if (failed.length > 0) {
  console.error(`\n${failed.length} page(s) over the JS budget`);
  process.exit(1);
}
console.log(`\n${pages.length} page(s) within the JS budget`);

import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

const notesDir = resolve(process.env.NOTES_DIR ?? '../notes');
const work = mkdtempSync(join(tmpdir(), 'notes-boundary-'));
const id = randomUUID().slice(0, 8);
const failures: string[] = [];

const note = (frontmatter: string, body: string): string => `---\n${frontmatter}\n---\n\n${body}\n`;

function fixtureDir(name: string, files: Record<string, string>, copyNotes = false): string {
  const dir = join(work, name);
  if (copyNotes) cpSync(notesDir, dir, { recursive: true, filter: (src) => !src.includes('/.git') });
  else mkdirSync(dir);
  for (const [file, text] of Object.entries(files)) writeFileSync(join(dir, file), text);
  return dir;
}

function build(dir: string): { ok: boolean; output: string; outDir: string } {
  const outDir = `${dir}-dist`;
  const run = spawnSync('pnpm', ['exec', 'astro', 'build', '--force', '--outDir', outDir], {
    env: { ...process.env, NOTES_DIR: dir, ASTRO_TELEMETRY_DISABLED: '1' },
    encoding: 'utf8',
  });
  return { ok: run.status === 0, output: `${run.stdout}${run.stderr}`, outDir };
}

const listFiles = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));

function check(name: string, pass: boolean, detail: string): void {
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!pass) failures.push(name);
}

function checkPrivateNotesStayOut(): void {
  const privateSlug = `private-fixture-${id}`;
  const privateMarker = `PRIVATE-MARKER-${id}`;
  const publicSlug = `public-fixture-${id}`;
  const publicMarker = `PUBLIC-MARKER-${id}`;
  const translationSlug = `translation-fixture-${id}`;
  const translationMarker = `TRANSLATION-MARKER-${id}`;
  const dir = fixtureDir(
    'leak',
    {
      [`${privateSlug}.md`]: note(
        `title: ${privateMarker}\ndate: 2026-11-18\ntags:\n  - ${privateMarker}\npublish: false`,
        `${privateMarker} must never reach dist.`,
      ),
      // A translation of someone else's article stays private even with publish: true.
      [`${translationSlug}.md`]: note(
        `title: ${translationMarker}\ndate: 2026-11-18\ntags:\n  - translation\npublish: true`,
        `${translationMarker} must never reach dist.`,
      ),
      [`${publicSlug}.md`]: note(
        'title: Public fixture\ndate: 2026-11-18T12:00:00+09:00\ntags: []\npublish: true',
        `${publicMarker} proves this build read the fixture notes.`,
      ),
    },
    true,
  );

  const result = build(dir);
  check('leak: build succeeds', result.ok, result.ok ? 'exit 0' : result.output.slice(-2000));
  if (!result.ok) return;

  const files = listFiles(result.outDir);
  const containing = (needle: string) =>
    files.filter((file) => file.includes(needle) || readFileSync(file).includes(needle)).map((file) => relative(result.outDir, file));

  const published = readdirSync(dir)
    .filter((file) => {
      if (!file.endsWith('.md')) return false;
      const text = readFileSync(join(dir, file), 'utf8');
      return /^publish:\s*true\s*$/m.test(text) && !/^\s*-\s*translation\s*$/m.test(text);
    })
    .map((file) => file.replace(/\.md$/, ''))
    .sort();
  const routes = readdirSync(join(result.outDir, 'blog'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  check('leak: /blog/* routes equal the publish: true notes', routes.join() === published.join(), routes.join(', '));
  check('leak: public fixture marker is in dist', containing(publicMarker).length > 0, containing(publicMarker).join(', '));
  check('leak: private marker is absent from dist', containing(privateMarker).length === 0, `${containing(privateMarker).length} files`);
  check('leak: private slug is absent from dist', containing(privateSlug).length === 0, `${containing(privateSlug).length} files`);
  check('leak: translation marker is absent from dist', containing(translationMarker).length === 0, `${containing(translationMarker).length} files`);
  check('leak: translation slug is absent from dist', containing(translationSlug).length === 0, `${containing(translationSlug).length} files`);
  check('leak: no .js files in dist', !files.some((file) => file.endsWith('.js')), `${files.length} files scanned`);
}

const valid = { title: 'title: Bad fixture', date: 'date: 2026-11-18', tags: 'tags: []', publish: 'publish: true' };

const badFrontmatter: Record<string, string> = {
  'missing-title': [valid.date, valid.tags, valid.publish].join('\n'),
  'publish-string': [valid.title, valid.date, valid.tags, 'publish: "yes"'].join('\n'),
  'unknown-key': [...Object.values(valid), 'excerpt: text'].join('\n'),
  'date-not-a-date': [valid.title, 'date: someday', valid.tags, valid.publish].join('\n'),
};

function checkBadFrontmatterFails(): void {
  for (const [name, frontmatter] of Object.entries(badFrontmatter)) {
    const slug = `bad-${name}`;
    const result = build(fixtureDir(slug, { [`${slug}.md`]: note(frontmatter, 'Body.') }));
    const named = result.output.includes(slug);
    const reason = result.output.split('\n').find((line) => line.includes(slug))?.trim() ?? '';
    check(`schema: ${name} fails the build`, !result.ok && named, result.ok ? 'build succeeded' : reason);
  }
}

try {
  if (!existsSync(notesDir)) throw new Error(`Notes directory not found: ${notesDir} (set NOTES_DIR)`);
  checkPrivateNotesStayOut();
  checkBadFrontmatterFails();
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (failures.length > 0) {
  console.error(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log('\nAll checks passed');

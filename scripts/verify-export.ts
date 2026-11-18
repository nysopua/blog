/**
 * Re-parses every note written by export-notion.ts and compares its structure with the live Notion page.
 * Exits non-zero on any mismatch.
 *
 * Usage: NOTES_DIR=../notes npx tsx --env-file=.env scripts/verify-export.ts
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { RichTextItemResponse } from '@notionhq/client';
import type { Nodes } from 'mdast';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { gfm } from 'micromark-extension-gfm';
import { parse } from 'yaml';
import { fetchNotes, pastedFence, property, titleOf, type Block } from './export-notion';

const COLUMNS = ['h1', 'h2', 'h3', 'code', 'table', 'row', 'li', 'quote', 'hr', 'bold', 'icode'] as const;
type Counts = Record<(typeof COLUMNS)[number], number>;

const zero = (): Counts => Object.fromEntries(COLUMNS.map((column) => [column, 0])) as Counts;

const runs = (rich: RichTextItemResponse[], annotation: 'bold' | 'code'): number =>
  rich.filter((r, i) => r.annotations[annotation] && !rich[i - 1]?.annotations[annotation]).length;

const richTextsOf = (block: Block): RichTextItemResponse[][] => {
  if (block.type === 'table_row') return block.table_row.cells;
  if (block.type === 'code') return [];
  const data = (block as Record<string, unknown>)[block.type] as { rich_text?: RichTextItemResponse[] };
  return data.rich_text ? [data.rich_text] : [];
};

const NOTION_COLUMN: Partial<Record<Block['type'], keyof Counts>> = {
  heading_1: 'h1',
  heading_2: 'h2',
  heading_3: 'h3',
  code: 'code',
  table: 'table',
  table_row: 'row',
  bulleted_list_item: 'li',
  numbered_list_item: 'li',
  quote: 'quote',
  divider: 'hr',
};

const countNotion = (blocks: Block[], counts: Counts, repaired: { fences: number }): Counts => {
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (pastedFence(block, blocks[i + 1])) {
      counts.code++;
      repaired.fences++;
      i++;
      continue;
    }
    const column = NOTION_COLUMN[block.type];
    if (column) counts[column]++;
    for (const rich of richTextsOf(block)) {
      counts.bold += runs(rich, 'bold');
      counts.icode += runs(rich, 'code');
    }
    countNotion(block.children, counts, repaired);
  }
  return counts;
};

const MARKDOWN_COLUMN: Partial<Record<Nodes['type'], keyof Counts>> = {
  code: 'code',
  table: 'table',
  tableRow: 'row',
  listItem: 'li',
  blockquote: 'quote',
  thematicBreak: 'hr',
  strong: 'bold',
  inlineCode: 'icode',
};

const countMarkdown = (node: Nodes, counts: Counts): Counts => {
  const column = node.type === 'heading' ? (`h${node.depth}` as keyof Counts) : MARKDOWN_COLUMN[node.type];
  if (column && !(column in counts)) throw new Error(`unexpected ${column}`);
  if (column) counts[column]++;
  if ('children' in node) for (const child of node.children) countMarkdown(child, counts);
  return counts;
};

const FRONTMATTER_KEYS = new Set(['title', 'date', 'tags', 'publish', 'excerpt']);

const frontmatterProblems = (data: Record<string, unknown>, title: string, status: string): string[] =>
  [
    Object.keys(data).every((key) => FRONTMATTER_KEYS.has(key)) || `unexpected keys ${Object.keys(data)}`,
    data.title === title || `title ${JSON.stringify(data.title)}`,
    (typeof data.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.date)) || `date ${JSON.stringify(data.date)}`,
    (Array.isArray(data.tags) && data.tags.every((tag) => typeof tag === 'string')) || `tags ${JSON.stringify(data.tags)}`,
    data.publish === (status === 'Published') || `publish ${data.publish} for Status ${status}`,
    data.excerpt === undefined || (typeof data.excerpt === 'string' && data.excerpt !== '') || `excerpt ${JSON.stringify(data.excerpt)}`,
  ].filter((check): check is string => check !== true);

const dir = resolve(process.env.NOTES_DIR ?? '../notes');
const notes = await fetchNotes();
const header = ['note', 'publish', ...COLUMNS, 'fences', 'result'];
const rows: string[][] = [];
const problems: string[] = [];
const totals = zero();

for (const note of notes) {
  const file = join(dir, `${note.slug}.md`);
  const repaired = { fences: 0 };
  const expected = countNotion(note.blocks, zero(), repaired);
  for (const column of COLUMNS) totals[column] += expected[column];
  if (!existsSync(file)) {
    problems.push(`${note.slug}: ${file} is missing`);
    rows.push([note.slug, '-', ...COLUMNS.map(() => '-'), '-', 'MISSING']);
    continue;
  }
  const text = readFileSync(file, 'utf8');
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  const data = match ? (parse(match[1]) as Record<string, unknown>) : {};
  const status = property(note.page, 'Status', 'select').select?.name ?? '';
  const pageProblems = match ? frontmatterProblems(data, titleOf(note.page), status) : ['no frontmatter'];
  const tree = fromMarkdown(text.slice(match?.[0].length ?? 0), { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
  const actual = countMarkdown(tree, zero());
  const cells = COLUMNS.map((column) => (expected[column] === actual[column] ? `${actual[column]}` : `${expected[column]}≠${actual[column]}`));
  const mismatched = COLUMNS.filter((column) => expected[column] !== actual[column]);
  if (mismatched.length > 0) pageProblems.push(`counts differ (notion≠markdown): ${mismatched.join(', ')}`);
  problems.push(...pageProblems.map((problem) => `${note.slug}: ${problem}`));
  rows.push([note.slug, String(data.publish), ...cells, String(repaired.fences), pageProblems.length > 0 ? 'MISMATCH' : 'ok']);
}

const strays = readdirSync(dir).filter((name) => name.endsWith('.md') && !notes.some((note) => `${note.slug}.md` === name));
problems.push(...strays.map((name) => `${name}: no Notion page`));
rows.push(['notion total', '', ...COLUMNS.map((column) => `${totals[column]}`), '', '']);

const widths = header.map((_, i) => Math.max(...[header, ...rows].map((row) => row[i].length)));
for (const row of [header, ...rows]) console.log(row.map((cell, i) => cell.padEnd(widths[i])).join('  ').trimEnd());
for (const problem of problems) console.error(problem);
console.log(problems.length === 0 ? `\nall ${notes.length} notes match Notion` : `\n${problems.length} problem(s)`);
process.exitCode = problems.length === 0 ? 0 : 1;

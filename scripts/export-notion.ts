/**
 * One-shot migration: writes every page of the Notion database to NOTES_DIR/<slug>.md.
 *
 * Usage: NOTES_DIR=../notes npx tsx --env-file=.env scripts/export-notion.ts
 *
 * Any block or rich text it cannot convert stops the run with the page and block type.
 */

import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  Client,
  collectPaginatedAPI,
  isFullBlock,
  isFullPage,
  type BlockObjectResponse,
  type PageObjectResponse,
  type RichTextItemResponse,
} from '@notionhq/client';
import type { BlockContent, Code, Link, ListItem, PhrasingContent, TableRow } from 'mdast';
import { gfmToMarkdown } from 'mdast-util-gfm';
import { toMarkdown } from 'mdast-util-to-markdown';
import { bundledLanguages } from 'shiki';
import { stringify } from 'yaml';

export type Block = BlockObjectResponse & { children: Block[] };
export type Note = { slug: string; page: PageObjectResponse; blocks: Block[] };

const PUBLISH_BY_STATUS: Record<string, boolean> = { Published: true, Draft: false };

// These pages have an empty Slug property.
const SLUG_BY_TITLE: Record<string, string> = {
  'TypeScript: ジェネリクスと discriminated union、どちらで型を分岐させるか': 'generics-vs-discriminated-union',
  test: 'test',
};

const SHIKI_BY_NOTION_LANGUAGE: Record<string, string> = { 'plain text': 'text' };

const requiredEnv = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
};

const notion = new Client({ auth: requiredEnv('NOTION_TOKEN') });

type Property = PageObjectResponse['properties'][string];

export const property = <T extends Property['type']>(page: PageObjectResponse, name: string, type: T) => {
  const value = page.properties[name];
  if (value?.type !== type) throw new Error(`${page.url}: property "${name}" is not ${type}`);
  return value as Extract<Property, { type: T }>;
};

const plain = (rich: RichTextItemResponse[]): string => rich.map((r) => r.plain_text).join('');

export const titleOf = (page: PageObjectResponse): string => plain(property(page, 'Title', 'title').title);

const slugOf = (page: PageObjectResponse): string => {
  const slug = plain(property(page, 'Slug', 'rich_text').rich_text) || SLUG_BY_TITLE[titleOf(page)];
  if (!/^[a-z0-9-]+$/.test(slug ?? '')) throw new Error(`${titleOf(page)}: no usable slug ("${slug}")`);
  return slug;
};

const tokyoDate = (iso: string): string => new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' });

const frontmatterOf = (page: PageObjectResponse) => {
  const status = property(page, 'Status', 'select').select?.name ?? '';
  const publish = PUBLISH_BY_STATUS[status];
  if (publish === undefined) throw new Error(`${titleOf(page)}: unknown Status "${status}"`);
  const excerpt = plain(property(page, 'Excerpt', 'rich_text').rich_text);
  return {
    title: titleOf(page),
    date: tokyoDate(property(page, 'PublishedAt', 'date').date?.start ?? property(page, '作成日時', 'created_time').created_time),
    tags: property(page, 'Tags', 'multi_select').multi_select.map((tag) => tag.name),
    publish,
    ...(excerpt && { excerpt }),
  };
};

const fetchChildren = async (blockId: string): Promise<Block[]> => {
  const results = await collectPaginatedAPI(notion.blocks.children.list, { block_id: blockId });
  return Promise.all(
    results.map(async (block) => {
      if (!isFullBlock(block)) throw new Error(`partial block ${block.id}`);
      return { ...block, children: block.has_children ? await fetchChildren(block.id) : [] };
    }),
  );
};

export const fetchNotes = async (): Promise<Note[]> => {
  const database = await notion.databases.retrieve({ database_id: requiredEnv('NOTION_DATABASE_ID') });
  if (!('data_sources' in database)) throw new Error('partial database response');
  const pages = await collectPaginatedAPI(notion.dataSources.query, { data_source_id: database.data_sources[0].id });
  const notes: Note[] = [];
  for (const page of pages) {
    if (!isFullPage(page)) throw new Error(`partial page ${page.id}`);
    notes.push({ slug: slugOf(page), page, blocks: await fetchChildren(page.id) });
  }
  const slugs = notes.map((note) => note.slug);
  if (new Set(slugs).size !== slugs.length) throw new Error(`duplicate slugs: ${slugs.join(', ')}`);
  return notes;
};

const textWithBreaks = (value: string): PhrasingContent[] =>
  value.split('\n').flatMap((line, i): PhrasingContent[] => [
    ...(i > 0 ? [{ type: 'break' as const }] : []),
    ...(line ? [{ type: 'text' as const, value: line }] : []),
  ]);

const segment = (r: RichTextItemResponse, at: string): PhrasingContent[] => {
  if (r.type !== 'text') throw new Error(`${at}: ${r.type} rich text is not supported`);
  if (r.href?.startsWith('/')) throw new Error(`${at}: link to a Notion page (${r.href})`);
  const { bold, italic, strikethrough, code } = r.annotations;
  if (code && r.plain_text.includes('\n')) throw new Error(`${at}: multi-line inline code`);
  let nodes: PhrasingContent[] = code ? [{ type: 'inlineCode', value: r.plain_text }] : textWithBreaks(r.plain_text);
  if (strikethrough) nodes = [{ type: 'delete', children: nodes }];
  if (italic) nodes = [{ type: 'emphasis', children: nodes }];
  if (bold) nodes = [{ type: 'strong', children: nodes }];
  if (r.href) nodes = [{ type: 'link', url: r.href, children: nodes }];
  return nodes;
};

// Notion splits rich text wherever any annotation changes, so equal neighbours are joined back into one node.
const merge = (nodes: PhrasingContent[]): PhrasingContent[] => {
  const out: PhrasingContent[] = [];
  for (const node of nodes) {
    const prev = out.at(-1);
    if (prev?.type !== node.type) out.push(node);
    else if ('value' in prev && 'value' in node) prev.value += node.value;
    else if ('children' in prev && 'children' in node && (prev.type !== 'link' || prev.url === (node as Link).url))
      prev.children = merge([...prev.children, ...node.children]);
    else out.push(node);
  }
  return out;
};

// CommonMark emphasis cannot start or end with a space, so edge spaces move outside it.
const hoistSpaces = (nodes: PhrasingContent[]): PhrasingContent[] =>
  merge(
    nodes.flatMap((node): PhrasingContent[] => {
      if (node.type === 'link') return [{ ...node, children: hoistSpaces(node.children) }];
      if (node.type !== 'strong' && node.type !== 'emphasis' && node.type !== 'delete') return [node];
      const children = hoistSpaces(node.children);
      const first = children[0];
      const lead = first?.type === 'text' ? /^\s*/.exec(first.value)![0] : '';
      if (first?.type === 'text') first.value = first.value.slice(lead.length);
      const last = children.at(-1);
      const trail = last?.type === 'text' ? /\s*$/.exec(last.value)![0] : '';
      if (last?.type === 'text') last.value = last.value.slice(0, last.value.length - trail.length);
      const kept = children.filter((child) => child.type !== 'text' || child.value !== '');
      return [...textWithBreaks(lead), ...(kept.length > 0 ? [{ ...node, children: kept }] : []), ...textWithBreaks(trail)];
    }),
  );

const phrasing = (rich: RichTextItemResponse[], at: string): PhrasingContent[] =>
  hoistSpaces(merge(rich.flatMap((r) => segment(r, at))));

const isShikiLanguage = (lang: string): boolean => Object.hasOwn(bundledLanguages, lang);

const shikiLanguage = (notionLanguage: string, at: string): string => {
  const lang = SHIKI_BY_NOTION_LANGUAGE[notionLanguage] ?? notionLanguage;
  if (lang !== 'text' && !isShikiLanguage(lang)) throw new Error(`${at}: no shiki language for "${notionLanguage}"`);
  return lang;
};

// A Markdown fence pasted into Notion arrives as a paragraph holding only the language ("jsx")
// followed by a paragraph that is one inline code span.
export const pastedFence = (label: Block | undefined, body: Block | undefined): Code | undefined => {
  if (label?.type !== 'paragraph' || body?.type !== 'paragraph') return undefined;
  const lang = plain(label.paragraph.rich_text);
  const [code, ...rest] = body.paragraph.rich_text;
  if (!isShikiLanguage(lang) || !code?.annotations.code || rest.length > 0) return undefined;
  return { type: 'code', lang, value: code.plain_text };
};

const heading = (depth: 1 | 2 | 3, rich: RichTextItemResponse[], at: string): BlockContent => ({
  type: 'heading',
  depth,
  children: phrasing(rich, at),
});

const convertBlock = (block: Block, where: string): BlockContent | undefined => {
  const at = `${where}: ${block.type} block`;
  if (block.children.length > 0 && block.type !== 'table') throw new Error(`${at} has children`);
  switch (block.type) {
    case 'paragraph':
      return block.paragraph.rich_text.length > 0 ? { type: 'paragraph', children: phrasing(block.paragraph.rich_text, at) } : undefined;
    case 'heading_1':
      return heading(1, block.heading_1.rich_text, at);
    case 'heading_2':
      return heading(2, block.heading_2.rich_text, at);
    case 'heading_3':
      return heading(3, block.heading_3.rich_text, at);
    case 'quote':
      return { type: 'blockquote', children: [{ type: 'paragraph', children: phrasing(block.quote.rich_text, at) }] };
    case 'divider':
      return { type: 'thematicBreak' };
    case 'code':
      if (block.code.caption.length > 0) throw new Error(`${at} has a caption`);
      return { type: 'code', lang: shikiLanguage(block.code.language, at), value: plain(block.code.rich_text) };
    case 'table':
      if (!block.table.has_column_header || block.table.has_row_header) throw new Error(`${at}: GFM needs a column header and no row header`);
      return {
        type: 'table',
        children: block.children.map((row): TableRow => {
          if (row.type !== 'table_row') throw new Error(`${at}: ${row.type} inside a table`);
          return { type: 'tableRow', children: row.table_row.cells.map((cell) => ({ type: 'tableCell', children: phrasing(cell, at) })) };
        }),
      };
    default:
      throw new Error(`${at} is not supported`);
  }
};

const convertBlocks = (blocks: Block[], where: string): BlockContent[] => {
  const out: BlockContent[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const fence = pastedFence(block, blocks[i + 1]);
    if (fence) {
      out.push(fence);
      i++;
      continue;
    }
    if (block.type === 'bulleted_list_item' || block.type === 'numbered_list_item') {
      const rich = block.type === 'numbered_list_item' ? block.numbered_list_item.rich_text : block.bulleted_list_item.rich_text;
      const item: ListItem = {
        type: 'listItem',
        spread: false,
        children: [{ type: 'paragraph', children: phrasing(rich, `${where}: ${block.type} block`) }, ...convertBlocks(block.children, where)],
      };
      const prev = out.at(-1);
      if (blocks[i - 1]?.type === block.type && prev?.type === 'list') prev.children.push(item);
      else out.push({ type: 'list', ordered: block.type === 'numbered_list_item', spread: false, children: [item] });
      continue;
    }
    const node = convertBlock(block, where);
    if (node) out.push(node);
  }
  return out;
};

export const render = (note: Note): string => {
  const body = toMarkdown(
    { type: 'root', children: convertBlocks(note.blocks, titleOf(note.page)) },
    { extensions: [gfmToMarkdown({ tablePipeAlign: false })], bullet: '-', rule: '-' },
  );
  return `---\n${stringify(frontmatterOf(note.page), { lineWidth: 0 })}---\n\n${body}`;
};

const main = async () => {
  const dir = resolve(process.env.NOTES_DIR ?? '../notes');
  const files = (await fetchNotes()).map((note) => [join(dir, `${note.slug}.md`), render(note)] as const);
  mkdirSync(dir, { recursive: true });
  for (const [file, markdown] of files) {
    writeFileSync(`${file}.tmp`, markdown);
    renameSync(`${file}.tmp`, file);
    console.log(`wrote ${file}`);
  }
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();

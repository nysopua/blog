import { readFileSync } from 'node:fs';
import type { satteri } from '@astrojs/markdown-satteri';
import type { transformerNotationDiff } from '@shikijs/transformers';
import { describeFenceError, parseFence } from './sandbox.ts';
import { compile } from './sandbox-compile.ts';

type ShikiTransformer = ReturnType<typeof transformerNotationDiff>;
type HastPlugin = NonNullable<NonNullable<Parameters<typeof satteri>[0]>['hastPlugins']>[number];

const isTag =
  (tag: string) =>
  <N extends object>(node: N): node is Extract<N, { tagName: string }> =>
    'tagName' in node && node.tagName === tag;

/**
 * Wraps each table in a focusable region that scrolls sideways, so a wide table
 * scrolls inside the article instead of widening the page.
 *
 * GFM has no row headers. A table whose top-left header cell is empty
 * (`| | 型 | 役割 |`) labels its rows with the first column, so those cells
 * become `<th scope="row">`.
 */
export const scrollableTables: HastPlugin = {
  name: 'scrollable-tables',
  element: {
    filter: ['table'],
    visit(node, ctx) {
      const corner = node.children.find(isTag('thead'))?.children.find(isTag('tr'))?.children.find(isTag('th'));
      if (corner && ctx.textContent(corner).trim() === '') {
        for (const row of node.children.filter(isTag('tbody')).flatMap((body) => body.children.filter(isTag('tr')))) {
          const cell = row.children.find(isTag('td'));
          if (!cell) continue;
          ctx.setField(cell, 'tagName', 'th');
          ctx.setProperty(cell, 'scope', 'row');
        }
      }
      ctx.wrapNode(node, {
        type: 'element',
        tagName: 'div',
        properties: { className: ['table-scroll'], tabIndex: 0, role: 'region', ariaLabel: '表' },
        children: [],
      });
    },
  },
};

const unlabeledLangs = new Set(['text', 'plaintext', 'txt']);

const span = (className: string, text: string) => ({
  type: 'element' as const,
  tagName: 'span',
  properties: { className: [className] },
  children: [{ type: 'text' as const, value: text }],
});

/**
 * Wraps each code block in `<figure class="code">` with a `<figcaption>` that
 * shows the file name from the fence meta (```ts title="src/order.ts") and the
 * language. Plain text blocks without a title get no caption.
 *
 * A `sandbox` fence (see ./sandbox.ts) also gets a hidden 「動かす」 icon button, and
 * the figure gets its React version and its code compiled ahead of time, so
 * the first run needs no compiler in the browser. The sandbox script shows the button, so a
 * page without that script never shows one that does nothing.
 *
 * Each indented line carries its indent as `--indent`, so on a phone, where
 * long lines wrap, the rest of a wrapped line hangs below its own code.
 */
export function transformerCodeFigure(): ShikiTransformer {
  return {
    name: 'code-figure',
    line(node) {
      const first = node.children[0];
      const indent = first?.type === 'element' && first.children[0]?.type === 'text' ? /^ */.exec(first.children[0].value)?.[0].length : 0;
      if (indent) node.properties.style = `--indent: ${indent}ch`;
    },
    root(root) {
      const { lang, meta } = this.options;
      const title = meta?.__raw?.match(/title="([^"]+)"/)?.[1];
      const fence = parseFence(lang, meta?.__raw ?? '');
      if (fence.kind === 'invalid') throw new Error(`${describeFenceError(fence.error)}: \`\`\`${lang} ${meta?.__raw}`);
      const sandbox = fence.kind === 'sandbox' ? fence.sandbox : undefined;
      const program = sandbox ? compile(this.source) : undefined;
      if (program && !program.ok) throw new Error(`sandbox code in ${sandbox?.file} does not compile: ${program.error}`);
      const labels = [];
      if (title) labels.push(span('title', title));
      if (sandbox) {
        labels.push({
          type: 'element' as const,
          tagName: 'button',
          properties: { type: 'button', className: ['sandbox-run'], dataSandboxRun: '', hidden: true, ariaLabel: '編集して動かす', title: '編集して動かす' },
          children: [
            {
              type: 'element' as const,
              tagName: 'svg',
              properties: { viewBox: '0 0 24 24', ariaHidden: 'true' },
              children: [{ type: 'element' as const, tagName: 'path', properties: { d: 'M8 7l-5 5l5 5M16 7l5 5l-5 5M14 4l-4 16' }, children: [] }],
            },
          ],
        });
      }
      if (!unlabeledLangs.has(lang)) labels.push(span('lang', lang));
      const caption = { type: 'element' as const, tagName: 'figcaption', properties: {}, children: labels };
      const pre = root.children.filter((node) => node.type === 'element');
      return {
        type: 'root',
        children: [
          {
            type: 'element',
            tagName: 'figure',
            properties:
              sandbox && program?.ok
                ? { className: ['code'], dataSandboxReact: sandbox.react, dataSandboxPanel: sandbox.panel, dataSandboxProgram: program.value }
                : { className: ['code'] },
            children: labels.length > 0 ? [caption, ...pre] : pre,
          },
        ],
      };
    },
  };
}

const premisePrefix = /^前提[:：]\s*/;
const sloganPrefix = /^合言葉[:：]\s*/;

/**
 * Turns a `## 前提: <fact>` section into `<section class="premise">`: the one
 * fact the article rests on, an optional `合言葉: …` line that makes it easy to
 * remember, and the ordered list right under them: what follows
 * from that fact. Each item gets an id (`premise-1`, …) so the body can link
 * back to it. Anything after the list stays outside the box.
 */
export const premiseBlocks: HastPlugin = {
  name: 'premise-blocks',
  element: {
    filter: ['h2'],
    visit(node, ctx) {
      const first = node.children[0];
      if (first?.type !== 'text' || !premisePrefix.test(first.value)) return;
      const parent = ctx.parent(node);
      const start = ctx.indexOf(node);
      if (start === undefined) return;
      // The box holds the fact, an optional `合言葉: …` line, and the list right
      // under them, nothing else. Sources, figures and commentary that follow
      // stay in the article flow.
      const elements = parent.children.slice(start + 1).filter((sibling) => sibling.type === 'element');
      const sloganLine = elements[0] && isTag('p')(elements[0]) && sloganPrefix.test(ctx.textContent(elements[0])) ? elements[0] : undefined;
      const next = elements[sloganLine ? 1 : 0];
      const list = next && isTag('ol')(next) ? next : undefined;
      let n = 0;
      const content = [];
      if (sloganLine) {
        const [head, ...tail] = sloganLine.children;
        content.push({
          ...sloganLine,
          properties: { className: ['premise-slogan'] },
          children: [
            span('premise-slogan-label', '合言葉'),
            ...(head?.type === 'text' ? [{ ...head, value: head.value.replace(sloganPrefix, '') }] : head ? [head] : []),
            ...tail,
          ],
        });
        ctx.removeNode(sloganLine);
      }
      if (list) {
        content.push({
          ...list,
          properties: { ...list.properties, className: ['premise-consequences'] },
          children: list.children.map((item) =>
            isTag('li')(item) ? { ...item, properties: { ...item.properties, id: `premise-${++n}` } } : item,
          ),
        });
        ctx.removeNode(list);
      }
      ctx.replaceNode(node, {
        type: 'element',
        tagName: 'section',
        properties: { className: ['premise'], ariaLabelledBy: 'premise' },
        children: [
          {
            ...node,
            properties: { ...node.properties, id: 'premise' },
            children: [
              span('premise-label', '前提'),
              {
                type: 'element',
                tagName: 'span',
                properties: { className: ['premise-fact'] },
                children: [{ ...first, value: first.value.replace(premisePrefix, '') }, ...node.children.slice(1)],
              },
            ],
          },
          ...content,
        ],
      } as never);
    },
  },
};

/**
 * Inlines a paragraph that holds only an SVG image (`![説明](./figures/x.svg)`)
 * as `<figure>`, so the drawing takes its colors from the site's CSS and its
 * text stays text. The image's alt becomes the caption.
 */
export const inlineSvgFigures: HastPlugin = {
  name: 'inline-svg-figures',
  element: {
    filter: ['p'],
    visit(node, ctx) {
      const elements = node.children.filter((child) => child.type === 'element');
      const img = elements[0];
      if (elements.length !== 1 || !isTag('img')(img)) return;
      if (node.children.some((child) => child.type === 'text' && child.value.trim() !== '')) return;
      const src = String(img.properties?.src ?? '');
      if (!src.startsWith('./') || !src.endsWith('.svg') || !ctx.fileURL) return;
      const svg = readFileSync(new URL(src, ctx.fileURL), 'utf8').replace(/^<\?xml[^>]*>\s*/, '');
      const alt = String(img.properties?.alt ?? '');
      ctx.replaceNode(node, {
        type: 'element',
        tagName: 'figure',
        properties: { className: ['figure'] },
        children: [
          {
            type: 'element',
            tagName: 'div',
            properties: { className: ['figure-scroll'], tabIndex: 0, role: 'region', ariaLabel: '図' },
            children: [{ type: 'raw', value: svg }],
          },
          { type: 'element', tagName: 'figcaption', properties: {}, children: [{ type: 'text', value: alt }] },
        ],
      } as never);
    },
  },
};

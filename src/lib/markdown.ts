import type { satteri } from '@astrojs/markdown-satteri';
import type { transformerNotationDiff } from '@shikijs/transformers';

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
 */
export function transformerCodeFigure(): ShikiTransformer {
  return {
    name: 'code-figure',
    root(root) {
      const { lang, meta } = this.options;
      const title = meta?.__raw?.match(/title="([^"]+)"/)?.[1];
      const labels = [];
      if (title) labels.push(span('title', title));
      if (!unlabeledLangs.has(lang)) labels.push(span('lang', lang));
      const caption = { type: 'element' as const, tagName: 'figcaption', properties: {}, children: labels };
      const pre = root.children.filter((node) => node.type === 'element');
      return {
        type: 'root',
        children: [
          {
            type: 'element',
            tagName: 'figure',
            properties: { className: ['code'] },
            children: labels.length > 0 ? [caption, ...pre] : pre,
          },
        ],
      };
    },
  };
}

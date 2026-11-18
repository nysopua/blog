import type { transformerNotationDiff } from '@shikijs/transformers';

type ShikiTransformer = ReturnType<typeof transformerNotationDiff>;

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

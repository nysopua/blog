import {
  transformerMetaHighlight,
  transformerNotationDiff,
  transformerNotationHighlight,
} from '@shikijs/transformers';
import { defineConfig } from 'astro/config';
import { transformerCodeFigure } from './src/lib/markdown';
import theme from './src/styles/shiki-theme.json';

export default defineConfig({
  site: 'https://nysopua.dev',
  markdown: {
    shikiConfig: {
      // JSON imports widen "type" to string; shiki wants the literal.
      theme: { ...theme, type: 'dark' },
      transformers: [
        transformerNotationDiff(),
        transformerNotationHighlight(),
        transformerMetaHighlight(),
        transformerCodeFigure(),
      ],
    },
  },
});

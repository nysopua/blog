import { satteri } from '@astrojs/markdown-satteri';
import {
  transformerMetaHighlight,
  transformerNotationDiff,
  transformerNotationHighlight,
} from '@shikijs/transformers';
import { defineConfig } from 'astro/config';
import { inlineSvgFigures, premiseBlocks, scrollableTables, transformerCodeFigure } from './src/lib/markdown';
import theme from './src/styles/shiki-theme.json';

export default defineConfig({
  site: 'https://nysopua.dev',
  // Lighthouse mobile: inlining drops the render-blocking CSS requests and
  // takes the article's simulated LCP from 1.65 s to 1.50 s.
  build: { inlineStylesheets: 'always' },
  markdown: {
    processor: satteri({ hastPlugins: [scrollableTables, premiseBlocks, inlineSvgFigures] }),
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

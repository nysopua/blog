import { describe, it, expect } from 'vitest';
import { blocksToHtml } from '@/lib/adapters/notion/block-converter';
import type { NotionBlocks } from '@/lib/domain/types';
import type { BlockObjectResponse } from '@notionhq/client/build/src/api-endpoints';

type BlockContent = Record<string, unknown>;

const createBlock = (blockType: string, content: BlockContent): NotionBlocks[number] => ({
  id: 'block-1',
  type: blockType,
  content: { type: blockType, ...content } as BlockObjectResponse,
});

describe('blocksToHtml', () => {
  it('converts paragraph to <p>', () => {
    const blocks: NotionBlocks = [
      createBlock('paragraph', {
        paragraph: {
          rich_text: [{ plain_text: 'Hello world', annotations: {}, type: 'text', text: {} }],
        },
      }),
    ];
    expect(blocksToHtml(blocks)).toBe('<p>Hello world</p>');
  });

  it('converts heading_1 to <h1>', () => {
    const blocks: NotionBlocks = [
      createBlock('heading_1', {
        heading_1: {
          rich_text: [{ plain_text: 'Title', annotations: {}, type: 'text', text: {} }],
        },
      }),
    ];
    expect(blocksToHtml(blocks)).toBe('<h1>Title</h1>');
  });

  it('converts heading_2 to <h2>', () => {
    const blocks: NotionBlocks = [
      createBlock('heading_2', {
        heading_2: {
          rich_text: [{ plain_text: 'Subtitle', annotations: {}, type: 'text', text: {} }],
        },
      }),
    ];
    expect(blocksToHtml(blocks)).toBe('<h2>Subtitle</h2>');
  });

  it('converts code block with language', () => {
    const blocks: NotionBlocks = [
      createBlock('code', {
        code: {
          language: 'typescript',
          rich_text: [{ plain_text: 'const x = 1;', annotations: {}, type: 'text', text: {} }],
        },
      }),
    ];
    expect(blocksToHtml(blocks)).toBe('<pre><code class="language-typescript">const x = 1;</code></pre>');
  });

  it('converts quote to <blockquote>', () => {
    const blocks: NotionBlocks = [
      createBlock('quote', {
        quote: {
          rich_text: [{ plain_text: 'A quote', annotations: {}, type: 'text', text: {} }],
        },
      }),
    ];
    expect(blocksToHtml(blocks)).toBe('<blockquote>A quote</blockquote>');
  });

  it('converts divider to <hr>', () => {
    const blocks: NotionBlocks = [createBlock('divider', {})];
    expect(blocksToHtml(blocks)).toBe('<hr />');
  });

  it('applies bold annotation', () => {
    const blocks: NotionBlocks = [
      createBlock('paragraph', {
        paragraph: {
          rich_text: [{ plain_text: 'bold', annotations: { bold: true }, type: 'text', text: {} }],
        },
      }),
    ];
    expect(blocksToHtml(blocks)).toBe('<p><strong>bold</strong></p>');
  });

  it('applies italic annotation', () => {
    const blocks: NotionBlocks = [
      createBlock('paragraph', {
        paragraph: {
          rich_text: [{ plain_text: 'italic', annotations: { italic: true }, type: 'text', text: {} }],
        },
      }),
    ];
    expect(blocksToHtml(blocks)).toBe('<p><em>italic</em></p>');
  });

  it('applies code annotation', () => {
    const blocks: NotionBlocks = [
      createBlock('paragraph', {
        paragraph: {
          rich_text: [{ plain_text: 'code', annotations: { code: true }, type: 'text', text: {} }],
        },
      }),
    ];
    expect(blocksToHtml(blocks)).toBe('<p><code>code</code></p>');
  });

  it('escapes HTML in text', () => {
    const blocks: NotionBlocks = [
      createBlock('paragraph', {
        paragraph: {
          rich_text: [{ plain_text: '<script>alert(1)</script>', annotations: {}, type: 'text', text: {} }],
        },
      }),
    ];
    expect(blocksToHtml(blocks)).toBe('<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>');
  });

  it('renders links', () => {
    const blocks: NotionBlocks = [
      createBlock('paragraph', {
        paragraph: {
          rich_text: [{
            plain_text: 'click here',
            annotations: {},
            type: 'text',
            text: { link: { url: 'https://example.com' } },
          }],
        },
      }),
    ];
    expect(blocksToHtml(blocks)).toBe('<p><a href="https://example.com">click here</a></p>');
  });
});

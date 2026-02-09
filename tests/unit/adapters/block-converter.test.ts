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
  it('converts paragraph to <p>', async () => {
    const blocks: NotionBlocks = [
      createBlock('paragraph', {
        paragraph: {
          rich_text: [{ plain_text: 'Hello world', annotations: {}, type: 'text', text: {} }],
        },
      }),
    ];
    expect(await blocksToHtml(blocks)).toBe('<p>Hello world</p>');
  });

  it('converts heading_1 to <h1>', async () => {
    const blocks: NotionBlocks = [
      createBlock('heading_1', {
        heading_1: {
          rich_text: [{ plain_text: 'Title', annotations: {}, type: 'text', text: {} }],
        },
      }),
    ];
    expect(await blocksToHtml(blocks)).toBe('<h1>Title</h1>');
  });

  it('converts heading_2 to <h2>', async () => {
    const blocks: NotionBlocks = [
      createBlock('heading_2', {
        heading_2: {
          rich_text: [{ plain_text: 'Subtitle', annotations: {}, type: 'text', text: {} }],
        },
      }),
    ];
    expect(await blocksToHtml(blocks)).toBe('<h2>Subtitle</h2>');
  });

  it('converts code block with syntax highlighting', async () => {
    const blocks: NotionBlocks = [
      createBlock('code', {
        code: {
          language: 'typescript',
          rich_text: [{ plain_text: 'const x = 1;', annotations: {}, type: 'text', text: {} }],
        },
      }),
    ];
    const result = await blocksToHtml(blocks);
    // Shiki wraps code in <pre> with class and style attributes
    expect(result).toContain('<pre');
    expect(result).toContain('const');
    expect(result).toContain('</pre>');
  });

  it('converts quote to <blockquote>', async () => {
    const blocks: NotionBlocks = [
      createBlock('quote', {
        quote: {
          rich_text: [{ plain_text: 'A quote', annotations: {}, type: 'text', text: {} }],
        },
      }),
    ];
    expect(await blocksToHtml(blocks)).toBe('<blockquote>A quote</blockquote>');
  });

  it('converts divider to <hr>', async () => {
    const blocks: NotionBlocks = [createBlock('divider', {})];
    expect(await blocksToHtml(blocks)).toBe('<hr />');
  });

  it('applies bold annotation', async () => {
    const blocks: NotionBlocks = [
      createBlock('paragraph', {
        paragraph: {
          rich_text: [{ plain_text: 'bold', annotations: { bold: true }, type: 'text', text: {} }],
        },
      }),
    ];
    expect(await blocksToHtml(blocks)).toBe('<p><strong>bold</strong></p>');
  });

  it('applies italic annotation', async () => {
    const blocks: NotionBlocks = [
      createBlock('paragraph', {
        paragraph: {
          rich_text: [{ plain_text: 'italic', annotations: { italic: true }, type: 'text', text: {} }],
        },
      }),
    ];
    expect(await blocksToHtml(blocks)).toBe('<p><em>italic</em></p>');
  });

  it('applies code annotation', async () => {
    const blocks: NotionBlocks = [
      createBlock('paragraph', {
        paragraph: {
          rich_text: [{ plain_text: 'code', annotations: { code: true }, type: 'text', text: {} }],
        },
      }),
    ];
    expect(await blocksToHtml(blocks)).toBe('<p><code>code</code></p>');
  });

  it('escapes HTML in text', async () => {
    const blocks: NotionBlocks = [
      createBlock('paragraph', {
        paragraph: {
          rich_text: [{ plain_text: '<script>alert(1)</script>', annotations: {}, type: 'text', text: {} }],
        },
      }),
    ];
    expect(await blocksToHtml(blocks)).toBe('<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>');
  });

  it('renders links', async () => {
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
    expect(await blocksToHtml(blocks)).toBe('<p><a href="https://example.com">click here</a></p>');
  });
});

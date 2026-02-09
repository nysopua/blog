import * as v from 'valibot';
import { createHighlighter, type Highlighter } from 'shiki';
import type { NotionBlock, NotionBlocks } from '../../domain/types';

// Singleton highlighter instance
let highlighter: Highlighter | null = null;

const getHighlighter = async (): Promise<Highlighter> => {
  if (!highlighter) {
    highlighter = await createHighlighter({
      themes: ['github-dark'],
      langs: [
        'typescript',
        'javascript',
        'tsx',
        'jsx',
        'json',
      ],
    });
  }
  return highlighter;
};

const RichTextItemSchema = v.object({
  plain_text: v.string(),
  annotations: v.object({
    bold: v.optional(v.boolean()),
    italic: v.optional(v.boolean()),
    strikethrough: v.optional(v.boolean()),
    underline: v.optional(v.boolean()),
    code: v.optional(v.boolean()),
  }),
  type: v.string(),
  text: v.optional(v.object({
    link: v.optional(v.nullable(v.object({
      url: v.string(),
    }))),
  })),
});

const RichTextSchema = v.array(RichTextItemSchema);

const ParagraphSchema = v.object({
  type: v.literal('paragraph'),
  paragraph: v.object({ rich_text: RichTextSchema }),
});

const Heading1Schema = v.object({
  type: v.literal('heading_1'),
  heading_1: v.object({ rich_text: RichTextSchema }),
});

const Heading2Schema = v.object({
  type: v.literal('heading_2'),
  heading_2: v.object({ rich_text: RichTextSchema }),
});

const Heading3Schema = v.object({
  type: v.literal('heading_3'),
  heading_3: v.object({ rich_text: RichTextSchema }),
});

const BulletedListItemSchema = v.object({
  type: v.literal('bulleted_list_item'),
  bulleted_list_item: v.object({ rich_text: RichTextSchema }),
});

const NumberedListItemSchema = v.object({
  type: v.literal('numbered_list_item'),
  numbered_list_item: v.object({ rich_text: RichTextSchema }),
});

const QuoteSchema = v.object({
  type: v.literal('quote'),
  quote: v.object({ rich_text: RichTextSchema }),
});

const CodeSchema = v.object({
  type: v.literal('code'),
  code: v.object({
    language: v.optional(v.string()),
    rich_text: RichTextSchema,
  }),
});

const DividerSchema = v.object({
  type: v.literal('divider'),
});

const ImageSchema = v.object({
  type: v.literal('image'),
  image: v.union([
    v.object({
      type: v.literal('external'),
      external: v.object({ url: v.string() }),
      caption: v.optional(RichTextSchema),
    }),
    v.object({
      type: v.literal('file'),
      file: v.object({ url: v.string() }),
      caption: v.optional(RichTextSchema),
    }),
  ]),
});

const CalloutSchema = v.object({
  type: v.literal('callout'),
  callout: v.object({
    rich_text: RichTextSchema,
    icon: v.optional(v.nullable(v.union([
      v.object({ type: v.literal('emoji'), emoji: v.string() }),
      v.object({ type: v.literal('external'), external: v.object({ url: v.string() }) }),
      v.object({ type: v.literal('file'), file: v.object({ url: v.string() }) }),
    ]))),
  }),
});

const ToggleSchema = v.object({
  type: v.literal('toggle'),
  toggle: v.object({ rich_text: RichTextSchema }),
});

type RichTextItem = v.InferOutput<typeof RichTextItemSchema>;

const escapeHtml = (text: string): string =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const renderRichText = (richText: RichTextItem[]): string =>
  richText
    .map((item) => {
      let text = escapeHtml(item.plain_text);
      const annotations = item.annotations;

      if (annotations.bold) text = `<strong>${text}</strong>`;
      if (annotations.italic) text = `<em>${text}</em>`;
      if (annotations.strikethrough) text = `<del>${text}</del>`;
      if (annotations.underline) text = `<u>${text}</u>`;
      if (annotations.code) text = `<code>${text}</code>`;

      if (item.type === 'text' && item.text?.link) {
        text = `<a href="${escapeHtml(item.text.link.url)}">${text}</a>`;
      }

      return text;
    })
    .join('');

const getBlockContent = (block: unknown): string => {
  if (v.is(ParagraphSchema, block)) {
    const pText = renderRichText(block.paragraph.rich_text);
    return pText ? `<p>${pText}</p>` : '';
  }

  if (v.is(Heading1Schema, block)) {
    return `<h1>${renderRichText(block.heading_1.rich_text)}</h1>`;
  }

  if (v.is(Heading2Schema, block)) {
    return `<h2>${renderRichText(block.heading_2.rich_text)}</h2>`;
  }

  if (v.is(Heading3Schema, block)) {
    return `<h3>${renderRichText(block.heading_3.rich_text)}</h3>`;
  }

  if (v.is(BulletedListItemSchema, block)) {
    return `<li>${renderRichText(block.bulleted_list_item.rich_text)}</li>`;
  }

  if (v.is(NumberedListItemSchema, block)) {
    return `<li>${renderRichText(block.numbered_list_item.rich_text)}</li>`;
  }

  if (v.is(QuoteSchema, block)) {
    return `<blockquote>${renderRichText(block.quote.rich_text)}</blockquote>`;
  }

  if (v.is(CodeSchema, block)) {
    // Code blocks handled separately in async function
    return `__CODE_BLOCK__${JSON.stringify({
      lang: block.code.language ?? 'text',
      code: block.code.rich_text.map((t) => t.plain_text).join(''),
    })}__END_CODE_BLOCK__`;
  }

  if (v.is(DividerSchema, block)) {
    return '<hr />';
  }

  if (v.is(ImageSchema, block)) {
    const imageUrl = block.image.type === 'external'
      ? block.image.external.url
      : block.image.file.url;
    const caption = block.image.caption?.length
      ? renderRichText(block.image.caption)
      : '';
    return caption
      ? `<figure><img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(caption)}" /><figcaption>${caption}</figcaption></figure>`
      : `<img src="${escapeHtml(imageUrl)}" alt="" />`;
  }

  if (v.is(CalloutSchema, block)) {
    const icon = block.callout.icon?.type === 'emoji' ? block.callout.icon.emoji : '';
    return `<aside class="callout">${icon ? `<span class="callout-icon">${icon}</span>` : ''}${renderRichText(block.callout.rich_text)}</aside>`;
  }

  if (v.is(ToggleSchema, block)) {
    return `<details><summary>${renderRichText(block.toggle.rich_text)}</summary></details>`;
  }

  return '';
};

const wrapListItems = (html: string): string =>
  html
    .replace(/(<li>.*?<\/li>\n?)+/g, (match) => `<ul>${match}</ul>`)
    .replace(/<\/ul>\n?<ul>/g, '');

// Map Notion language names to shiki language IDs
const normalizeLanguage = (lang: string): string => {
  const langMap: Record<string, string> = {
    'plain text': 'text',
    'typescript': 'typescript',
    'javascript': 'javascript',
    'tsx': 'tsx',
    'jsx': 'jsx',
    'json': 'json',
    'html': 'html',
    'css': 'css',
    'bash': 'bash',
    'shell': 'shell',
    'sh': 'bash',
    'zsh': 'bash',
    'markdown': 'markdown',
    'md': 'markdown',
    'yaml': 'yaml',
    'yml': 'yaml',
    'python': 'python',
    'py': 'python',
    'rust': 'rust',
    'rs': 'rust',
    'go': 'go',
    'golang': 'go',
    'sql': 'sql',
  };
  return langMap[lang.toLowerCase()] ?? 'text';
};

const processCodeBlocks = async (html: string): Promise<string> => {
  const codeBlockRegex = /__CODE_BLOCK__(.*?)__END_CODE_BLOCK__/g;
  const matches = [...html.matchAll(codeBlockRegex)];

  if (matches.length === 0) return html;

  const hl = await getHighlighter();
  let result = html;

  for (const match of matches) {
    const { lang, code } = JSON.parse(match[1]) as { lang: string; code: string };
    const normalizedLang = normalizeLanguage(lang);

    // Check if language is loaded, fallback to text if not
    const loadedLangs = hl.getLoadedLanguages();
    const langToUse = loadedLangs.includes(normalizedLang) ? normalizedLang : 'text';

    const highlighted = hl.codeToHtml(code, {
      lang: langToUse,
      theme: 'github-dark',
    });

    result = result.replace(match[0], highlighted);
  }

  return result;
};

export const blocksToHtml = async (blocks: NotionBlocks): Promise<string> => {
  const html = blocks
    .map((block) => getBlockContent(block.content))
    .filter(Boolean)
    .join('\n');

  const withCodeHighlighting = await processCodeBlocks(html);
  return wrapListItems(withCodeHighlighting);
};

export const convertNotionBlock = (block: NotionBlock): string =>
  getBlockContent(block.content);

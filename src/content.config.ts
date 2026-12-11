import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineCollection } from 'astro:content';
import { glob, type Loader } from 'astro/loaders';
import { z } from 'astro/zod';

const notesDir = process.env.NOTES_DIR ?? '../notes';
if (!existsSync(notesDir)) throw new Error(`Notes directory not found: ${notesDir} (set NOTES_DIR)`);

// The rendered HTML inlines each `![](./figures/*.svg)`, but the content cache
// keys an entry on its Markdown alone. Folding the SVGs into the digest makes a
// regenerated figure re-render the note.
const figureRef = /\]\((\.\/figures\/[^)\s]+\.svg)\)/g;
function withFigures(loader: Loader): Loader {
  return {
    ...loader,
    load: (context) =>
      loader.load({
        ...context,
        generateDigest: (data) =>
          context.generateDigest(
            typeof data === 'string'
              ? data + [...data.matchAll(figureRef)].map(([, src]) => readFileSync(join(notesDir, src), 'utf8')).join('')
              : data,
          ),
      }),
  };
}

const notes = defineCollection({
  loader: withFigures(
    glob({
      pattern: '*.md',
      base: notesDir,
      generateId: ({ entry }) => entry.replace(/\.md$/, ''),
    }),
  ),
  schema: z
    .strictObject({
      title: z.string().min(1),
      date: z.date(),
      updated: z.date().optional(),
      tags: z.array(z.string().min(1)),
      publish: z.boolean(),
    })
    .refine((data) => !data.updated || data.updated > data.date, {
      message: 'updated must be later than date',
      path: ['updated'],
    }),
});

export const collections = { notes };

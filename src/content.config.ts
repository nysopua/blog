import { existsSync } from 'node:fs';
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const notesDir = process.env.NOTES_DIR ?? '../notes';
if (!existsSync(notesDir)) throw new Error(`Notes directory not found: ${notesDir} (set NOTES_DIR)`);

const notes = defineCollection({
  loader: glob({
    pattern: '*.md',
    base: notesDir,
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: z.strictObject({
    title: z.string().min(1),
    date: z.date(),
    tags: z.array(z.string().min(1)),
    publish: z.boolean(),
  }),
});

export const collections = { notes };

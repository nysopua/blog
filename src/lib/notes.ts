import { getCollection, type CollectionEntry } from 'astro:content';

export type Note = CollectionEntry<'notes'>;

export async function getPublishedNotes(): Promise<Note[]> {
  const notes = await getCollection('notes', (note) => note.data.publish);
  return notes.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

const tokyoDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' });

export const formatDate = (date: Date): string => tokyoDate.format(date);

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

export function summarize(note: Note, max = 120): string {
  const paragraph = note.rendered?.html.match(/<p>([\s\S]*?)<\/p>/)?.[1] ?? '';
  const text = paragraph
    .replace(/<[^>]+>/g, '')
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (ref, name: string) =>
      name.startsWith('#')
        ? String.fromCodePoint(Number(name.replace('#x', '0x').replace('#', '')))
        : (entities[name] ?? ref),
    )
    .replace(/\s+/g, ' ')
    .trim();
  const chars = Array.from(text);
  return chars.length <= max ? text : `${chars.slice(0, max).join('').trimEnd()}…`;
}

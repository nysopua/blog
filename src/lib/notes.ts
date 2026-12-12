import { getCollection, type CollectionEntry } from 'astro:content';

export type Note = CollectionEntry<'notes'>;

// 他人の記事を自分用に訳したノート。publish を true にしても公開しない。
const PRIVATE_TAG = 'translation';

const isPublishable = (note: Note): boolean => note.data.publish && !note.data.tags.includes(PRIVATE_TAG);

// astro dev では非公開ノートも表示する。astro build では import.meta.env.DEV が常に false なので、成果物には公開できるノートしか入らない。
export async function getVisibleNotes(): Promise<Note[]> {
  const notes = await getCollection('notes', (note) => import.meta.env.DEV || isPublishable(note));
  return notes.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

const tokyoDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' });

/**
 * The view transition name that ties a note's title in the list to the title
 * on its page, so the title moves between them (see global.css).
 */
export const titleTransitionName = (note: Note): string => `post-${note.id.replace(/[^a-z0-9-]/gi, '-')}`;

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

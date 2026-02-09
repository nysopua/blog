import type {
  PageObjectResponse,
  BlockObjectResponse,
  PartialPageObjectResponse,
  PartialBlockObjectResponse,
} from '@notionhq/client/build/src/api-endpoints';

export type NotionPage = PageObjectResponse;
export type NotionBlockResponse = BlockObjectResponse;

export const isFullPage = (
  page: PageObjectResponse | PartialPageObjectResponse | { object: string }
): page is NotionPage =>
  'object' in page && page.object === 'page' && 'properties' in page;

export const isFullBlock = (
  block: BlockObjectResponse | PartialBlockObjectResponse
): block is NotionBlockResponse =>
  'type' in block && block.type !== undefined;

type TitleProperty = { type: 'title'; title: Array<{ plain_text: string }> };
type RichTextProperty = { type: 'rich_text'; rich_text: Array<{ plain_text: string }> };
type SelectProperty = { type: 'select'; select: { name: string } | null };
type DateProperty = { type: 'date'; date: { start: string } | null };
type MultiSelectProperty = { type: 'multi_select'; multi_select: Array<{ id: string; name: string; color: string }> };

type PropertyValue =
  | TitleProperty
  | RichTextProperty
  | SelectProperty
  | DateProperty
  | MultiSelectProperty
  | { type: string };

const getProperty = (
  properties: NotionPage['properties'],
  name: string
): PropertyValue | undefined => {
  const prop = properties[name];
  if (!prop || typeof prop !== 'object' || !('type' in prop)) {
    return undefined;
  }
  return prop as PropertyValue;
};

const isTitle = (p: PropertyValue): p is TitleProperty => p.type === 'title';
const isRichText = (p: PropertyValue): p is RichTextProperty => p.type === 'rich_text';
const isSelect = (p: PropertyValue): p is SelectProperty => p.type === 'select';
const isDate = (p: PropertyValue): p is DateProperty => p.type === 'date';
const isMultiSelect = (p: PropertyValue): p is MultiSelectProperty => p.type === 'multi_select';

export const getTitleText = (page: NotionPage, name: string): string => {
  const prop = getProperty(page.properties, name);
  if (!prop || !isTitle(prop)) return '';
  return prop.title[0]?.plain_text ?? '';
};

export const getRichText = (page: NotionPage, name: string): string => {
  const prop = getProperty(page.properties, name);
  if (!prop || !isRichText(prop)) return '';
  return prop.rich_text[0]?.plain_text ?? '';
};

export const getSelect = (page: NotionPage, name: string): string | null => {
  const prop = getProperty(page.properties, name);
  if (!prop || !isSelect(prop)) return null;
  return prop.select?.name ?? null;
};

export const getDate = (page: NotionPage, name: string): string | null => {
  const prop = getProperty(page.properties, name);
  if (!prop || !isDate(prop)) return null;
  return prop.date?.start ?? null;
};

export const getMultiSelect = (
  page: NotionPage,
  name: string
): Array<{ id: string; name: string; color: string }> => {
  const prop = getProperty(page.properties, name);
  if (!prop || !isMultiSelect(prop)) return [];
  return prop.multi_select;
};

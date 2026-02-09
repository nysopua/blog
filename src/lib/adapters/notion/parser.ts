import type { NotionPage, NotionBlockResponse } from './types';
import { getTitleText, getRichText, getSelect, getDate, getMultiSelect } from './types';
import type { NotionBlock, NotionBlocks, Tag, TagId } from '../../domain/types';
import type { NonEmptyString } from '../../shared/branded';

export const extractTitle = (page: NotionPage): string =>
  getTitleText(page, 'Title') || getTitleText(page, '名前');

export const extractSlug = (page: NotionPage): string =>
  getRichText(page, 'Slug');

export const extractStatus = (page: NotionPage): string =>
  getSelect(page, 'Status') ?? 'Draft';

export const extractPublishedAt = (page: NotionPage): Date | null => {
  const dateStr = getDate(page, 'PublishedAt');
  return dateStr ? new Date(dateStr) : null;
};

export const extractExcerpt = (page: NotionPage): string =>
  getRichText(page, 'Excerpt');

export const extractTags = (page: NotionPage): Tag[] => {
  const tags = getMultiSelect(page, 'Tags');
  return tags.map((tag) => ({
    id: tag.id as TagId,
    name: tag.name as NonEmptyString,
    color: tag.color,
  }));
};

export const extractCreatedAt = (page: NotionPage): Date => {
  return new Date(page.created_time);
};

export const convertBlock = (block: NotionBlockResponse): NotionBlock => ({
  id: block.id,
  type: block.type,
  content: block,
});

export const convertBlocks = (blocks: NotionBlockResponse[]): NotionBlocks =>
  blocks.map(convertBlock);

import type { Client, QueryDataSourceParameters } from '@notionhq/client';
import type { PostRepository, RepositoryError } from '../../ports/post-repository';
import type { Post, PublishedPost, DraftPost } from '../../domain/post';
import { createDraftPost, createPublishedPost } from '../../domain/post';
import type { Slug } from '../../domain/types';
import { ok, err, type Result } from '../../shared/result';
import type { NotionPage, NotionBlockResponse } from './types';
import { isFullPage, isFullBlock } from './types';
import {
  extractTitle,
  extractSlug,
  extractStatus,
  extractPublishedAt,
  extractExcerpt,
  extractTags,
  extractCreatedAt,
  convertBlocks,
} from './parser';

type NotionRepositoryConfig = {
  client: Client;
  databaseId: string;
};

const fetchBlocks = async (
  client: Client,
  pageId: string
): Promise<NotionBlockResponse[]> => {
  const blocks: NotionBlockResponse[] = [];
  let cursor: string | undefined;

  do {
    const response = await client.blocks.children.list({
      block_id: pageId,
      start_cursor: cursor,
    });
    blocks.push(...response.results.filter(isFullBlock));
    cursor = response.next_cursor ?? undefined;
  } while (cursor);

  return blocks;
};

const pageToPost = async (
  client: Client,
  page: NotionPage
): Promise<Result<Post, RepositoryError>> => {
  const status = extractStatus(page);
  const blocks = await fetchBlocks(client, page.id);
  const content = convertBlocks(blocks);
  const tags = extractTags(page);

  if (status === 'Published') {
    const publishedAt = extractPublishedAt(page);
    if (!publishedAt) {
      return err({ type: 'ParseError', message: 'Published post missing publishedAt' });
    }

    const result = createPublishedPost({
      id: page.id,
      title: extractTitle(page),
      slug: extractSlug(page),
      content,
      tags,
      excerpt: extractExcerpt(page),
      publishedAt,
    });

    if (result._tag === 'Err') {
      return err({ type: 'ParseError', message: `Validation failed: ${result.error.type}` });
    }
    return ok(result.value);
  }

  const result = createDraftPost({
    id: page.id,
    title: extractTitle(page),
    slug: extractSlug(page),
    content,
    tags,
    createdAt: extractCreatedAt(page),
  });

  if (result._tag === 'Err') {
    return err({ type: 'ParseError', message: `Validation failed: ${result.error.type}` });
  }
  return ok(result.value);
};

const withErrorHandling = async <T>(
  fn: () => Promise<T>
): Promise<Result<T, RepositoryError>> => {
  try {
    return ok(await fn());
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('rate_limited')) {
        return err({ type: 'RateLimited', retryAfter: 60 });
      }
      return err({ type: 'NetworkError', message: error.message });
    }
    return err({ type: 'NetworkError', message: 'Unknown error' });
  }
};

export const createNotionPostRepository = (
  config: NotionRepositoryConfig
): PostRepository => {
  const { client, databaseId } = config;

  // Cache for data_source_id (v5 API requires data_source_id instead of database_id)
  let cachedDataSourceId: string | null = null;

  const getDataSourceId = async (): Promise<string> => {
    if (cachedDataSourceId) return cachedDataSourceId;

    const database = await client.databases.retrieve({ database_id: databaseId });
    // In v5 API, database response includes data_sources array
    const dataSources = (database as { data_sources?: Array<{ id: string }> }).data_sources;
    if (!dataSources || dataSources.length === 0) {
      // Fallback: use database_id as data_source_id for single-source databases
      cachedDataSourceId = databaseId;
    } else {
      cachedDataSourceId = dataSources[0].id;
    }
    return cachedDataSourceId;
  };

  const queryDatabase = async (filter?: QueryDataSourceParameters['filter']) => {
    const dataSourceId = await getDataSourceId();
    const response = await client.dataSources.query({
      data_source_id: dataSourceId,
      filter,
      sorts: [{ property: 'PublishedAt', direction: 'descending' }],
    });
    return response.results.filter(isFullPage);
  };

  return {
    findBySlug: async (slug: Slug) => {
      const result = await withErrorHandling(async () => {
        const pages = await queryDatabase({
          property: 'Slug',
          rich_text: { equals: slug },
        });
        return pages[0] ?? null;
      });

      if (result._tag === 'Err') return result;
      if (!result.value) return ok(null);

      return pageToPost(client, result.value);
    },

    findAllPublished: async () => {
      const result = await withErrorHandling(async () => {
        return queryDatabase({
          property: 'Status',
          select: { equals: 'Published' },
        });
      });

      if (result._tag === 'Err') return result;

      const posts: PublishedPost[] = [];
      for (const page of result.value) {
        const postResult = await pageToPost(client, page);
        if (postResult._tag === 'Ok' && postResult.value._tag === 'Published') {
          posts.push(postResult.value);
        }
      }
      return ok(posts);
    },

    findAllDrafts: async () => {
      const result = await withErrorHandling(async () => {
        return queryDatabase({
          property: 'Status',
          select: { equals: 'Draft' },
        });
      });

      if (result._tag === 'Err') return result;

      const posts: DraftPost[] = [];
      for (const page of result.value) {
        const postResult = await pageToPost(client, page);
        if (postResult._tag === 'Ok' && postResult.value._tag === 'Draft') {
          posts.push(postResult.value);
        }
      }
      return ok(posts);
    },

    findById: async (id: string) => {
      const result = await withErrorHandling(() =>
        client.pages.retrieve({ page_id: id })
      );

      if (result._tag === 'Err') return result;
      if (!isFullPage(result.value)) {
        return err({ type: 'ParseError', message: 'Received partial page response' });
      }
      return pageToPost(client, result.value);
    },
  };
};

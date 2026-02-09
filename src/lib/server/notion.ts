import type { RequestEventBase } from '@builder.io/qwik-city';
import { createNotionClient, createNotionPostRepository } from '../adapters/notion';
import type { PostRepository } from '../ports/post-repository';

type Env = {
  NOTION_TOKEN: string;
  NOTION_DATABASE_ID: string;
};

const getEnv = (event: RequestEventBase): Env => {
  // Cloudflare Pages environment
  const platform = event.platform as { env?: Env } | undefined;
  if (platform?.env?.NOTION_TOKEN && platform?.env?.NOTION_DATABASE_ID) {
    return platform.env;
  }

  // Try using event.env.get() for Qwik City env getter
  const token = event.env.get('NOTION_TOKEN');
  const databaseId = event.env.get('NOTION_DATABASE_ID');

  if (token && databaseId) {
    return { NOTION_TOKEN: token, NOTION_DATABASE_ID: databaseId };
  }

  // Fallback to process.env for local dev
  const processToken = process.env['NOTION_TOKEN'];
  const processDbId = process.env['NOTION_DATABASE_ID'];

  if (!processToken || !processDbId) {
    throw new Error('Missing NOTION_TOKEN or NOTION_DATABASE_ID environment variables');
  }

  return { NOTION_TOKEN: processToken, NOTION_DATABASE_ID: processDbId };
};

export const getPostRepository = (event: RequestEventBase): PostRepository => {
  const env = getEnv(event);
  const client = createNotionClient(env.NOTION_TOKEN);
  return createNotionPostRepository({
    client,
    databaseId: env.NOTION_DATABASE_ID,
  });
};

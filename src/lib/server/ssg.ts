/**
 * SSG utilities for static site generation
 * These functions run at build time without RequestEvent
 */
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { createNotionClient, createNotionPostRepository } from '../adapters/notion';

type Env = {
  NOTION_TOKEN: string;
  NOTION_DATABASE_ID: string;
};

const loadEnvFile = (): Record<string, string> => {
  // Try multiple paths to find .env
  const possiblePaths = [
    resolve(process.cwd(), '.env'),
    resolve(process.cwd(), '..', '.env'),
    resolve(process.cwd(), '..', '..', '.env'),
  ];

  for (const envPath of possiblePaths) {
    if (existsSync(envPath)) {
      const content = readFileSync(envPath, 'utf-8');
      const env: Record<string, string> = {};
      for (const line of content.split('\n')) {
        const [key, ...values] = line.split('=');
        if (key && values.length > 0) {
          env[key.trim()] = values.join('=').trim();
        }
      }
      return env;
    }
  }

  return {};
};

const getEnvFromProcess = (): Env | null => {
  // Try process.env first
  let token = process.env['NOTION_TOKEN'];
  let databaseId = process.env['NOTION_DATABASE_ID'];

  // Fallback to loading .env file manually
  if (!token || !databaseId) {
    const envFile = loadEnvFile();
    token = token || envFile['NOTION_TOKEN'];
    databaseId = databaseId || envFile['NOTION_DATABASE_ID'];
  }

  if (!token || !databaseId) {
    console.warn('SSG: Missing NOTION_TOKEN or NOTION_DATABASE_ID, skipping static generation');
    return null;
  }

  return { NOTION_TOKEN: token, NOTION_DATABASE_ID: databaseId };
};

/**
 * Fetch all published post slugs for static path generation
 */
export const getPublishedSlugs = async (): Promise<string[]> => {
  const env = getEnvFromProcess();

  if (!env) {
    return [];
  }

  const client = createNotionClient(env.NOTION_TOKEN);
  const repository = createNotionPostRepository({
    client,
    databaseId: env.NOTION_DATABASE_ID,
  });

  const result = await repository.findAllPublished();

  if (result._tag === 'Err') {
    console.error('SSG: Failed to fetch posts:', result.error);
    return [];
  }

  console.log(`SSG: Found ${result.value.length} published posts`);
  return result.value.map((post) => post.slug);
};

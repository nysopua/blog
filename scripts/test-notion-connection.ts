/**
 * Notion Connection Test Script
 *
 * Usage: npx tsx scripts/test-notion-connection.ts
 *
 * Requires .dev.vars with:
 *   NOTION_TOKEN=secret_xxxxx
 *   NOTION_DATABASE_ID=xxxxx
 */

import { Client } from '@notionhq/client';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const loadEnv = (): { token: string; databaseId: string } => {
  const envPath = resolve(process.cwd(), '.dev.vars');
  const content = readFileSync(envPath, 'utf-8');
  const vars: Record<string, string> = {};

  for (const line of content.split('\n')) {
    const match = line.trim().match(/^(\w+)=(.+)$/);
    if (match) {
      vars[match[1]] = match[2].trim();
    }
  }

  const token = vars['NOTION_TOKEN'];
  const databaseId = vars['NOTION_DATABASE_ID'];

  if (!token) {
    throw new Error('NOTION_TOKEN not found in .dev.vars');
  }
  if (!databaseId) {
    throw new Error('NOTION_DATABASE_ID not found in .dev.vars');
  }

  return { token, databaseId };
};

const main = async () => {
  console.log('='.repeat(50));
  console.log('Notion Connection Test');
  console.log('='.repeat(50));
  console.log();

  // Load environment
  console.log('[1/4] Loading environment variables...');
  const { token, databaseId } = loadEnv();
  console.log(`  Token: ${token.slice(0, 10)}...${token.slice(-4)}`);
  console.log(`  Database ID: ${databaseId}`);
  console.log('  OK');
  console.log();

  // Initialize client
  console.log('[2/4] Initializing Notion client...');
  const client = new Client({ auth: token });
  console.log('  OK');
  console.log();

  // Test database access
  console.log('[3/4] Testing database access...');
  try {
    const database = await client.databases.retrieve({
      database_id: databaseId,
    });

    if ('title' in database && Array.isArray(database.title)) {
      const title = database.title.map((t: { plain_text?: string }) => t.plain_text || '').join('');
      console.log(`  Database title: "${title}"`);
    }

    if ('properties' in database) {
      console.log('  Properties:');
      for (const [name, prop] of Object.entries(database.properties)) {
        const propType = (prop as { type?: string }).type || 'unknown';
        console.log(`    - ${name}: ${propType}`);
      }
    }
    console.log('  OK');
    console.log();
  } catch (error) {
    console.error('  FAILED');
    console.error(`  Error: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }

  // Query posts using databases.query
  console.log('[4/4] Querying posts...');
  try {
    const response = await client.databases.query({
      database_id: databaseId,
      page_size: 5,
    });

    console.log(`  Found ${response.results.length} posts`);

    for (const page of response.results) {
      if ('properties' in page) {
        const props = page.properties as Record<string, { title?: Array<{ plain_text: string }>; rich_text?: Array<{ plain_text: string }>; select?: { name: string } }>;
        const title = props['Title']?.title?.[0]?.plain_text || '(no title)';
        const slug = props['Slug']?.rich_text?.[0]?.plain_text || '(no slug)';
        const status = props['Status']?.select?.name || '(no status)';
        console.log(`    - "${title}" [${status}] /${slug}`);
      }
    }
    console.log('  OK');
    console.log();
  } catch (error) {
    console.error('  FAILED');
    console.error(`  Error: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }

  console.log('='.repeat(50));
  console.log('All tests passed! Notion connection is working.');
  console.log('='.repeat(50));
};

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

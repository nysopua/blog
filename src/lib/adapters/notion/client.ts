import { Client } from '@notionhq/client';

export const createNotionClient = (apiKey: string): Client => {
  return new Client({ auth: apiKey });
};

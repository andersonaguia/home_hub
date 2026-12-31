import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Client } from '@libsql/client';
import { migrate } from 'drizzle-orm/libsql/migrator';
import {
  createDatabase,
  createLibsqlClient,
  type Database,
} from '../infrastructure/database/database.js';

export interface TestDatabase {
  readonly url: string;
  readonly client: Client;
  readonly db: Database;
  destroy(): void;
}

const migrationsFolder = join(import.meta.dirname, '..', '..', '..', 'drizzle');

export async function createTestDatabase(): Promise<TestDatabase> {
  const dir = mkdtempSync(join(tmpdir(), 'home-hub-test-'));
  const url = `file:${join(dir, 'test.db')}`;
  const client = createLibsqlClient({ url, authToken: undefined });
  const db = createDatabase(client);
  await migrate(db, { migrationsFolder });

  return {
    url,
    client,
    db,
    destroy() {
      client.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

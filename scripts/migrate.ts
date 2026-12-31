/**
 * Aplica as migrations pendentes no banco configurado em TURSO_DATABASE_URL.
 * Uso: npm run db:migrate
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { migrate } from 'drizzle-orm/libsql/migrator';
import {
  InvalidConfigError,
  parseEnv,
} from '../src/shared/infrastructure/config/env.schema.js';
import {
  createDatabase,
  createLibsqlClient,
} from '../src/shared/infrastructure/database/database.js';

const migrationsFolder = join(import.meta.dirname, '..', 'drizzle');

async function main(): Promise<void> {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const config = parseEnv(process.env);

  if (!existsSync(join(migrationsFolder, 'meta', '_journal.json'))) {
    console.log('Nenhuma migration gerada ainda. Nada a aplicar.');
    return;
  }

  const client = createLibsqlClient(config.database);
  try {
    await migrate(createDatabase(client), { migrationsFolder });
    console.log('Migrations aplicadas.');
  } finally {
    client.close();
  }
}

try {
  await main();
} catch (error) {
  if (error instanceof InvalidConfigError) {
    console.error(error.message);
    process.exit(1);
  }
  throw error;
}

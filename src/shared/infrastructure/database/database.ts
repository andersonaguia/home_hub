import { createClient, type Client } from '@libsql/client';
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql';
import type { AppConfig } from '../config/env.schema.js';

export type Database = LibSQLDatabase;

export const LIBSQL_CLIENT = Symbol('LibsqlClient');
export const DATABASE = Symbol('Database');

export function createLibsqlClient(config: AppConfig['database']): Client {
  return createClient({ url: config.url, authToken: config.authToken });
}

export function createDatabase(client: Client): Database {
  return drizzle(client);
}

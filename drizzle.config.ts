import { existsSync } from 'node:fs';
import { defineConfig } from 'drizzle-kit';

if (existsSync('.env')) process.loadEnvFile('.env');

// Cada contexto declara suas tabelas em infrastructure/**/<nome>.schema.ts.
export default defineConfig({
  dialect: 'turso',
  schema: './src/**/infrastructure/**/*.schema.ts',
  out: './drizzle',
  dbCredentials: {
    url: process.env.TURSO_DATABASE_URL ?? '',
    authToken: process.env.TURSO_AUTH_TOKEN,
  },
});

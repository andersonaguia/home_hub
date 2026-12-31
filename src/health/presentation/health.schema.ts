import { z } from 'zod';

const probeStatus = z.enum(['up', 'down']);

export const healthResponseSchema = z.object({
  status: z
    .enum(['ok', 'unavailable'])
    .describe('`ok` quando todas as dependências respondem'),
  // `z.iso.datetime()` publicaria uma expressão regular enorme na documentação.
  checkedAt: z
    .string()
    .describe('Momento da verificação (UTC, ISO 8601)')
    .meta({ format: 'date-time', example: '2026-12-31T15:00:00.000Z' }),
  checks: z
    .record(z.string(), probeStatus)
    .describe('Estado de cada dependência, pelo nome')
    .meta({ example: { database: 'up' } }),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

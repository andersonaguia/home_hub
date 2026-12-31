import { z } from 'zod';

const emptyToUndefined = (value: unknown): unknown =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    HOST: z.string().min(1).default('0.0.0.0'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    TURSO_DATABASE_URL: z
      .string({ error: 'obrigatória' })
      .regex(/^(libsql|https?|wss?|file):/, {
        error: 'deve começar com libsql://, https://, wss:// ou file:',
      }),
    TURSO_AUTH_TOKEN: z.preprocess(
      emptyToUndefined,
      z.string().min(1).optional(),
    ),
  })
  .superRefine((env, ctx) => {
    const isLocalFile = env.TURSO_DATABASE_URL.startsWith('file:');
    if (!isLocalFile && !env.TURSO_AUTH_TOKEN) {
      ctx.addIssue({
        code: 'custom',
        path: ['TURSO_AUTH_TOKEN'],
        message: 'obrigatória quando o banco é remoto',
      });
    }
  });

export interface AppConfig {
  readonly nodeEnv: 'development' | 'test' | 'production';
  readonly host: string;
  readonly port: number;
  readonly database: {
    readonly url: string;
    readonly authToken: string | undefined;
  };
}

export class InvalidConfigError extends Error {
  constructor(readonly problems: readonly string[]) {
    super(
      `Configuração inválida:\n${problems.map((p) => `  - ${p}`).join('\n')}`,
    );
    this.name = 'InvalidConfigError';
  }
}

/**
 * Valida as variáveis de ambiente e devolve a configuração tipada.
 * A mensagem de erro cita apenas os nomes das variáveis, nunca os valores.
 */
export function parseEnv(env: Record<string, string | undefined>): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    throw new InvalidConfigError(
      parsed.error.issues.map(
        (issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`,
      ),
    );
  }
  const data = parsed.data;
  return {
    nodeEnv: data.NODE_ENV,
    host: data.HOST,
    port: data.PORT,
    database: {
      url: data.TURSO_DATABASE_URL,
      authToken: data.TURSO_AUTH_TOKEN,
    },
  };
}

export const APP_CONFIG = Symbol('AppConfig');

import { z } from 'zod';

const emptyToUndefined = (value: unknown): unknown =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const optionalText = z.preprocess(
  emptyToUndefined,
  z.string().min(1).optional(),
);

const flag = z.preprocess(
  emptyToUndefined,
  z
    .enum(['true', 'false'], { error: 'deve ser true ou false' })
    .default('false')
    .transform((value) => value === 'true'),
);

const databaseShape = {
  TURSO_DATABASE_URL: z
    .string({ error: 'obrigatória' })
    .regex(/^(libsql|https?|wss?|file):/, {
      error: 'deve começar com libsql://, https://, wss:// ou file:',
    }),
  TURSO_AUTH_TOKEN: optionalText,
};

function requireRemoteToken(
  env: { TURSO_DATABASE_URL: string; TURSO_AUTH_TOKEN?: string | undefined },
  ctx: z.RefinementCtx,
): void {
  const isLocalFile = env.TURSO_DATABASE_URL.startsWith('file:');
  if (!isLocalFile && !env.TURSO_AUTH_TOKEN) {
    ctx.addIssue({
      code: 'custom',
      path: ['TURSO_AUTH_TOKEN'],
      message: 'obrigatória quando o banco é remoto',
    });
  }
}

const databaseEnvSchema = z
  .object(databaseShape)
  .superRefine(requireRemoteToken);

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    HOST: z.string().min(1).default('0.0.0.0'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    ...databaseShape,
    ADMIN_TOKEN: z
      .string({ error: 'obrigatória' })
      .min(24, { error: 'deve ter ao menos 24 caracteres' }),
    DISABLE_TELEGRAM: flag,
    TELEGRAM_BOT_TOKEN: optionalText,
  })
  .superRefine((env, ctx) => {
    requireRemoteToken(env, ctx);
    if (!env.DISABLE_TELEGRAM && !env.TELEGRAM_BOT_TOKEN) {
      ctx.addIssue({
        code: 'custom',
        path: ['TELEGRAM_BOT_TOKEN'],
        message: 'obrigatória (ou defina DISABLE_TELEGRAM=true)',
      });
    }
  });

export interface DatabaseConfig {
  readonly url: string;
  readonly authToken: string | undefined;
}

export interface AppConfig {
  readonly nodeEnv: 'development' | 'test' | 'production';
  readonly host: string;
  readonly port: number;
  readonly database: DatabaseConfig;
  readonly adminToken: string;
  readonly telegram: {
    readonly botToken: string | undefined;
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

type Env = Record<string, string | undefined>;

function parseWith<Output>(schema: z.ZodType<Output>, env: Env): Output {
  const parsed = schema.safeParse(env);
  if (parsed.success) return parsed.data;
  throw new InvalidConfigError(
    parsed.error.issues.map(
      (issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`,
    ),
  );
}

export function parseDatabaseEnv(env: Env): DatabaseConfig {
  const data = parseWith(databaseEnvSchema, env);
  return { url: data.TURSO_DATABASE_URL, authToken: data.TURSO_AUTH_TOKEN };
}

export function parseEnv(env: Env): AppConfig {
  const data = parseWith(envSchema, env);
  return {
    nodeEnv: data.NODE_ENV,
    host: data.HOST,
    port: data.PORT,
    database: {
      url: data.TURSO_DATABASE_URL,
      authToken: data.TURSO_AUTH_TOKEN,
    },
    adminToken: data.ADMIN_TOKEN,
    telegram: {
      botToken: data.DISABLE_TELEGRAM ? undefined : data.TELEGRAM_BOT_TOKEN,
    },
  };
}

export const APP_CONFIG = Symbol('AppConfig');

import {
  InvalidConfigError,
  parseDatabaseEnv,
  parseEnv,
} from './env.schema.js';

const base = {
  TURSO_DATABASE_URL: 'libsql://home-hub-dev.turso.io',
  TURSO_AUTH_TOKEN: 'token-de-teste',
  ADMIN_TOKEN: 'admin-token-de-teste-com-24+',
  TELEGRAM_BOT_TOKEN: '123:bot-token',
};

describe('Parse Env', () => {
  it('should be able to apply the default values', () => {
    expect(parseEnv(base)).toEqual({
      nodeEnv: 'development',
      host: '0.0.0.0',
      port: 3000,
      database: { url: base.TURSO_DATABASE_URL, authToken: 'token-de-teste' },
      adminToken: base.ADMIN_TOKEN,
      telegram: { botToken: '123:bot-token' },
    });
  });

  it('should be able to convert the port to a number', () => {
    expect(parseEnv({ ...base, PORT: '8081' }).port).toBe(8081);
  });

  it('should be able to skip the database token for a local file', () => {
    const config = parseEnv({
      ...base,
      TURSO_DATABASE_URL: 'file:./data/dev.db',
      TURSO_AUTH_TOKEN: '',
    });
    expect(config.database.authToken).toBeUndefined();
  });

  it('should not be able to skip the token for a remote database', () => {
    expect(() => parseEnv({ ...base, TURSO_AUTH_TOKEN: undefined })).toThrow(
      /TURSO_AUTH_TOKEN: obrigatória quando o banco é remoto/,
    );
  });

  it('should not be able to start without the database URL', () => {
    expect(() => parseEnv({ ...base, TURSO_DATABASE_URL: undefined })).toThrow(
      /TURSO_DATABASE_URL: obrigatória/,
    );
  });

  it.each(['abc', '0', '70000', '80.5'])(
    'should not be able to accept the port %s',
    (PORT) => {
      expect(() => parseEnv({ ...base, PORT })).toThrow(InvalidConfigError);
    },
  );

  it('should not be able to accept a URL with an unknown scheme', () => {
    expect(() =>
      parseEnv({ ...base, TURSO_DATABASE_URL: 'postgres://x' }),
    ).toThrow(InvalidConfigError);
  });

  it('should not be able to start without the admin token', () => {
    expect(() => parseEnv({ ...base, ADMIN_TOKEN: undefined })).toThrow(
      /ADMIN_TOKEN: obrigatória/,
    );
  });

  it('should not be able to accept a short admin token', () => {
    expect(() => parseEnv({ ...base, ADMIN_TOKEN: 'curto' })).toThrow(
      /ADMIN_TOKEN: deve ter ao menos 24 caracteres/,
    );
  });

  it('should not be able to start without the bot token when Telegram is enabled', () => {
    expect(() => parseEnv({ ...base, TELEGRAM_BOT_TOKEN: '' })).toThrow(
      /TELEGRAM_BOT_TOKEN: obrigatória \(ou defina DISABLE_TELEGRAM=true\)/,
    );
  });

  it('should be able to skip and ignore the bot token when Telegram is disabled', () => {
    expect(
      parseEnv({ ...base, DISABLE_TELEGRAM: 'true' }).telegram.botToken,
    ).toBeUndefined();
    expect(
      parseEnv({
        ...base,
        DISABLE_TELEGRAM: 'true',
        TELEGRAM_BOT_TOKEN: undefined,
      }).telegram.botToken,
    ).toBeUndefined();
  });

  it('should not be able to accept an invalid DISABLE_TELEGRAM', () => {
    expect(() => parseEnv({ ...base, DISABLE_TELEGRAM: 'sim' })).toThrow(
      /DISABLE_TELEGRAM: deve ser true ou false/,
    );
  });

  it('should not be able to expose values in the error message', () => {
    try {
      parseEnv({ ...base, PORT: 'porta-secreta', ADMIN_TOKEN: 'curto-x' });
      expect.unreachable();
    } catch (error) {
      const message = (error as Error).message;
      expect(message).not.toContain('porta-secreta');
      expect(message).not.toContain('curto-x');
      expect(message).not.toContain('token-de-teste');
    }
  });
});

describe('Parse Database Env', () => {
  it('should be able to validate only the database variables', () => {
    expect(
      parseDatabaseEnv({ TURSO_DATABASE_URL: 'file:./data/dev.db' }),
    ).toEqual({ url: 'file:./data/dev.db', authToken: undefined });
  });

  it('should not be able to skip the token for a remote database', () => {
    expect(() =>
      parseDatabaseEnv({ TURSO_DATABASE_URL: base.TURSO_DATABASE_URL }),
    ).toThrow(/TURSO_AUTH_TOKEN/);
  });
});

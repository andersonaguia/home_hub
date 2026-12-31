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

describe('parseEnv', () => {
  it('aplica os valores padrão', () => {
    expect(parseEnv(base)).toEqual({
      nodeEnv: 'development',
      host: '0.0.0.0',
      port: 3000,
      database: { url: base.TURSO_DATABASE_URL, authToken: 'token-de-teste' },
      adminToken: base.ADMIN_TOKEN,
      telegram: { botToken: '123:bot-token' },
    });
  });

  it('converte a porta para número', () => {
    expect(parseEnv({ ...base, PORT: '8081' }).port).toBe(8081);
  });

  it('dispensa o token do banco quando ele é um arquivo local', () => {
    const config = parseEnv({
      ...base,
      TURSO_DATABASE_URL: 'file:./data/dev.db',
      TURSO_AUTH_TOKEN: '',
    });
    expect(config.database.authToken).toBeUndefined();
  });

  it('exige o token quando o banco é remoto', () => {
    expect(() => parseEnv({ ...base, TURSO_AUTH_TOKEN: undefined })).toThrow(
      /TURSO_AUTH_TOKEN: obrigatória quando o banco é remoto/,
    );
  });

  it('exige a URL do banco', () => {
    expect(() => parseEnv({ ...base, TURSO_DATABASE_URL: undefined })).toThrow(
      /TURSO_DATABASE_URL: obrigatória/,
    );
  });

  it.each(['abc', '0', '70000', '80.5'])('rejeita a porta %s', (PORT) => {
    expect(() => parseEnv({ ...base, PORT })).toThrow(InvalidConfigError);
  });

  it('rejeita URL com esquema desconhecido', () => {
    expect(() =>
      parseEnv({ ...base, TURSO_DATABASE_URL: 'postgres://x' }),
    ).toThrow(InvalidConfigError);
  });

  it('exige o token de administração', () => {
    expect(() => parseEnv({ ...base, ADMIN_TOKEN: undefined })).toThrow(
      /ADMIN_TOKEN: obrigatória/,
    );
  });

  it('rejeita token de administração curto', () => {
    expect(() => parseEnv({ ...base, ADMIN_TOKEN: 'curto' })).toThrow(
      /ADMIN_TOKEN: deve ter ao menos 24 caracteres/,
    );
  });

  it('exige o token do bot quando o Telegram está ligado', () => {
    expect(() => parseEnv({ ...base, TELEGRAM_BOT_TOKEN: '' })).toThrow(
      /TELEGRAM_BOT_TOKEN: obrigatória \(ou defina DISABLE_TELEGRAM=true\)/,
    );
  });

  it('dispensa e ignora o token do bot quando o Telegram está desligado', () => {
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

  it('rejeita valor inválido em DISABLE_TELEGRAM', () => {
    expect(() => parseEnv({ ...base, DISABLE_TELEGRAM: 'sim' })).toThrow(
      /DISABLE_TELEGRAM: deve ser true ou false/,
    );
  });

  it('não expõe valores na mensagem de erro', () => {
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

describe('parseDatabaseEnv', () => {
  it('valida só as variáveis do banco', () => {
    expect(
      parseDatabaseEnv({ TURSO_DATABASE_URL: 'file:./data/dev.db' }),
    ).toEqual({ url: 'file:./data/dev.db', authToken: undefined });
  });

  it('exige o token quando o banco é remoto', () => {
    expect(() =>
      parseDatabaseEnv({ TURSO_DATABASE_URL: base.TURSO_DATABASE_URL }),
    ).toThrow(/TURSO_AUTH_TOKEN/);
  });
});

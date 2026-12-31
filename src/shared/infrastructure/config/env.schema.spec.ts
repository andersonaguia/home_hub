import { InvalidConfigError, parseEnv } from './env.schema.js';

const remote = {
  TURSO_DATABASE_URL: 'libsql://home-hub-dev.turso.io',
  TURSO_AUTH_TOKEN: 'token-de-teste',
};

describe('parseEnv', () => {
  it('aplica os valores padrão', () => {
    expect(parseEnv(remote)).toEqual({
      nodeEnv: 'development',
      host: '0.0.0.0',
      port: 3000,
      database: { url: remote.TURSO_DATABASE_URL, authToken: 'token-de-teste' },
    });
  });

  it('converte a porta para número', () => {
    expect(parseEnv({ ...remote, PORT: '8081' }).port).toBe(8081);
  });

  it('dispensa o token quando o banco é um arquivo local', () => {
    const config = parseEnv({ TURSO_DATABASE_URL: 'file:./data/dev.db' });
    expect(config.database.authToken).toBeUndefined();
  });

  it('trata token vazio como ausente', () => {
    const config = parseEnv({
      TURSO_DATABASE_URL: 'file:./data/dev.db',
      TURSO_AUTH_TOKEN: '',
    });
    expect(config.database.authToken).toBeUndefined();
  });

  it('exige o token quando o banco é remoto', () => {
    expect(() =>
      parseEnv({ TURSO_DATABASE_URL: remote.TURSO_DATABASE_URL }),
    ).toThrow(/TURSO_AUTH_TOKEN: obrigatória quando o banco é remoto/);
  });

  it('exige a URL do banco', () => {
    expect(() => parseEnv({})).toThrow(/TURSO_DATABASE_URL: obrigatória/);
  });

  it.each(['abc', '0', '70000', '80.5'])('rejeita a porta %s', (PORT) => {
    expect(() => parseEnv({ ...remote, PORT })).toThrow(InvalidConfigError);
  });

  it('rejeita URL com esquema desconhecido', () => {
    expect(() => parseEnv({ TURSO_DATABASE_URL: 'postgres://x' })).toThrow(
      InvalidConfigError,
    );
  });

  it('não expõe valores na mensagem de erro', () => {
    try {
      parseEnv({ ...remote, PORT: 'porta-secreta' });
      expect.unreachable();
    } catch (error) {
      expect((error as Error).message).not.toContain('porta-secreta');
      expect((error as Error).message).not.toContain('token-de-teste');
    }
  });
});

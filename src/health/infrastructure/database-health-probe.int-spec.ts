import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLibsqlClient } from '../../shared/infrastructure/database/database.js';
import { DatabaseHealthProbe } from './database-health-probe.js';

describe('DatabaseHealthProbe (libSQL local)', () => {
  let dir: string;

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'home-hub-int-'));
  });

  afterAll(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('resolve quando o banco responde', async () => {
    const client = createLibsqlClient({
      url: `file:${join(dir, 'ok.db')}`,
      authToken: undefined,
    });

    await expect(
      new DatabaseHealthProbe(client).check(),
    ).resolves.toBeUndefined();
    client.close();
  });

  it('rejeita quando a conexão está fechada', async () => {
    const client = createLibsqlClient({
      url: `file:${join(dir, 'closed.db')}`,
      authToken: undefined,
    });
    client.close();

    await expect(new DatabaseHealthProbe(client).check()).rejects.toThrow();
  });
});

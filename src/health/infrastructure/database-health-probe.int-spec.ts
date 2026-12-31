import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLibsqlClient } from '../../shared/infrastructure/database/database.js';
import { DatabaseHealthProbe } from './database-health-probe.js';

describe('Database Health Probe', () => {
  let dir: string;

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'home-hub-int-'));
  });

  afterAll(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('should be able to pass when the database responds', async () => {
    const client = createLibsqlClient({
      url: `file:${join(dir, 'ok.db')}`,
      authToken: undefined,
    });

    await expect(
      new DatabaseHealthProbe(client).check(),
    ).resolves.toBeUndefined();
    client.close();
  });

  it('should not be able to pass when the connection is closed', async () => {
    const client = createLibsqlClient({
      url: `file:${join(dir, 'closed.db')}`,
      authToken: undefined,
    });
    client.close();

    await expect(new DatabaseHealthProbe(client).check()).rejects.toThrow();
  });
});

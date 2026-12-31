import type { Client } from '@libsql/client';
import { HealthProbe } from '../application/ports/health-probe.js';

export class DatabaseHealthProbe extends HealthProbe {
  readonly name = 'database';

  constructor(private readonly client: Client) {
    super();
  }

  async check(): Promise<void> {
    await this.client.execute('SELECT 1');
  }
}

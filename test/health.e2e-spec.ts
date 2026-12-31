import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import {
  HEALTH_PROBES,
  type HealthProbe,
} from '../src/health/application/ports/health-probe.js';

describe('GET /health (e2e)', () => {
  let dir: string;
  let app: INestApplication<App> | undefined;

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'home-hub-e2e-'));
    process.env.TURSO_DATABASE_URL = `file:${join(dir, 'e2e.db')}`;
    delete process.env.TURSO_AUTH_TOKEN;
  });

  afterEach(async () => {
    await app?.close();
    app = undefined;
  });

  afterAll(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('responde 200 com o banco conectado', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();

    const response = await request(app.getHttpServer())
      .get('/health')
      .expect(200);

    expect(response.body).toEqual({
      status: 'ok',
      checkedAt: expect.any(String),
      checks: { database: 'up' },
    });
  });

  it('responde 503 sem expor o motivo quando uma dependência cai', async () => {
    const failing: HealthProbe = {
      name: 'database',
      check: async () => {
        throw new Error('senha do banco: segredo');
      },
    };
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(HEALTH_PROBES)
      .useValue([failing])
      .compile();
    moduleRef.useLogger(false);
    app = moduleRef.createNestApplication();
    await app.init();

    const response = await request(app.getHttpServer())
      .get('/health')
      .expect(503);

    expect(response.body).toEqual({
      status: 'unavailable',
      checkedAt: expect.any(String),
      checks: { database: 'down' },
    });
    expect(JSON.stringify(response.body)).not.toContain('segredo');
  });
});

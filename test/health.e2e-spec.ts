import request from 'supertest';
import {
  HEALTH_PROBES,
  type HealthProbe,
} from '../src/health/application/ports/health-probe.js';
import { createTestApp, type TestApp } from './support/create-test-app.js';

describe('GET /health (e2e)', () => {
  let test: TestApp | undefined;

  afterEach(async () => {
    await test?.close();
    test = undefined;
  });

  it('responde 200 com o banco conectado, sem exigir autenticação', async () => {
    test = await createTestApp();

    const response = await request(test.app.getHttpServer())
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
    test = await createTestApp({
      customize: (builder) =>
        builder.overrideProvider(HEALTH_PROBES).useValue([failing]),
    });

    const response = await request(test.app.getHttpServer())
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

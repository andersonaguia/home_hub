import request from 'supertest';
import {
  HEALTH_PROBES,
  type HealthProbe,
} from '../../../src/health/application/ports/health-probe.js';
import { createTestApp, type TestApp } from '../../support/create-test-app.js';

describe('Check Health (e2e)', () => {
  let test: TestApp | undefined;

  afterEach(async () => {
    await test?.close();
    test = undefined;
  });

  it('should be able to get 200 without authentication when the database is up', async () => {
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

  it('should not be able to see the failure reason on a 503', async () => {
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

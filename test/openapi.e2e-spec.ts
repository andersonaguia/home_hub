import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import {
  OPENAPI_JSON_PATH,
  OPENAPI_UI_PATH,
  setupOpenApi,
} from '../src/shared/presentation/openapi.js';

describe('Documentação OpenAPI (e2e)', () => {
  let dir: string;
  let app: INestApplication<App> | undefined;

  async function createApp(withDocs: boolean): Promise<INestApplication<App>> {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    const created = moduleRef.createNestApplication<INestApplication<App>>();
    if (withDocs) setupOpenApi(created);
    await created.init();
    return created;
  }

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

  it('descreve o /health a partir do esquema de validação', async () => {
    app = await createApp(true);

    const { body } = await request(app.getHttpServer())
      .get(`/${OPENAPI_JSON_PATH}`)
      .expect(200);

    const ok = body.paths['/health'].get.responses['200'];
    const schema = ok.content['application/json'].schema;
    const resolved = schema.$ref
      ? body.components.schemas[schema.$ref.split('/').pop()]
      : schema;

    expect(Object.keys(resolved.properties)).toEqual([
      'status',
      'checkedAt',
      'checks',
    ]);
    expect(resolved.properties.status.enum).toEqual(['ok', 'unavailable']);
    expect(body.paths['/health'].get.responses).toHaveProperty('503');
  });

  it('serve a interface do Swagger', async () => {
    app = await createApp(true);

    const response = await request(app.getHttpServer())
      .get(`/${OPENAPI_UI_PATH}`)
      .redirects(1)
      .expect(200);

    expect(response.text).toContain('swagger-ui');
  });

  it('não expõe a documentação quando não é configurada (produção)', async () => {
    app = await createApp(false);

    await request(app.getHttpServer()).get(`/${OPENAPI_JSON_PATH}`).expect(404);
    await request(app.getHttpServer()).get(`/${OPENAPI_UI_PATH}`).expect(404);
  });
});

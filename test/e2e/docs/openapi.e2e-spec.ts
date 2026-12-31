import request from 'supertest';
import {
  OPENAPI_JSON_PATH,
  OPENAPI_UI_PATH,
  setupOpenApi,
} from '../../../src/shared/presentation/openapi.js';
import { createTestApp, type TestApp } from '../../support/create-test-app.js';

describe('OpenAPI Documentation (e2e)', () => {
  let test: TestApp | undefined;

  afterEach(async () => {
    await test?.close();
    test = undefined;
  });

  const withDocs = () => createTestApp({ setup: setupOpenApi });

  interface Schema {
    $ref?: string;
    required?: string[];
    properties: Record<string, { enum?: string[]; maxLength?: number }>;
  }
  interface Operation {
    security?: unknown;
    requestBody: { content: Record<string, { schema: Schema }> };
    responses: Record<string, { content: Record<string, { schema: Schema }> }>;
  }
  interface Document {
    paths: Record<string, Record<string, Operation>>;
    components: { schemas: Record<string, Schema> };
  }

  const fetchDocument = async (): Promise<Document> => {
    const response = await request(test!.app.getHttpServer())
      .get(`/${OPENAPI_JSON_PATH}`)
      .expect(200);
    return response.body as Document;
  };

  const resolve = (document: Document, schema: Schema): Schema => {
    const name = schema.$ref?.split('/').pop();
    return name ? document.components.schemas[name]! : schema;
  };

  it('should be able to describe /health from the validation schema', async () => {
    test = await withDocs();

    const body = await fetchDocument();

    const responses = body.paths['/health']!.get!.responses;
    const schema = resolve(
      body,
      responses['200']!.content['application/json']!.schema,
    );
    expect(Object.keys(schema.properties)).toEqual([
      'status',
      'checkedAt',
      'checks',
    ]);
    expect(schema.properties.status?.enum).toEqual(['ok', 'unavailable']);
    expect(responses).toHaveProperty('503');
  });

  it('should be able to describe the POST /v1/notifications body and its authentication', async () => {
    test = await withDocs();

    const body = await fetchDocument();

    const operation = body.paths['/v1/notifications']!.post!;
    const schema = resolve(
      body,
      operation.requestBody.content['application/json']!.schema,
    );
    expect(schema.required).toEqual(['userId', 'text']);
    expect(schema.properties.text?.maxLength).toBe(4000);
    expect(operation.security).toEqual([{ bearer: [] }]);
  });

  it('should be able to serve the Swagger UI', async () => {
    test = await withDocs();

    const response = await request(test.app.getHttpServer())
      .get(`/${OPENAPI_UI_PATH}`)
      .redirects(1)
      .expect(200);

    expect(response.text).toContain('swagger-ui');
  });

  it('should not be able to reach the documentation when it is not set up (production)', async () => {
    test = await createTestApp();
    const server = test.app.getHttpServer();

    await request(server).get(`/${OPENAPI_JSON_PATH}`).expect(404);
    await request(server).get(`/${OPENAPI_UI_PATH}`).expect(404);
  });
});

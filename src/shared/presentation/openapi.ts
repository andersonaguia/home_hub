import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export const OPENAPI_UI_PATH = 'docs';
export const OPENAPI_JSON_PATH = 'docs/json';

/**
 * Publica a interface do Swagger em /docs e o documento OpenAPI em /docs/json.
 *
 * O documento é gerado dos próprios esquemas Zod usados na validação, então não
 * há arquivo de documentação para manter em paralelo.
 *
 * Estas rotas não passam por guards: chame apenas fora de produção.
 */
export function setupOpenApi(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('home_hub')
    .setDescription(
      'Hub do ecossistema residencial: dispositivos, automação e notificações.',
    )
    .setVersion(process.env.npm_package_version ?? '0.0.0')
    .build();

  SwaggerModule.setup(
    OPENAPI_UI_PATH,
    app,
    () => SwaggerModule.createDocument(app, config),
    { jsonDocumentUrl: OPENAPI_JSON_PATH },
  );
}

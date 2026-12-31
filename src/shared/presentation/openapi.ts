import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export const OPENAPI_UI_PATH = 'docs';
export const OPENAPI_JSON_PATH = 'docs/json';

export function setupOpenApi(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('home_hub')
    .setDescription(
      'Hub do ecossistema residencial: dispositivos, automação e notificações.',
    )
    .setVersion(process.env.npm_package_version ?? '0.0.0')
    .addBearerAuth({
      type: 'http',
      scheme: 'bearer',
      description: 'Valor de ADMIN_TOKEN',
    })
    .build();

  SwaggerModule.setup(
    OPENAPI_UI_PATH,
    app,
    () => SwaggerModule.createDocument(app, config),
    { jsonDocumentUrl: OPENAPI_JSON_PATH },
  );
}

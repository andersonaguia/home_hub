import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import {
  InvalidConfigError,
  parseEnv,
  type AppConfig,
} from './shared/infrastructure/config/env.schema.js';
import {
  OPENAPI_UI_PATH,
  setupOpenApi,
} from './shared/presentation/openapi.js';

/** Valida a configuração antes de subir o framework: falha cedo e com mensagem direta. */
function loadConfig(): AppConfig {
  if (existsSync('.env')) process.loadEnvFile('.env');
  try {
    return parseEnv(process.env);
  } catch (error) {
    if (error instanceof InvalidConfigError) {
      console.error(error.message);
      process.exit(1);
    }
    throw error;
  }
}

const config = loadConfig();
const app = await NestFactory.create(AppModule);
app.enableShutdownHooks();

const docsEnabled = config.nodeEnv !== 'production';
if (docsEnabled) setupOpenApi(app);

await app.listen(config.port, config.host);
const logger = new Logger('Bootstrap');
logger.log(`home_hub ouvindo em http://${config.host}:${config.port}`);
if (docsEnabled) {
  logger.log(`Swagger em http://localhost:${config.port}/${OPENAPI_UI_PATH}`);
}

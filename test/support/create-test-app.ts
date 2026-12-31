import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../src/app.module.js';
import { NOTIFICATION_CHANNELS } from '../../src/notification/application/ports/notification-channel.js';
import { InMemoryNotificationChannel } from '../../src/notification/testing/in-memory-notification-channel.js';
import { ChatCommands } from '../../src/shared/application/ports/chat-commands.js';
import { configureApp } from '../../src/shared/presentation/configure-app.js';
import {
  createTestDatabase,
  type TestDatabase,
} from '../../src/shared/testing/create-test-database.js';
import { InMemoryChatCommands } from '../../src/shared/testing/in-memory-chat-commands.js';

export const ADMIN_TOKEN = 'token-de-admin-para-testes-e2e';
export const adminAuth = { Authorization: `Bearer ${ADMIN_TOKEN}` };

export interface TestApp {
  readonly app: INestApplication<App>;
  readonly chat: InMemoryChatCommands;
  readonly telegram: InMemoryNotificationChannel;
  close(): Promise<void>;
}

interface Options {
  customize?: (builder: TestingModuleBuilder) => TestingModuleBuilder;
  setup?: (app: INestApplication<App>) => void;
}

export async function createTestApp(options: Options = {}): Promise<TestApp> {
  const database: TestDatabase = await createTestDatabase();
  process.env.TURSO_DATABASE_URL = database.url;
  delete process.env.TURSO_AUTH_TOKEN;
  process.env.ADMIN_TOKEN = ADMIN_TOKEN;
  process.env.DISABLE_TELEGRAM = 'true';

  const chat = new InMemoryChatCommands();
  const telegram = new InMemoryNotificationChannel('telegram');

  const builder = Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ChatCommands)
    .useValue(chat)
    .overrideProvider(NOTIFICATION_CHANNELS)
    .useValue([telegram]);

  const moduleRef = await (options.customize?.(builder) ?? builder).compile();
  moduleRef.useLogger(false);

  const app = moduleRef.createNestApplication<INestApplication<App>>();
  configureApp(app);
  options.setup?.(app);
  await app.init();

  return {
    app,
    chat,
    telegram,
    async close() {
      await app.close();
      database.destroy();
    },
  };
}

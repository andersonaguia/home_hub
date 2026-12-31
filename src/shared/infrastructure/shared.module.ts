import {
  Global,
  Inject,
  Module,
  type OnApplicationShutdown,
} from '@nestjs/common';
import type { Client } from '@libsql/client';
import type { Bot } from 'grammy';
import { AdminAuthenticator } from '../application/ports/admin-authenticator.js';
import { ChatCommands } from '../application/ports/chat-commands.js';
import { Clock } from '../application/ports/clock.js';
import { IdGenerator } from '../application/ports/id-generator.js';
import { APP_CONFIG, parseEnv, type AppConfig } from './config/env.schema.js';
import {
  createDatabase,
  createLibsqlClient,
  DATABASE,
  LIBSQL_CLIENT,
} from './database/database.js';
import { SystemClock } from './system-clock.js';
import {
  DisabledChatCommands,
  GrammyChatCommands,
} from './telegram/grammy-chat-commands.js';
import { TelegramPolling } from './telegram/telegram-polling.js';
import { createTelegramBot, TELEGRAM_BOT } from './telegram/telegram.js';
import { TokenAdminAuthenticator } from './token-admin-authenticator.js';
import { UuidIdGenerator } from './uuid-id-generator.js';

@Global()
@Module({
  providers: [
    { provide: APP_CONFIG, useFactory: () => parseEnv(process.env) },
    {
      provide: LIBSQL_CLIENT,
      useFactory: (config: AppConfig) => createLibsqlClient(config.database),
      inject: [APP_CONFIG],
    },
    {
      provide: DATABASE,
      useFactory: (client: Client) => createDatabase(client),
      inject: [LIBSQL_CLIENT],
    },
    { provide: Clock, useClass: SystemClock },
    { provide: IdGenerator, useClass: UuidIdGenerator },
    {
      provide: AdminAuthenticator,
      useFactory: (config: AppConfig) =>
        new TokenAdminAuthenticator(config.adminToken),
      inject: [APP_CONFIG],
    },
    {
      provide: TELEGRAM_BOT,
      useFactory: (config: AppConfig) =>
        createTelegramBot(config.telegram.botToken),
      inject: [APP_CONFIG],
    },
    {
      provide: ChatCommands,
      useFactory: (bot: Bot | undefined) =>
        bot ? new GrammyChatCommands(bot) : new DisabledChatCommands(),
      inject: [TELEGRAM_BOT],
    },
    {
      provide: TelegramPolling,
      useFactory: (bot: Bot | undefined) => new TelegramPolling(bot),
      inject: [TELEGRAM_BOT],
    },
  ],
  exports: [
    APP_CONFIG,
    LIBSQL_CLIENT,
    DATABASE,
    Clock,
    IdGenerator,
    AdminAuthenticator,
    TELEGRAM_BOT,
    ChatCommands,
  ],
})
export class SharedModule implements OnApplicationShutdown {
  constructor(@Inject(LIBSQL_CLIENT) private readonly client: Client) {}

  onApplicationShutdown(): void {
    this.client.close();
  }
}

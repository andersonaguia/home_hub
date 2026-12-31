import {
  Global,
  Inject,
  Module,
  type OnApplicationShutdown,
} from '@nestjs/common';
import type { Client } from '@libsql/client';
import { Clock } from '../application/ports/clock.js';
import { APP_CONFIG, parseEnv, type AppConfig } from './config/env.schema.js';
import {
  createDatabase,
  createLibsqlClient,
  DATABASE,
  LIBSQL_CLIENT,
} from './database/database.js';
import { SystemClock } from './system-clock.js';

/** Infraestrutura comum a todos os contextos: configuração, banco e relógio. */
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
  ],
  exports: [APP_CONFIG, LIBSQL_CLIENT, DATABASE, Clock],
})
export class SharedModule implements OnApplicationShutdown {
  constructor(@Inject(LIBSQL_CLIENT) private readonly client: Client) {}

  onApplicationShutdown(): void {
    this.client.close();
  }
}

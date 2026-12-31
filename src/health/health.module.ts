import { Module } from '@nestjs/common';
import type { Client } from '@libsql/client';
import { Clock } from '../shared/application/ports/clock.js';
import { LIBSQL_CLIENT } from '../shared/infrastructure/database/database.js';
import { CheckHealth } from './application/check-health.js';
import {
  HEALTH_PROBES,
  HealthProbe,
} from './application/ports/health-probe.js';
import { DatabaseHealthProbe } from './infrastructure/database-health-probe.js';
import { HealthController } from './presentation/health.controller.js';

/** Composição do contexto: liga as portas da aplicação às implementações. */
@Module({
  controllers: [HealthController],
  providers: [
    {
      provide: HEALTH_PROBES,
      useFactory: (client: Client): HealthProbe[] => [
        new DatabaseHealthProbe(client),
      ],
      inject: [LIBSQL_CLIENT],
    },
    {
      provide: CheckHealth,
      useFactory: (probes: HealthProbe[], clock: Clock) =>
        new CheckHealth(probes, clock),
      inject: [HEALTH_PROBES, Clock],
    },
  ],
})
export class HealthModule {}

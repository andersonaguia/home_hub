import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module.js';
import { SharedModule } from './shared/infrastructure/shared.module.js';

@Module({
  imports: [SharedModule, HealthModule],
})
export class AppModule {}

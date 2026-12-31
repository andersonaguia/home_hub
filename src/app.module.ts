import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module.js';
import { IdentityModule } from './identity/identity.module.js';
import { NotificationModule } from './notification/notification.module.js';
import { SharedModule } from './shared/infrastructure/shared.module.js';

@Module({
  imports: [SharedModule, HealthModule, IdentityModule, NotificationModule],
})
export class AppModule {}

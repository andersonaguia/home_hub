import { Module } from '@nestjs/common';
import type { Bot } from 'grammy';
import { IdentityModule } from '../identity/identity.module.js';
import { UserContactDirectory } from '../shared/application/ports/user-contact-directory.js';
import { TELEGRAM_BOT } from '../shared/infrastructure/telegram/telegram.js';
import {
  NOTIFICATION_CHANNELS,
  type NotificationChannel,
} from './application/ports/notification-channel.js';
import { SendDirectNotification } from './application/send-direct-notification.js';
import { LoggingChannel } from './infrastructure/channels/logging-channel.js';
import { TelegramChannel } from './infrastructure/channels/telegram-channel.js';
import { NotificationsController } from './presentation/notifications.controller.js';

@Module({
  imports: [IdentityModule],
  controllers: [NotificationsController],
  providers: [
    {
      provide: NOTIFICATION_CHANNELS,
      useFactory: (bot: Bot | undefined): NotificationChannel[] => [
        bot ? new TelegramChannel(bot.api) : new LoggingChannel('telegram'),
      ],
      inject: [TELEGRAM_BOT],
    },
    {
      provide: SendDirectNotification,
      useFactory: (
        contacts: UserContactDirectory,
        channels: NotificationChannel[],
      ) => new SendDirectNotification(contacts, channels),
      inject: [UserContactDirectory, NOTIFICATION_CHANNELS],
    },
  ],
})
export class NotificationModule {}

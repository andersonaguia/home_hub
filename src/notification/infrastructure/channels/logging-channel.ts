import { Logger } from '@nestjs/common';
import type { ChannelKind } from '../../../shared/domain/index.js';
import {
  NotificationChannel,
  type OutboundMessage,
} from '../../application/ports/notification-channel.js';
import type { DeliveryResult } from '../../domain/delivery-result.js';

export class LoggingChannel extends NotificationChannel {
  private readonly logger = new Logger(LoggingChannel.name);
  private count = 0;

  constructor(readonly kind: ChannelKind) {
    super();
  }

  async send(message: OutboundMessage): Promise<DeliveryResult> {
    this.count += 1;
    this.logger.warn(
      `[${this.kind} desligado] para ${message.to}: ${message.text}`,
    );
    return { status: 'delivered', providerMessageId: `log-${this.count}` };
  }
}

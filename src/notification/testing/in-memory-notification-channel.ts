import type { ChannelKind } from '../../shared/domain/index.js';
import {
  NotificationChannel,
  type OutboundMessage,
} from '../application/ports/notification-channel.js';
import type { DeliveryResult } from '../domain/delivery-result.js';

export class InMemoryNotificationChannel extends NotificationChannel {
  readonly sent: OutboundMessage[] = [];
  private failure: Exclude<DeliveryResult, { status: 'delivered' }> | null =
    null;

  constructor(readonly kind: ChannelKind = 'telegram') {
    super();
  }

  failWith(status: 'temporary_failure' | 'permanent_failure'): void {
    this.failure = { status, reason: 'falha simulada' };
  }

  recover(): void {
    this.failure = null;
  }

  async send(message: OutboundMessage): Promise<DeliveryResult> {
    if (this.failure) return this.failure;
    this.sent.push(message);
    return {
      status: 'delivered',
      providerMessageId: `msg-${this.sent.length}`,
    };
  }
}

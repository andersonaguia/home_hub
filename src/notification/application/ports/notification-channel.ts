import type { ChannelKind } from '../../../shared/domain/index.js';
import type { DeliveryResult } from '../../domain/delivery-result.js';

export interface OutboundMessage {
  readonly to: string;
  readonly text: string;
}

export abstract class NotificationChannel {
  abstract readonly kind: ChannelKind;
  abstract send(message: OutboundMessage): Promise<DeliveryResult>;
}

export const NOTIFICATION_CHANNELS = Symbol('NotificationChannels');

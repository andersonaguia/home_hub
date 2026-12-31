import { GrammyError, type Api } from 'grammy';
import {
  NotificationChannel,
  type OutboundMessage,
} from '../../application/ports/notification-channel.js';
import type { DeliveryResult } from '../../domain/delivery-result.js';

type SendSignal = Parameters<Api['sendMessage']>[3];

const SEND_TIMEOUT_MS = 10_000;
const TOO_MANY_REQUESTS = 429;

export class TelegramChannel extends NotificationChannel {
  readonly kind = 'telegram';

  constructor(
    private readonly api: Api,
    private readonly timeoutMs: number = SEND_TIMEOUT_MS,
  ) {
    super();
  }

  async send(message: OutboundMessage): Promise<DeliveryResult> {
    try {
      const sent = await this.api.sendMessage(
        message.to,
        message.text,
        {},
        AbortSignal.timeout(this.timeoutMs) as unknown as SendSignal,
      );
      return {
        status: 'delivered',
        providerMessageId: String(sent.message_id),
      };
    } catch (error) {
      return toFailure(error);
    }
  }
}

function toFailure(error: unknown): DeliveryResult {
  if (error instanceof GrammyError) {
    const retryable =
      error.error_code === TOO_MANY_REQUESTS || error.error_code >= 500;
    return {
      status: retryable ? 'temporary_failure' : 'permanent_failure',
      reason: `Telegram ${error.error_code}: ${error.description}`,
    };
  }

  return {
    status: 'temporary_failure',
    reason: error instanceof Error ? error.message : String(error),
  };
}

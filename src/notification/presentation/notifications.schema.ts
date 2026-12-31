import { z } from 'zod';
import { channelKinds } from '../../shared/domain/index.js';
import type { Delivery } from '../application/send-direct-notification.js';
import { NotificationText } from '../domain/notification-text.js';

export const sendNotificationBodySchema = z.object({
  userId: z
    .string()
    .min(1)
    .max(40)
    .describe('Usuário que receberá a mensagem (veja GET /v1/users)'),
  text: z
    .string()
    .trim()
    .min(1)
    .max(NotificationText.MAX_LENGTH)
    .describe('Texto da notificação')
    .meta({ example: 'Teste do home_hub 👋' }),
});
export type SendNotificationBody = z.infer<typeof sendNotificationBodySchema>;

export const sendNotificationResponseSchema = z.object({
  deliveries: z
    .array(
      z.object({
        channel: z.enum(channelKinds),
        status: z.enum(['delivered', 'temporary_failure', 'permanent_failure']),
        providerMessageId: z
          .string()
          .optional()
          .describe('Identificador da mensagem no canal, quando entregue'),
        reason: z.string().optional().describe('Motivo, quando falhou'),
      }),
    )
    .describe('Uma entrada por canal vinculado ao usuário'),
});
export type SendNotificationResponse = z.infer<
  typeof sendNotificationResponseSchema
>;

export function toSendNotificationResponse(
  deliveries: Delivery[],
): SendNotificationResponse {
  return {
    deliveries: deliveries.map(({ channel, result }) =>
      result.status === 'delivered'
        ? {
            channel,
            status: result.status,
            providerMessageId: result.providerMessageId,
          }
        : { channel, status: result.status, reason: result.reason },
    ),
  };
}

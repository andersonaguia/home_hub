import { z } from 'zod';
import { channelKinds } from '../../shared/domain/index.js';
import { userRoles, type User } from '../domain/user.js';

export const createUserBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .describe('Nome de exibição')
    .meta({ example: 'Maria' }),
  role: z
    .enum(userRoles)
    .default('member')
    .describe('`admin` gerencia o hub; `member` usa os dispositivos liberados'),
});
export type CreateUserBody = z.infer<typeof createUserBodySchema>;

export const confirmChannelLinkBodySchema = z.object({
  code: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .describe('Código que a pessoa recebeu ao enviar /start para o bot')
    .meta({ example: 'K7P2QX' }),
});
export type ConfirmChannelLinkBody = z.infer<
  typeof confirmChannelLinkBodySchema
>;

export const userIdParamSchema = z
  .string()
  .min(1)
  .max(40)
  .describe('Identificador do usuário');

export const userResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.enum(userRoles),
  enabled: z.boolean(),
  createdAt: z.string().meta({ format: 'date-time' }),
  channels: z.array(
    z.object({
      channel: z.enum(channelKinds),
      address: z.string().describe('No Telegram, o chat_id'),
      linkedAt: z.string().meta({ format: 'date-time' }),
    }),
  ),
});
export type UserResponse = z.infer<typeof userResponseSchema>;

export const userListResponseSchema = z.object({
  users: z.array(userResponseSchema),
});

export function toUserResponse(user: User): UserResponse {
  return {
    id: user.id,
    name: user.name,
    role: user.role,
    enabled: user.enabled,
    createdAt: user.createdAt.toISOString(),
    channels: user.channels.map((channel) => ({
      channel: channel.kind,
      address: channel.address,
      linkedAt: channel.linkedAt.toISOString(),
    })),
  };
}

import type { ChannelKind } from '../../domain/channel-kind.js';

export interface ChatCommandContext {
  readonly channel: ChannelKind;
  readonly address: string;
  readonly senderName: string;
  readonly isPrivate: boolean;
}

export type ChatCommandHandler = (
  context: ChatCommandContext,
) => Promise<string>;

export abstract class ChatCommands {
  abstract register(command: string, handler: ChatCommandHandler): void;
}

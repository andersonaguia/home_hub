import {
  ChatCommands,
  type ChatCommandContext,
  type ChatCommandHandler,
} from '../application/ports/chat-commands.js';

export class InMemoryChatCommands extends ChatCommands {
  private readonly handlers = new Map<string, ChatCommandHandler>();

  register(command: string, handler: ChatCommandHandler): void {
    this.handlers.set(command, handler);
  }

  async send(
    command: string,
    context: Partial<ChatCommandContext> & { address: string },
  ): Promise<string | undefined> {
    const handler = this.handlers.get(command);
    if (!handler) return undefined;
    return handler({
      channel: 'telegram',
      senderName: 'Pessoa de Teste',
      isPrivate: true,
      ...context,
    });
  }
}

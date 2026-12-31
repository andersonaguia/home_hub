import { Logger } from '@nestjs/common';
import type { Bot } from 'grammy';
import {
  ChatCommands,
  type ChatCommandHandler,
} from '../../application/ports/chat-commands.js';

const GENERIC_FAILURE =
  'Não consegui processar o comando agora. Tente novamente em instantes.';

export class GrammyChatCommands extends ChatCommands {
  private readonly logger = new Logger(GrammyChatCommands.name);

  constructor(private readonly bot: Bot) {
    super();
  }

  register(command: string, handler: ChatCommandHandler): void {
    this.bot.command(command, async (ctx) => {
      const sender = ctx.from;
      const senderName =
        [sender?.first_name, sender?.last_name].filter(Boolean).join(' ') ||
        sender?.username ||
        'Sem nome';

      let reply: string;
      try {
        reply = await handler({
          channel: 'telegram',
          address: String(ctx.chat.id),
          senderName,
          isPrivate: ctx.chat.type === 'private',
          chatTitle: ctx.chat.title,
        });
      } catch (error) {
        this.logger.error(`Falha no comando /${command}`, error);
        reply = GENERIC_FAILURE;
      }
      await ctx.reply(reply);
    });
  }
}

export class DisabledChatCommands extends ChatCommands {
  register(): void {}
}

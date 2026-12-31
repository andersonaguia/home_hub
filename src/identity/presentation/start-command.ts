import type { OnModuleInit } from '@nestjs/common';
import type {
  ChatCommandContext,
  ChatCommands,
} from '../../shared/application/ports/chat-commands.js';
import type { RequestChannelLink } from '../application/request-channel-link.js';

export class StartCommand implements OnModuleInit {
  constructor(
    private readonly chatCommands: ChatCommands,
    private readonly requestChannelLink: RequestChannelLink,
  ) {}

  onModuleInit(): void {
    this.chatCommands.register('start', (context) => this.handle(context));
  }

  async handle(context: ChatCommandContext): Promise<string> {
    if (!context.isPrivate) {
      return 'Para vincular sua conta, envie /start em uma conversa privada comigo.';
    }

    const result = await this.requestChannelLink.execute({
      channel: context.channel,
      address: context.address,
      senderName: context.senderName,
    });

    if (result.status === 'already_linked') {
      return `Esta conta já está vinculada ao usuário ${result.userName}.`;
    }

    return [
      `Olá, ${context.senderName}!`,
      '',
      `Seu código de vínculo é: ${result.code}`,
      '',
      'Passe este código ao administrador do hub. Ele vale por 15 minutos.',
    ].join('\n');
  }
}

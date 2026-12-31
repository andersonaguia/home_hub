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
    const groupName = context.isPrivate
      ? undefined
      : (context.chatTitle ?? 'Grupo sem nome');

    const result = await this.requestChannelLink.execute({
      channel: context.channel,
      address: context.address,
      senderName: groupName ?? context.senderName,
    });

    if (result.status === 'already_linked') {
      return groupName
        ? `Este grupo já está vinculado ao usuário ${result.userName}.`
        : `Esta conta já está vinculada ao usuário ${result.userName}.`;
    }

    return [
      groupName
        ? `Olá, pessoal do grupo ${groupName}!`
        : `Olá, ${context.senderName}!`,
      '',
      groupName
        ? `O código de vínculo deste grupo é: ${result.code}`
        : `Seu código de vínculo é: ${result.code}`,
      '',
      'Passe este código ao administrador do hub. Ele vale por 15 minutos.',
    ].join('\n');
  }
}

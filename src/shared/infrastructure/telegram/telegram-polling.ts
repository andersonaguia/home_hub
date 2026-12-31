import {
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import type { Bot } from 'grammy';

export class TelegramPolling
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(TelegramPolling.name);

  constructor(private readonly bot: Bot | undefined) {}

  onApplicationBootstrap(): void {
    if (!this.bot) {
      this.logger.warn('Telegram desligado (DISABLE_TELEGRAM=true).');
      return;
    }

    this.bot.catch((error) => {
      this.logger.error('Erro ao tratar mensagem do Telegram', error.error);
    });

    void this.bot
      .start({
        onStart: (me) =>
          this.logger.log(`Bot @${me.username} recebendo mensagens`),
      })
      .catch((error: unknown) => {
        this.logger.error(
          'O bot do Telegram parou de receber mensagens',
          error,
        );
      });
  }

  async onApplicationShutdown(): Promise<void> {
    await this.bot?.stop();
  }
}

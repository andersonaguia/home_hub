import { Bot } from 'grammy';

export const TELEGRAM_BOT = Symbol('TelegramBot');

const REQUEST_TIMEOUT_SECONDS = 15;

export function createTelegramBot(token: string | undefined): Bot | undefined {
  if (!token) return undefined;
  return new Bot(token, {
    client: { timeoutSeconds: REQUEST_TIMEOUT_SECONDS },
  });
}

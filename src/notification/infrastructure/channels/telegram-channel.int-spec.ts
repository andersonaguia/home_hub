import { Api } from 'grammy';
import { describeNotificationChannelContract } from '../../testing/notification-channel.contract.js';
import { TelegramChannel } from './telegram-channel.js';

type Reply =
  | { kind: 'ok' }
  | { kind: 'api-error'; code: number; description: string }
  | { kind: 'network-error' }
  | { kind: 'hang' };

interface Sent {
  method: string;
  payload: Record<string, unknown>;
}

function createFakeTelegram(timeoutMs?: number) {
  const api = new Api('123:token-falso');
  const calls: Sent[] = [];
  let reply: Reply = { kind: 'ok' };

  api.config.use(async (_prev, method, payload, signal) => {
    calls.push({ method, payload: payload as Record<string, unknown> });
    switch (reply.kind) {
      case 'ok':
        return { ok: true, result: { message_id: 4242 } } as never;
      case 'api-error':
        return {
          ok: false,
          error_code: reply.code,
          description: reply.description,
        } as never;
      case 'network-error':
        throw new Error('getaddrinfo ENOTFOUND api.telegram.org');
      case 'hang':
        return new Promise<never>((_, reject) => {
          signal?.addEventListener('abort', () =>
            reject(new Error('The operation was aborted')),
          );
        });
    }
  });

  return {
    channel: new TelegramChannel(api, timeoutMs),
    calls,
    respond(next: Reply) {
      reply = next;
    },
  };
}

describeNotificationChannelContract('TelegramChannel', () => {
  const telegram = createFakeTelegram();
  return {
    channel: telegram.channel,
    simulate(mode) {
      if (mode === 'ok') telegram.respond({ kind: 'ok' });
      if (mode === 'temporary') telegram.respond({ kind: 'network-error' });
      if (mode === 'permanent') {
        telegram.respond({
          kind: 'api-error',
          code: 400,
          description: 'Bad Request: chat not found',
        });
      }
    },
  };
});

describe('Telegram Channel', () => {
  const message = { to: '1001', text: 'Campainha tocou' };

  it('should be able to call sendMessage with the chat and the text', async () => {
    const telegram = createFakeTelegram();

    const result = await telegram.channel.send(message);

    expect(telegram.calls).toEqual([
      {
        method: 'sendMessage',
        payload: { chat_id: '1001', text: 'Campainha tocou' },
      },
    ]);
    expect(result).toEqual({ status: 'delivered', providerMessageId: '4242' });
  });

  it.each([
    [403, 'Forbidden: bot was blocked by the user', 'permanent_failure'],
    [400, 'Bad Request: chat not found', 'permanent_failure'],
    [429, 'Too Many Requests: retry after 5', 'temporary_failure'],
    [502, 'Bad Gateway', 'temporary_failure'],
  ])(
    'should be able to map the response %i to %s',
    async (code, description, expected) => {
      const telegram = createFakeTelegram();
      telegram.respond({ kind: 'api-error', code, description });

      const result = await telegram.channel.send(message);

      expect(result).toEqual({
        status: expected,
        reason: `Telegram ${code}: ${description}`,
      });
    },
  );

  it('should be able to map a network failure to a temporary failure', async () => {
    const telegram = createFakeTelegram();
    telegram.respond({ kind: 'network-error' });

    const result = await telegram.channel.send(message);

    expect(result.status).toBe('temporary_failure');
  });

  it('should not be able to wait beyond the timeout', async () => {
    const telegram = createFakeTelegram(20);
    telegram.respond({ kind: 'hang' });

    const result = await telegram.channel.send(message);

    expect(result.status).toBe('temporary_failure');
  });
});

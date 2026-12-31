import type { NotificationChannel } from '../application/ports/notification-channel.js';

export interface NotificationChannelHarness {
  readonly channel: NotificationChannel;
  readonly simulate: (mode: 'ok' | 'temporary' | 'permanent') => void;
}

export function describeNotificationChannelContract(
  name: string,
  createHarness: () => NotificationChannelHarness,
): void {
  describe(`Contrato de NotificationChannel: ${name}`, () => {
    const message = { to: '1001', text: 'Campainha tocou' };

    it('confirma a entrega com o identificador dado pelo canal', async () => {
      const { channel } = createHarness();

      const result = await channel.send(message);

      expect(result.status).toBe('delivered');
      if (result.status !== 'delivered') return;
      expect(result.providerMessageId).not.toBe('');
    });

    it('devolve falha temporária, sem lançar, quando o canal está fora do ar', async () => {
      const { channel, simulate } = createHarness();
      simulate('temporary');

      const result = await channel.send(message);

      expect(result.status).toBe('temporary_failure');
    });

    it('devolve falha permanente, sem lançar, quando o destinatário é inválido', async () => {
      const { channel, simulate } = createHarness();
      simulate('permanent');

      const result = await channel.send(message);

      expect(result.status).toBe('permanent_failure');
    });

    it('volta a entregar depois que o canal se recupera', async () => {
      const { channel, simulate } = createHarness();
      simulate('temporary');
      await channel.send(message);
      simulate('ok');

      const result = await channel.send(message);

      expect(result.status).toBe('delivered');
    });
  });
}

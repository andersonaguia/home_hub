import type { NotificationChannel } from '../application/ports/notification-channel.js';

export interface NotificationChannelHarness {
  readonly channel: NotificationChannel;
  readonly simulate: (mode: 'ok' | 'temporary' | 'permanent') => void;
}

export function describeNotificationChannelContract(
  name: string,
  createHarness: () => NotificationChannelHarness,
): void {
  describe(`Notification Channel Contract: ${name}`, () => {
    const message = { to: '1001', text: 'Campainha tocou' };

    it('should be able to deliver and return the channel message id', async () => {
      const { channel } = createHarness();

      const result = await channel.send(message);

      expect(result.status).toBe('delivered');
      if (result.status !== 'delivered') return;
      expect(result.providerMessageId).not.toBe('');
    });

    it('should not be able to deliver, without throwing, when the channel is down', async () => {
      const { channel, simulate } = createHarness();
      simulate('temporary');

      const result = await channel.send(message);

      expect(result.status).toBe('temporary_failure');
    });

    it('should not be able to deliver, without throwing, when the recipient is invalid', async () => {
      const { channel, simulate } = createHarness();
      simulate('permanent');

      const result = await channel.send(message);

      expect(result.status).toBe('permanent_failure');
    });

    it('should be able to deliver again after the channel recovers', async () => {
      const { channel, simulate } = createHarness();
      simulate('temporary');
      await channel.send(message);
      simulate('ok');

      const result = await channel.send(message);

      expect(result.status).toBe('delivered');
    });
  });
}

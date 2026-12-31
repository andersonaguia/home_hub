import {
  InvalidNotificationText,
  RecipientHasNoChannel,
  RecipientNotFound,
} from '../domain/errors.js';
import { InMemoryNotificationChannel } from '../testing/in-memory-notification-channel.js';
import { InMemoryUserContactDirectory } from '../testing/in-memory-user-contact-directory.js';
import { SendDirectNotification } from './send-direct-notification.js';

describe('Send Direct Notification', () => {
  let contacts: InMemoryUserContactDirectory;
  let telegram: InMemoryNotificationChannel;
  let sendDirectNotification: SendDirectNotification;

  beforeEach(() => {
    contacts = new InMemoryUserContactDirectory();
    telegram = new InMemoryNotificationChannel('telegram');
    sendDirectNotification = new SendDirectNotification(contacts, [telegram]);
    contacts.contacts.set('u1', [{ channel: 'telegram', address: '1001' }]);
  });

  it('should be able to send a message to a user', async () => {
    const { deliveries } = await sendDirectNotification.execute({
      userId: 'u1',
      text: '  Campainha tocou  ',
    });

    expect(telegram.sent).toEqual([{ to: '1001', text: 'Campainha tocou' }]);
    expect(deliveries).toEqual([
      {
        channel: 'telegram',
        result: { status: 'delivered', providerMessageId: 'msg-1' },
      },
    ]);
  });

  it('should be able to send to every linked account of the user', async () => {
    contacts.contacts.set('u1', [
      { channel: 'telegram', address: '1001' },
      { channel: 'telegram', address: '1002' },
    ]);

    const { deliveries } = await sendDirectNotification.execute({
      userId: 'u1',
      text: 'Oi',
    });

    expect(telegram.sent.map((m) => m.to)).toEqual(['1001', '1002']);
    expect(deliveries).toHaveLength(2);
  });

  it('should be able to report a channel failure without throwing', async () => {
    telegram.failWith('temporary_failure');

    const { deliveries } = await sendDirectNotification.execute({
      userId: 'u1',
      text: 'Oi',
    });

    expect(deliveries).toEqual([
      {
        channel: 'telegram',
        result: { status: 'temporary_failure', reason: 'falha simulada' },
      },
    ]);
  });

  it('should not be able to deliver when the channel is not configured', async () => {
    sendDirectNotification = new SendDirectNotification(contacts, []);

    const { deliveries } = await sendDirectNotification.execute({
      userId: 'u1',
      text: 'Oi',
    });

    expect(deliveries[0]?.result).toEqual({
      status: 'permanent_failure',
      reason: 'canal não configurado',
    });
  });

  it('should not be able to send to an unknown user', async () => {
    await expect(
      sendDirectNotification.execute({ userId: 'nao-existe', text: 'Oi' }),
    ).rejects.toBeInstanceOf(RecipientNotFound);
  });

  it('should not be able to send to a user without linked channels', async () => {
    contacts.contacts.set('u2', []);

    await expect(
      sendDirectNotification.execute({ userId: 'u2', text: 'Oi' }),
    ).rejects.toBeInstanceOf(RecipientHasNoChannel);
  });

  it('should not be able to send an empty text', async () => {
    await expect(
      sendDirectNotification.execute({ userId: 'u1', text: '   ' }),
    ).rejects.toBeInstanceOf(InvalidNotificationText);
    expect(telegram.sent).toHaveLength(0);
  });
});

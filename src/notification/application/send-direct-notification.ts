import type { UserContactDirectory } from '../../shared/application/ports/user-contact-directory.js';
import type { ChannelKind } from '../../shared/domain/index.js';
import type { DeliveryResult } from '../domain/delivery-result.js';
import { RecipientHasNoChannel, RecipientNotFound } from '../domain/errors.js';
import { NotificationText } from '../domain/notification-text.js';
import type { NotificationChannel } from './ports/notification-channel.js';

type SendDirectNotificationRequest = { userId: string; text: string };

export type Delivery = { channel: ChannelKind; result: DeliveryResult };
type SendDirectNotificationResponse = { deliveries: Delivery[] };

export class SendDirectNotification {
  constructor(
    private readonly contacts: UserContactDirectory,
    private readonly channels: readonly NotificationChannel[],
  ) {}

  async execute(
    props: SendDirectNotificationRequest,
  ): Promise<SendDirectNotificationResponse> {
    const text = NotificationText.of(props.text);

    const contacts = await this.contacts.findContacts(props.userId);
    if (!contacts) throw new RecipientNotFound();
    if (contacts.length === 0) throw new RecipientHasNoChannel();

    const deliveries = await Promise.all(
      contacts.map(async (contact): Promise<Delivery> => {
        const channel = this.channels.find((c) => c.kind === contact.channel);
        const result: DeliveryResult = channel
          ? await channel.send({ to: contact.address, text: text.value })
          : { status: 'permanent_failure', reason: 'canal não configurado' };
        return { channel: contact.channel, result };
      }),
    );

    return { deliveries };
  }
}

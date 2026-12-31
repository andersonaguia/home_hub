import type { ChannelKind } from '../../domain/channel-kind.js';

export interface UserContact {
  readonly channel: ChannelKind;
  readonly address: string;
}

export abstract class UserContactDirectory {
  abstract findContacts(userId: string): Promise<UserContact[] | null>;
}

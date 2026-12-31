import { AggregateRoot, type ChannelKind } from '../../shared/domain/index.js';
import { InvalidUserName } from './errors/index.js';

export const userRoles = ['admin', 'member'] as const;
export type UserRole = (typeof userRoles)[number];

export interface UserChannel {
  readonly kind: ChannelKind;
  readonly address: string;
  readonly linkedAt: Date;
}

interface UserProps {
  name: string;
  role: UserRole;
  enabled: boolean;
  channels: UserChannel[];
  createdAt: Date;
}

const MAX_NAME_LENGTH = 80;

export class User extends AggregateRoot {
  private constructor(
    id: string,
    private readonly props: UserProps,
  ) {
    super(id);
  }

  static create(input: {
    id: string;
    name: string;
    role: UserRole;
    now: Date;
  }): User {
    const name = input.name.trim();
    if (name.length === 0 || name.length > MAX_NAME_LENGTH) {
      throw new InvalidUserName();
    }

    const user = new User(input.id, {
      name,
      role: input.role,
      enabled: true,
      channels: [],
      createdAt: input.now,
    });
    user.record({
      name: 'user.created',
      aggregateId: user.id,
      occurredAt: input.now,
    });
    return user;
  }

  static restore(id: string, props: UserProps): User {
    return new User(id, { ...props, channels: [...props.channels] });
  }

  get name(): string {
    return this.props.name;
  }

  get role(): UserRole {
    return this.props.role;
  }

  get enabled(): boolean {
    return this.props.enabled;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get channels(): readonly UserChannel[] {
    return this.props.channels;
  }

  hasChannel(kind: ChannelKind, address: string): boolean {
    return this.props.channels.some(
      (channel) => channel.kind === kind && channel.address === address,
    );
  }

  linkChannel(kind: ChannelKind, address: string, now: Date): void {
    if (this.hasChannel(kind, address)) return;

    this.props.channels.push({ kind, address, linkedAt: now });
    this.record({
      name: 'user.channel_linked',
      aggregateId: this.id,
      occurredAt: now,
    });
  }
}

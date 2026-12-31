import { Entity, type ChannelKind } from '../../shared/domain/index.js';

interface LinkRequestProps {
  code: string;
  channel: ChannelKind;
  address: string;
  senderName: string;
  expiresAt: Date;
}

const TTL_MS = 15 * 60 * 1000;

export class LinkRequest extends Entity {
  private constructor(
    id: string,
    private readonly props: LinkRequestProps,
  ) {
    super(id);
  }

  static create(input: {
    id: string;
    code: string;
    channel: ChannelKind;
    address: string;
    senderName: string;
    now: Date;
  }): LinkRequest {
    return new LinkRequest(input.id, {
      code: LinkRequest.normalizeCode(input.code),
      channel: input.channel,
      address: input.address,
      senderName: input.senderName,
      expiresAt: new Date(input.now.getTime() + TTL_MS),
    });
  }

  static restore(id: string, props: LinkRequestProps): LinkRequest {
    return new LinkRequest(id, { ...props });
  }

  static normalizeCode(code: string): string {
    return code.trim().toUpperCase();
  }

  get code(): string {
    return this.props.code;
  }

  get channel(): ChannelKind {
    return this.props.channel;
  }

  get address(): string {
    return this.props.address;
  }

  get senderName(): string {
    return this.props.senderName;
  }

  get expiresAt(): Date {
    return this.props.expiresAt;
  }

  isExpired(now: Date): boolean {
    return now.getTime() >= this.props.expiresAt.getTime();
  }
}

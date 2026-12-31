import type { Clock } from '../../shared/application/ports/clock.js';
import type { IdGenerator } from '../../shared/application/ports/id-generator.js';
import type { ChannelKind } from '../../shared/domain/index.js';
import { LinkRequest } from '../domain/link-request.js';
import type { LinkCodeGenerator } from './ports/link-code-generator.js';
import type { LinkRequestsRepository } from './ports/link-requests-repository.js';
import type { UsersRepository } from './ports/users-repository.js';

type RequestChannelLinkRequest = {
  channel: ChannelKind;
  address: string;
  senderName: string;
};

type RequestChannelLinkResponse =
  | { status: 'already_linked'; userName: string }
  | { status: 'pending'; code: string; expiresAt: Date };

export class RequestChannelLink {
  constructor(
    private readonly users: UsersRepository,
    private readonly linkRequests: LinkRequestsRepository,
    private readonly codes: LinkCodeGenerator,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(
    props: RequestChannelLinkRequest,
  ): Promise<RequestChannelLinkResponse> {
    const owner = await this.users.findByChannel(props.channel, props.address);
    if (owner) return { status: 'already_linked', userName: owner.name };

    const request = LinkRequest.create({
      id: this.ids.next(),
      code: this.codes.next(),
      channel: props.channel,
      address: props.address,
      senderName: props.senderName,
      now: this.clock.now(),
    });

    await this.linkRequests.deleteByAddress(props.channel, props.address);
    await this.linkRequests.save(request);

    return {
      status: 'pending',
      code: request.code,
      expiresAt: request.expiresAt,
    };
  }
}

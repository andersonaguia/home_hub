import type { Clock } from '../../shared/application/ports/clock.js';
import {
  ChannelAlreadyLinked,
  LinkCodeInvalid,
  UserNotFound,
} from '../domain/errors/index.js';
import { LinkRequest } from '../domain/link-request.js';
import type { User } from '../domain/user.js';
import type { LinkRequestsRepository } from './ports/link-requests-repository.js';
import type { UsersRepository } from './ports/users-repository.js';

type ConfirmChannelLinkRequest = { userId: string; code: string };
type ConfirmChannelLinkResponse = { user: User };

export class ConfirmChannelLink {
  constructor(
    private readonly users: UsersRepository,
    private readonly linkRequests: LinkRequestsRepository,
    private readonly clock: Clock,
  ) {}

  async execute(
    props: ConfirmChannelLinkRequest,
  ): Promise<ConfirmChannelLinkResponse> {
    const user = await this.users.findById(props.userId);
    if (!user) throw new UserNotFound();

    const request = await this.linkRequests.findByCode(
      LinkRequest.normalizeCode(props.code),
    );
    if (!request) throw new LinkCodeInvalid();

    const now = this.clock.now();
    if (request.isExpired(now)) {
      await this.linkRequests.deleteById(request.id);
      throw new LinkCodeInvalid();
    }

    const owner = await this.users.findByChannel(
      request.channel,
      request.address,
    );
    if (owner && owner.id !== user.id) throw new ChannelAlreadyLinked();

    user.linkChannel(request.channel, request.address, now);
    await this.users.save(user);
    await this.linkRequests.deleteById(request.id);

    return { user };
  }
}

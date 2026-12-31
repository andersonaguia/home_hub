import type { ChannelKind } from '../../shared/domain/index.js';
import { LinkRequestsRepository } from '../application/ports/link-requests-repository.js';
import type { LinkRequest } from '../domain/link-request.js';

export class InMemoryLinkRequestsRepository extends LinkRequestsRepository {
  linkRequests: LinkRequest[] = [];

  async save(request: LinkRequest): Promise<void> {
    this.linkRequests = this.linkRequests.filter((r) => r.id !== request.id);
    this.linkRequests.push(request);
  }

  async findByCode(code: string): Promise<LinkRequest | null> {
    return this.linkRequests.find((r) => r.code === code) ?? null;
  }

  async deleteById(id: string): Promise<void> {
    this.linkRequests = this.linkRequests.filter((r) => r.id !== id);
  }

  async deleteByAddress(kind: ChannelKind, address: string): Promise<void> {
    this.linkRequests = this.linkRequests.filter(
      (r) => !(r.channel === kind && r.address === address),
    );
  }
}

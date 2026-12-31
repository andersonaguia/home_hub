import type { ChannelKind } from '../../../shared/domain/index.js';
import type { LinkRequest } from '../../domain/link-request.js';

export abstract class LinkRequestsRepository {
  abstract save(request: LinkRequest): Promise<void>;
  abstract findByCode(code: string): Promise<LinkRequest | null>;
  abstract deleteById(id: string): Promise<void>;
  abstract deleteByAddress(kind: ChannelKind, address: string): Promise<void>;
}

import { and, eq } from 'drizzle-orm';
import type { ChannelKind } from '../../../shared/domain/index.js';
import type { Database } from '../../../shared/infrastructure/database/database.js';
import { LinkRequestsRepository } from '../../application/ports/link-requests-repository.js';
import { LinkRequest } from '../../domain/link-request.js';
import { linkRequests } from './identity.schema.js';

export class DrizzleLinkRequestsRepository extends LinkRequestsRepository {
  constructor(private readonly db: Database) {
    super();
  }

  async save(request: LinkRequest): Promise<void> {
    const row = {
      id: request.id,
      code: request.code,
      channel: request.channel,
      address: request.address,
      senderName: request.senderName,
      expiresAt: request.expiresAt,
    };
    await this.db
      .insert(linkRequests)
      .values(row)
      .onConflictDoUpdate({ target: linkRequests.id, set: row });
  }

  async findByCode(code: string): Promise<LinkRequest | null> {
    const [row] = await this.db
      .select()
      .from(linkRequests)
      .where(eq(linkRequests.code, code));
    if (!row) return null;

    return LinkRequest.restore(row.id, {
      code: row.code,
      channel: row.channel,
      address: row.address,
      senderName: row.senderName,
      expiresAt: row.expiresAt,
    });
  }

  async deleteById(id: string): Promise<void> {
    await this.db.delete(linkRequests).where(eq(linkRequests.id, id));
  }

  async deleteByAddress(kind: ChannelKind, address: string): Promise<void> {
    await this.db
      .delete(linkRequests)
      .where(
        and(eq(linkRequests.channel, kind), eq(linkRequests.address, address)),
      );
  }
}

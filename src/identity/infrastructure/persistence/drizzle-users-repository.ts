import { and, asc, eq, inArray } from 'drizzle-orm';
import type { ChannelKind } from '../../../shared/domain/index.js';
import type { Database } from '../../../shared/infrastructure/database/database.js';
import { UsersRepository } from '../../application/ports/users-repository.js';
import { User } from '../../domain/user.js';
import { userChannels, users } from './identity.schema.js';

type UserRow = typeof users.$inferSelect;
type ChannelRow = typeof userChannels.$inferSelect;

export class DrizzleUsersRepository extends UsersRepository {
  constructor(private readonly db: Database) {
    super();
  }

  async save(user: User): Promise<void> {
    await this.db.transaction(async (tx) => {
      const row = {
        id: user.id,
        name: user.name,
        role: user.role,
        enabled: user.enabled,
        createdAt: user.createdAt,
      };
      await tx
        .insert(users)
        .values(row)
        .onConflictDoUpdate({
          target: users.id,
          set: { name: row.name, role: row.role, enabled: row.enabled },
        });

      await tx.delete(userChannels).where(eq(userChannels.userId, user.id));
      if (user.channels.length > 0) {
        await tx.insert(userChannels).values(
          user.channels.map((channel) => ({
            userId: user.id,
            channel: channel.kind,
            address: channel.address,
            linkedAt: channel.linkedAt,
          })),
        );
      }
    });
  }

  async findById(id: string): Promise<User | null> {
    const [row] = await this.db.select().from(users).where(eq(users.id, id));
    if (!row) return null;
    const [user] = await this.withChannels([row]);
    return user ?? null;
  }

  async findByChannel(
    kind: ChannelKind,
    address: string,
  ): Promise<User | null> {
    const [link] = await this.db
      .select({ userId: userChannels.userId })
      .from(userChannels)
      .where(
        and(eq(userChannels.channel, kind), eq(userChannels.address, address)),
      );
    return link ? this.findById(link.userId) : null;
  }

  async list(): Promise<User[]> {
    const rows = await this.db
      .select()
      .from(users)
      .orderBy(asc(users.createdAt), asc(users.id));
    return this.withChannels(rows);
  }

  private async withChannels(rows: UserRow[]): Promise<User[]> {
    if (rows.length === 0) return [];

    const channelRows = await this.db
      .select()
      .from(userChannels)
      .where(
        inArray(
          userChannels.userId,
          rows.map((row) => row.id),
        ),
      )
      .orderBy(asc(userChannels.linkedAt));

    return rows.map((row) =>
      toDomain(
        row,
        channelRows.filter((channel) => channel.userId === row.id),
      ),
    );
  }
}

function toDomain(row: UserRow, channelRows: ChannelRow[]): User {
  return User.restore(row.id, {
    name: row.name,
    role: row.role,
    enabled: row.enabled,
    createdAt: row.createdAt,
    channels: channelRows.map((channel) => ({
      kind: channel.channel,
      address: channel.address,
      linkedAt: channel.linkedAt,
    })),
  });
}

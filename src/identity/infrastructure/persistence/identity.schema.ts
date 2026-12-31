import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  role: text('role', { enum: ['admin', 'member'] }).notNull(),
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
});

export const userChannels = sqliteTable(
  'user_channels',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    channel: text('channel', { enum: ['telegram'] }).notNull(),
    address: text('address').notNull(),
    linkedAt: integer('linked_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.channel, table.address] }),
    uniqueIndex('user_channels_channel_address_unique').on(
      table.channel,
      table.address,
    ),
  ],
);

export const linkRequests = sqliteTable(
  'link_requests',
  {
    id: text('id').primaryKey(),
    code: text('code').notNull(),
    channel: text('channel', { enum: ['telegram'] }).notNull(),
    address: text('address').notNull(),
    senderName: text('sender_name').notNull(),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [
    uniqueIndex('link_requests_code_unique').on(table.code),
    index('link_requests_channel_address_idx').on(table.channel, table.address),
  ],
);

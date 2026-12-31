import {
  createTestDatabase,
  type TestDatabase,
} from '../../../shared/testing/create-test-database.js';
import { describeLinkRequestsRepositoryContract } from '../../testing/link-requests-repository.contract.js';
import { describeUsersRepositoryContract } from '../../testing/users-repository.contract.js';
import { DrizzleLinkRequestsRepository } from './drizzle-link-requests-repository.js';
import { DrizzleUsersRepository } from './drizzle-users-repository.js';
import { userChannels } from './identity.schema.js';

let database: TestDatabase | undefined;

async function freshDatabase(): Promise<TestDatabase> {
  database?.destroy();
  database = await createTestDatabase();
  return database;
}

afterAll(() => {
  database?.destroy();
});

describeUsersRepositoryContract(
  'DrizzleUsersRepository',
  async () => new DrizzleUsersRepository((await freshDatabase()).db),
);

describeLinkRequestsRepositoryContract(
  'DrizzleLinkRequestsRepository',
  async () => new DrizzleLinkRequestsRepository((await freshDatabase()).db),
);

describe('Identity Schema Constraints', () => {
  it('should not be able to link the same channel account to two users', async () => {
    const { db, client } = await freshDatabase();
    await client.execute(
      "INSERT INTO users (id, name, role, enabled, created_at) VALUES ('u1','A','member',1,0), ('u2','B','member',1,0)",
    );
    const link = (userId: string) =>
      db.insert(userChannels).values({
        userId,
        channel: 'telegram',
        address: '1001',
        linkedAt: new Date(0),
      });

    await link('u1');

    await expect(link('u2')).rejects.toThrow();
  });
});

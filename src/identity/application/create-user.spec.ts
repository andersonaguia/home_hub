import { FakeClock } from '../../shared/testing/fake-clock.js';
import { SequentialIdGenerator } from '../../shared/testing/sequential-id-generator.js';
import { InvalidUserName } from '../domain/errors/index.js';
import { InMemoryUsersRepository } from '../testing/in-memory-users-repository.js';
import { CreateUser } from './create-user.js';

describe('Create User', () => {
  let users: InMemoryUsersRepository;
  let createUser: CreateUser;
  const now = new Date('2026-12-31T12:00:00Z');

  beforeEach(() => {
    users = new InMemoryUsersRepository();
    createUser = new CreateUser(
      users,
      new SequentialIdGenerator('user'),
      new FakeClock(now),
    );
  });

  it('should be able to create a user', async () => {
    const { user } = await createUser.execute({ name: 'Maria', role: 'admin' });

    expect(user.id).toBe('user-1');
    expect(users.users).toHaveLength(1);
    expect(users.users[0]).toMatchObject({
      id: 'user-1',
      name: 'Maria',
      role: 'admin',
      enabled: true,
      createdAt: now,
    });
  });

  it('should not be able to create a user with an invalid name', async () => {
    await expect(
      createUser.execute({ name: '   ', role: 'member' }),
    ).rejects.toBeInstanceOf(InvalidUserName);
    expect(users.users).toHaveLength(0);
  });
});

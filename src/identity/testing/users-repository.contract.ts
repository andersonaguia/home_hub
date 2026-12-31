import type { UsersRepository } from '../application/ports/users-repository.js';
import { User } from '../domain/user.js';

const at = (seconds: number) =>
  new Date(Date.UTC(2026, 11, 31, 12, 0, seconds));

const newUser = (id: string, name: string, second = 0) =>
  User.create({ id, name, role: 'member', now: at(second) });

export function describeUsersRepositoryContract(
  name: string,
  createRepository: () => UsersRepository | Promise<UsersRepository>,
): void {
  describe(`Users Repository Contract: ${name}`, () => {
    let repository: UsersRepository;

    beforeEach(async () => {
      repository = await createRepository();
    });

    it('should not be able to find a user that does not exist', async () => {
      expect(await repository.findById('nao-existe')).toBeNull();
      expect(await repository.findByChannel('telegram', '999')).toBeNull();
    });

    it('should be able to save and find a user with its channels', async () => {
      const user = newUser('u1', 'Maria');
      user.linkChannel('telegram', '1001', at(5));
      await repository.save(user);

      const found = await repository.findById('u1');

      expect(found).not.toBeNull();
      expect(found?.name).toBe('Maria');
      expect(found?.role).toBe('member');
      expect(found?.enabled).toBe(true);
      expect(found?.createdAt).toEqual(at(0));
      expect(found?.channels).toEqual([
        { kind: 'telegram', address: '1001', linkedAt: at(5) },
      ]);
    });

    it('should be able to update a saved user, including new channels', async () => {
      const user = newUser('u1', 'Maria');
      await repository.save(user);

      user.linkChannel('telegram', '1001', at(5));
      user.linkChannel('telegram', '1002', at(6));
      await repository.save(user);

      const found = await repository.findById('u1');
      expect(found?.channels.map((c) => c.address)).toEqual(['1001', '1002']);
      expect(await repository.list()).toHaveLength(1);
    });

    it('should be able to find a user by channel', async () => {
      const maria = newUser('u1', 'Maria');
      maria.linkChannel('telegram', '1001', at(5));
      await repository.save(maria);
      await repository.save(newUser('u2', 'João', 1));

      expect((await repository.findByChannel('telegram', '1001'))?.id).toBe(
        'u1',
      );
      expect(await repository.findByChannel('telegram', '2002')).toBeNull();
    });

    it('should be able to list users from oldest to newest', async () => {
      await repository.save(newUser('u2', 'João', 2));
      await repository.save(newUser('u1', 'Maria', 1));

      const users = await repository.list();

      expect(users.map((u) => u.name)).toEqual(['Maria', 'João']);
    });

    it('should not be able to change saved data by mutating a returned user', async () => {
      await repository.save(newUser('u1', 'Maria'));

      const found = await repository.findById('u1');
      found?.linkChannel('telegram', '1001', at(9));

      expect((await repository.findById('u1'))?.channels).toEqual([]);
    });
  });
}

import type { ChannelKind } from '../../shared/domain/index.js';
import { UsersRepository } from '../application/ports/users-repository.js';
import { User } from '../domain/user.js';

export class InMemoryUsersRepository extends UsersRepository {
  users: User[] = [];

  async save(user: User): Promise<void> {
    const copy = clone(user);
    const index = this.users.findIndex((existing) => existing.id === user.id);
    if (index >= 0) this.users[index] = copy;
    else this.users.push(copy);
  }

  async findById(id: string): Promise<User | null> {
    const user = this.users.find((existing) => existing.id === id);
    return user ? clone(user) : null;
  }

  async findByChannel(
    kind: ChannelKind,
    address: string,
  ): Promise<User | null> {
    const user = this.users.find((existing) =>
      existing.hasChannel(kind, address),
    );
    return user ? clone(user) : null;
  }

  async list(): Promise<User[]> {
    return this.users
      .map(clone)
      .sort(
        (a, b) =>
          a.createdAt.getTime() - b.createdAt.getTime() ||
          a.id.localeCompare(b.id),
      );
  }
}

function clone(user: User): User {
  return User.restore(user.id, {
    name: user.name,
    role: user.role,
    enabled: user.enabled,
    channels: [...user.channels],
    createdAt: user.createdAt,
  });
}

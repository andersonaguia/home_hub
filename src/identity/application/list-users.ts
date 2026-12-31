import type { User } from '../domain/user.js';
import type { UsersRepository } from './ports/users-repository.js';

type ListUsersResponse = { users: User[] };

export class ListUsers {
  constructor(private readonly users: UsersRepository) {}

  async execute(): Promise<ListUsersResponse> {
    return { users: await this.users.list() };
  }
}

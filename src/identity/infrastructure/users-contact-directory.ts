import {
  UserContactDirectory,
  type UserContact,
} from '../../shared/application/ports/user-contact-directory.js';
import type { UsersRepository } from '../application/ports/users-repository.js';

export class UsersContactDirectory extends UserContactDirectory {
  constructor(private readonly users: UsersRepository) {
    super();
  }

  async findContacts(userId: string): Promise<UserContact[] | null> {
    const user = await this.users.findById(userId);
    if (!user || !user.enabled) return null;

    return user.channels.map((channel) => ({
      channel: channel.kind,
      address: channel.address,
    }));
  }
}

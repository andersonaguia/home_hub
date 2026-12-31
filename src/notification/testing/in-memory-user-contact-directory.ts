import {
  UserContactDirectory,
  type UserContact,
} from '../../shared/application/ports/user-contact-directory.js';

export class InMemoryUserContactDirectory extends UserContactDirectory {
  readonly contacts = new Map<string, UserContact[]>();

  async findContacts(userId: string): Promise<UserContact[] | null> {
    return this.contacts.get(userId) ?? null;
  }
}

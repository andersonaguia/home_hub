import type { ChannelKind } from '../../../shared/domain/index.js';
import type { User } from '../../domain/user.js';

export abstract class UsersRepository {
  abstract save(user: User): Promise<void>;
  abstract findById(id: string): Promise<User | null>;
  abstract findByChannel(
    kind: ChannelKind,
    address: string,
  ): Promise<User | null>;
  abstract list(): Promise<User[]>;
}

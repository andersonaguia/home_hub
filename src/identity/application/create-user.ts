import type { Clock } from '../../shared/application/ports/clock.js';
import type { IdGenerator } from '../../shared/application/ports/id-generator.js';
import { User, type UserRole } from '../domain/user.js';
import type { UsersRepository } from './ports/users-repository.js';

type CreateUserRequest = { name: string; role: UserRole };
type CreateUserResponse = { user: User };

export class CreateUser {
  constructor(
    private readonly users: UsersRepository,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(props: CreateUserRequest): Promise<CreateUserResponse> {
    const user = User.create({
      id: this.ids.next(),
      name: props.name,
      role: props.role,
      now: this.clock.now(),
    });
    await this.users.save(user);
    return { user };
  }
}

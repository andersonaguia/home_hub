import { Module } from '@nestjs/common';
import { ChatCommands } from '../shared/application/ports/chat-commands.js';
import { Clock } from '../shared/application/ports/clock.js';
import { IdGenerator } from '../shared/application/ports/id-generator.js';
import { UserContactDirectory } from '../shared/application/ports/user-contact-directory.js';
import {
  DATABASE,
  type Database,
} from '../shared/infrastructure/database/database.js';
import { ConfirmChannelLink } from './application/confirm-channel-link.js';
import { CreateUser } from './application/create-user.js';
import { ListUsers } from './application/list-users.js';
import { LinkCodeGenerator } from './application/ports/link-code-generator.js';
import { LinkRequestsRepository } from './application/ports/link-requests-repository.js';
import { UsersRepository } from './application/ports/users-repository.js';
import { RequestChannelLink } from './application/request-channel-link.js';
import { DrizzleLinkRequestsRepository } from './infrastructure/persistence/drizzle-link-requests-repository.js';
import { DrizzleUsersRepository } from './infrastructure/persistence/drizzle-users-repository.js';
import { RandomLinkCodeGenerator } from './infrastructure/random-link-code-generator.js';
import { UsersContactDirectory } from './infrastructure/users-contact-directory.js';
import { StartCommand } from './presentation/start-command.js';
import { UsersController } from './presentation/users.controller.js';

@Module({
  controllers: [UsersController],
  providers: [
    {
      provide: UsersRepository,
      useFactory: (db: Database) => new DrizzleUsersRepository(db),
      inject: [DATABASE],
    },
    {
      provide: LinkRequestsRepository,
      useFactory: (db: Database) => new DrizzleLinkRequestsRepository(db),
      inject: [DATABASE],
    },
    { provide: LinkCodeGenerator, useClass: RandomLinkCodeGenerator },
    {
      provide: UserContactDirectory,
      useFactory: (users: UsersRepository) => new UsersContactDirectory(users),
      inject: [UsersRepository],
    },
    {
      provide: CreateUser,
      useFactory: (users: UsersRepository, ids: IdGenerator, clock: Clock) =>
        new CreateUser(users, ids, clock),
      inject: [UsersRepository, IdGenerator, Clock],
    },
    {
      provide: ListUsers,
      useFactory: (users: UsersRepository) => new ListUsers(users),
      inject: [UsersRepository],
    },
    {
      provide: RequestChannelLink,
      useFactory: (
        users: UsersRepository,
        linkRequests: LinkRequestsRepository,
        codes: LinkCodeGenerator,
        ids: IdGenerator,
        clock: Clock,
      ) => new RequestChannelLink(users, linkRequests, codes, ids, clock),
      inject: [
        UsersRepository,
        LinkRequestsRepository,
        LinkCodeGenerator,
        IdGenerator,
        Clock,
      ],
    },
    {
      provide: ConfirmChannelLink,
      useFactory: (
        users: UsersRepository,
        linkRequests: LinkRequestsRepository,
        clock: Clock,
      ) => new ConfirmChannelLink(users, linkRequests, clock),
      inject: [UsersRepository, LinkRequestsRepository, Clock],
    },
    {
      provide: StartCommand,
      useFactory: (
        chatCommands: ChatCommands,
        requestChannelLink: RequestChannelLink,
      ) => new StartCommand(chatCommands, requestChannelLink),
      inject: [ChatCommands, RequestChannelLink],
    },
  ],
  exports: [UserContactDirectory],
})
export class IdentityModule {}

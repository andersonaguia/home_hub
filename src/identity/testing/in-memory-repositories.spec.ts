import { InMemoryLinkRequestsRepository } from './in-memory-link-requests-repository.js';
import { InMemoryUsersRepository } from './in-memory-users-repository.js';
import { describeLinkRequestsRepositoryContract } from './link-requests-repository.contract.js';
import { describeUsersRepositoryContract } from './users-repository.contract.js';

describeUsersRepositoryContract(
  'InMemoryUsersRepository',
  () => new InMemoryUsersRepository(),
);

describeLinkRequestsRepositoryContract(
  'InMemoryLinkRequestsRepository',
  () => new InMemoryLinkRequestsRepository(),
);

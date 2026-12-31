import { FakeClock } from '../../shared/testing/fake-clock.js';
import { SequentialIdGenerator } from '../../shared/testing/sequential-id-generator.js';
import {
  ChannelAlreadyLinked,
  LinkCodeInvalid,
  UserNotFound,
} from '../domain/errors/index.js';
import { FixedLinkCodeGenerator } from '../testing/fixed-link-code-generator.js';
import { InMemoryLinkRequestsRepository } from '../testing/in-memory-link-requests-repository.js';
import { InMemoryUsersRepository } from '../testing/in-memory-users-repository.js';
import { ConfirmChannelLink } from './confirm-channel-link.js';
import { CreateUser } from './create-user.js';
import { RequestChannelLink } from './request-channel-link.js';

describe('Channel Link', () => {
  let users: InMemoryUsersRepository;
  let linkRequests: InMemoryLinkRequestsRepository;
  let clock: FakeClock;
  let createUser: CreateUser;
  let requestChannelLink: RequestChannelLink;
  let confirmChannelLink: ConfirmChannelLink;

  const fromTelegram = (address: string) => ({
    channel: 'telegram' as const,
    address,
    senderName: 'Maria',
  });

  beforeEach(() => {
    users = new InMemoryUsersRepository();
    linkRequests = new InMemoryLinkRequestsRepository();
    clock = new FakeClock(new Date('2026-12-31T12:00:00Z'));
    const ids = new SequentialIdGenerator();
    createUser = new CreateUser(users, ids, clock);
    requestChannelLink = new RequestChannelLink(
      users,
      linkRequests,
      new FixedLinkCodeGenerator('AAA111', 'BBB222', 'CCC333'),
      ids,
      clock,
    );
    confirmChannelLink = new ConfirmChannelLink(users, linkRequests, clock);
  });

  describe('Request Channel Link', () => {
    it('should be able to request a link and receive a code', async () => {
      const result = await requestChannelLink.execute(fromTelegram('1001'));

      expect(result).toEqual({
        status: 'pending',
        code: 'AAA111',
        expiresAt: new Date('2026-12-31T12:15:00Z'),
      });
      expect(linkRequests.linkRequests).toHaveLength(1);
      expect(linkRequests.linkRequests[0]).toMatchObject({
        code: 'AAA111',
        address: '1001',
        senderName: 'Maria',
      });
    });

    it('should be able to replace the previous code when the same account asks again', async () => {
      await requestChannelLink.execute(fromTelegram('1001'));
      const second = await requestChannelLink.execute(fromTelegram('1001'));

      expect(second).toMatchObject({ status: 'pending', code: 'BBB222' });
      expect(linkRequests.linkRequests.map((r) => r.code)).toEqual(['BBB222']);
    });

    it('should not be able to get a code for an account that is already linked', async () => {
      const { user } = await createUser.execute({
        name: 'Maria',
        role: 'member',
      });
      const pending = await requestChannelLink.execute(fromTelegram('1001'));
      if (pending.status !== 'pending') expect.unreachable();
      await confirmChannelLink.execute({ userId: user.id, code: pending.code });

      const result = await requestChannelLink.execute(fromTelegram('1001'));

      expect(result).toEqual({ status: 'already_linked', userName: 'Maria' });
      expect(linkRequests.linkRequests).toHaveLength(0);
    });
  });

  describe('Confirm Channel Link', () => {
    it('should be able to link the account to the user', async () => {
      const { user } = await createUser.execute({
        name: 'Maria',
        role: 'member',
      });
      await requestChannelLink.execute(fromTelegram('1001'));
      clock.advance(60_000);

      const result = await confirmChannelLink.execute({
        userId: user.id,
        code: ' aaa111 ',
      });

      expect(result.user.channels).toEqual([
        {
          kind: 'telegram',
          address: '1001',
          linkedAt: new Date('2026-12-31T12:01:00Z'),
        },
      ]);
      expect(users.users[0]?.hasChannel('telegram', '1001')).toBe(true);
      expect(linkRequests.linkRequests).toHaveLength(0);
    });

    it('should not be able to confirm for an unknown user', async () => {
      await requestChannelLink.execute(fromTelegram('1001'));

      await expect(
        confirmChannelLink.execute({ userId: 'nao-existe', code: 'AAA111' }),
      ).rejects.toBeInstanceOf(UserNotFound);
      expect(linkRequests.linkRequests).toHaveLength(1);
    });

    it('should not be able to confirm an unknown code', async () => {
      const { user } = await createUser.execute({
        name: 'Maria',
        role: 'member',
      });

      await expect(
        confirmChannelLink.execute({ userId: user.id, code: 'ZZZ999' }),
      ).rejects.toBeInstanceOf(LinkCodeInvalid);
    });

    it('should not be able to confirm an expired code, and should discard it', async () => {
      const { user } = await createUser.execute({
        name: 'Maria',
        role: 'member',
      });
      await requestChannelLink.execute(fromTelegram('1001'));
      clock.advance(15 * 60_000);

      await expect(
        confirmChannelLink.execute({ userId: user.id, code: 'AAA111' }),
      ).rejects.toBeInstanceOf(LinkCodeInvalid);
      expect(linkRequests.linkRequests).toHaveLength(0);
      expect(users.users[0]?.channels).toEqual([]);
    });

    it('should not be able to reuse a code', async () => {
      const { user } = await createUser.execute({
        name: 'Maria',
        role: 'member',
      });
      await requestChannelLink.execute(fromTelegram('1001'));
      await confirmChannelLink.execute({ userId: user.id, code: 'AAA111' });

      await expect(
        confirmChannelLink.execute({ userId: user.id, code: 'AAA111' }),
      ).rejects.toBeInstanceOf(LinkCodeInvalid);
    });

    it('should not be able to link an account that belongs to another user', async () => {
      const { user: maria } = await createUser.execute({
        name: 'Maria',
        role: 'member',
      });
      const { user: joao } = await createUser.execute({
        name: 'João',
        role: 'member',
      });
      await requestChannelLink.execute(fromTelegram('1001'));
      const linked = await users.findById(maria.id);
      linked?.linkChannel('telegram', '1001', clock.now());
      if (linked) await users.save(linked);

      await expect(
        confirmChannelLink.execute({ userId: joao.id, code: 'AAA111' }),
      ).rejects.toBeInstanceOf(ChannelAlreadyLinked);
      expect((await users.findById(joao.id))?.channels).toEqual([]);
    });
  });
});

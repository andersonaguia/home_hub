import { FakeClock } from '../../shared/testing/fake-clock.js';
import { InMemoryChatCommands } from '../../shared/testing/in-memory-chat-commands.js';
import { SequentialIdGenerator } from '../../shared/testing/sequential-id-generator.js';
import { RequestChannelLink } from '../application/request-channel-link.js';
import { User } from '../domain/user.js';
import { FixedLinkCodeGenerator } from '../testing/fixed-link-code-generator.js';
import { InMemoryLinkRequestsRepository } from '../testing/in-memory-link-requests-repository.js';
import { InMemoryUsersRepository } from '../testing/in-memory-users-repository.js';
import { StartCommand } from './start-command.js';

describe('Start Command', () => {
  let users: InMemoryUsersRepository;
  let linkRequests: InMemoryLinkRequestsRepository;
  let chat: InMemoryChatCommands;
  const now = new Date('2026-12-31T12:00:00Z');

  beforeEach(() => {
    users = new InMemoryUsersRepository();
    linkRequests = new InMemoryLinkRequestsRepository();
    chat = new InMemoryChatCommands();
    new StartCommand(
      chat,
      new RequestChannelLink(
        users,
        linkRequests,
        new FixedLinkCodeGenerator('AAA111'),
        new SequentialIdGenerator(),
        new FakeClock(now),
      ),
    ).onModuleInit();
  });

  it('should be able to reply with the link code', async () => {
    const reply = await chat.send('start', {
      address: '1001',
      senderName: 'Maria',
    });

    expect(reply).toContain('Olá, Maria!');
    expect(reply).toContain('AAA111');
    expect(reply).toContain('15 minutos');
  });

  it('should not be able to get a code for an account that is already linked', async () => {
    const user = User.create({ id: 'u1', name: 'Maria', role: 'member', now });
    user.linkChannel('telegram', '1001', now);
    await users.save(user);

    const reply = await chat.send('start', { address: '1001' });

    expect(reply).toBe('Esta conta já está vinculada ao usuário Maria.');
  });

  it('should be able to get a code for a group, identified by its title', async () => {
    const reply = await chat.send('start', {
      address: '-500',
      isPrivate: false,
      chatTitle: 'Casa',
      senderName: 'Maria',
    });

    expect(reply).toContain('Olá, pessoal do grupo Casa!');
    expect(reply).toContain('O código de vínculo deste grupo é: AAA111');
    expect(linkRequests.linkRequests[0]).toMatchObject({
      address: '-500',
      senderName: 'Casa',
    });
  });

  it('should not be able to get a code for a group that is already linked', async () => {
    const user = User.create({ id: 'u1', name: 'Casa', role: 'member', now });
    user.linkChannel('telegram', '-500', now);
    await users.save(user);

    const reply = await chat.send('start', {
      address: '-500',
      isPrivate: false,
      chatTitle: 'Casa',
    });

    expect(reply).toBe('Este grupo já está vinculado ao usuário Casa.');
  });
});

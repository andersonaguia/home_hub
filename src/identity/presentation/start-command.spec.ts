import { FakeClock } from '../../shared/testing/fake-clock.js';
import { InMemoryChatCommands } from '../../shared/testing/in-memory-chat-commands.js';
import { SequentialIdGenerator } from '../../shared/testing/sequential-id-generator.js';
import { RequestChannelLink } from '../application/request-channel-link.js';
import { User } from '../domain/user.js';
import { FixedLinkCodeGenerator } from '../testing/fixed-link-code-generator.js';
import { InMemoryLinkRequestsRepository } from '../testing/in-memory-link-requests-repository.js';
import { InMemoryUsersRepository } from '../testing/in-memory-users-repository.js';
import { StartCommand } from './start-command.js';

describe('Comando /start', () => {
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

  it('responde com o código de vínculo', async () => {
    const reply = await chat.send('start', {
      address: '1001',
      senderName: 'Maria',
    });

    expect(reply).toContain('Olá, Maria!');
    expect(reply).toContain('AAA111');
    expect(reply).toContain('15 minutos');
  });

  it('avisa quando a conta já está vinculada', async () => {
    const user = User.create({ id: 'u1', name: 'Maria', role: 'member', now });
    user.linkChannel('telegram', '1001', now);
    await users.save(user);

    const reply = await chat.send('start', { address: '1001' });

    expect(reply).toBe('Esta conta já está vinculada ao usuário Maria.');
  });

  it('não emite código em grupos', async () => {
    const reply = await chat.send('start', {
      address: '-500',
      isPrivate: false,
    });

    expect(reply).toContain('conversa privada');
    expect(linkRequests.linkRequests).toHaveLength(0);
  });
});

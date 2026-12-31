import { InvalidUserName } from './errors/index.js';
import { User } from './user.js';

const now = new Date('2026-12-31T12:00:00Z');
const create = (name = 'Maria') =>
  User.create({ id: 'u1', name, role: 'member', now });

describe('User', () => {
  it('nasce ativo, sem canais, e registra o evento de criação', () => {
    const user = create('  Maria  ');

    expect(user.name).toBe('Maria');
    expect(user.enabled).toBe(true);
    expect(user.channels).toEqual([]);
    expect(user.pullDomainEvents().map((e) => e.name)).toEqual([
      'user.created',
    ]);
  });

  it.each(['', '   ', 'x'.repeat(81)])('rejeita o nome %j', (name) => {
    expect(() => create(name)).toThrow(InvalidUserName);
  });

  it('vincula um canal e registra o evento', () => {
    const user = create();
    user.pullDomainEvents();

    user.linkChannel('telegram', '1001', now);

    expect(user.channels).toEqual([
      { kind: 'telegram', address: '1001', linkedAt: now },
    ]);
    expect(user.hasChannel('telegram', '1001')).toBe(true);
    expect(user.pullDomainEvents().map((e) => e.name)).toEqual([
      'user.channel_linked',
    ]);
  });

  it('vincular o mesmo canal de novo não tem efeito', () => {
    const user = create();
    user.linkChannel('telegram', '1001', now);
    user.pullDomainEvents();

    user.linkChannel('telegram', '1001', new Date(now.getTime() + 1000));

    expect(user.channels).toHaveLength(1);
    expect(user.channels[0]?.linkedAt).toEqual(now);
    expect(user.pullDomainEvents()).toEqual([]);
  });

  it('restaurar não gera eventos', () => {
    const user = User.restore('u1', {
      name: 'Maria',
      role: 'admin',
      enabled: false,
      channels: [],
      createdAt: now,
    });

    expect(user.role).toBe('admin');
    expect(user.enabled).toBe(false);
    expect(user.pullDomainEvents()).toEqual([]);
  });
});

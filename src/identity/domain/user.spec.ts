import { InvalidUserName } from './errors/index.js';
import { User } from './user.js';

const now = new Date('2026-12-31T12:00:00Z');
const create = (name = 'Maria') =>
  User.create({ id: 'u1', name, role: 'member', now });

describe('User', () => {
  it('should be able to create an enabled user without channels and record the event', () => {
    const user = create('  Maria  ');

    expect(user.name).toBe('Maria');
    expect(user.enabled).toBe(true);
    expect(user.channels).toEqual([]);
    expect(user.pullDomainEvents().map((e) => e.name)).toEqual([
      'user.created',
    ]);
  });

  it.each(['', '   ', 'x'.repeat(81)])(
    'should not be able to create a user with the name %j',
    (name) => {
      expect(() => create(name)).toThrow(InvalidUserName);
    },
  );

  it('should be able to link a channel and record the event', () => {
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

  it('should not be able to link the same channel twice', () => {
    const user = create();
    user.linkChannel('telegram', '1001', now);
    user.pullDomainEvents();

    user.linkChannel('telegram', '1001', new Date(now.getTime() + 1000));

    expect(user.channels).toHaveLength(1);
    expect(user.channels[0]?.linkedAt).toEqual(now);
    expect(user.pullDomainEvents()).toEqual([]);
  });

  it('should be able to restore a user without recording events', () => {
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

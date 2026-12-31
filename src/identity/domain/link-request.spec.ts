import { LinkRequest } from './link-request.js';

const now = new Date('2026-12-31T12:00:00Z');
const minutes = (n: number) => new Date(now.getTime() + n * 60_000);

describe('Link Request', () => {
  const request = LinkRequest.create({
    id: 'r1',
    code: ' k7p2qx ',
    channel: 'telegram',
    address: '1001',
    senderName: 'Maria',
    now,
  });

  it('should be able to normalize the code', () => {
    expect(request.code).toBe('K7P2QX');
  });

  it('should be able to expire after 15 minutes', () => {
    expect(request.expiresAt).toEqual(minutes(15));
    expect(request.isExpired(minutes(14))).toBe(false);
    expect(request.isExpired(minutes(15))).toBe(true);
    expect(request.isExpired(minutes(16))).toBe(true);
  });
});

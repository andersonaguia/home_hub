import request from 'supertest';
import {
  adminAuth,
  createTestApp,
  type TestApp,
} from '../../support/create-test-app.js';
import {
  createUser,
  linkTelegram,
  startAndReadCode,
} from '../../support/identity.js';

describe('Send Direct Notification (e2e)', () => {
  let test: TestApp;
  const send = () =>
    request(test.app.getHttpServer()).post('/v1/notifications');

  beforeEach(async () => {
    test = await createTestApp();
  });

  afterEach(async () => {
    await test.close();
  });

  it('should be able to send a message to a linked user', async () => {
    const user = await createUser(test);
    await linkTelegram(test, user.id, '1001');

    const response = await send()
      .set(adminAuth)
      .send({ userId: user.id, text: '  Campainha tocou  ' })
      .expect(200);

    expect(test.telegram.sent).toEqual([
      { to: '1001', text: 'Campainha tocou' },
    ]);
    expect(response.body).toEqual({
      deliveries: [
        {
          channel: 'telegram',
          status: 'delivered',
          providerMessageId: 'msg-1',
        },
      ],
    });
  });

  it('should be able to send a message to a linked group', async () => {
    const casa = await createUser(test, 'Casa');
    await linkTelegram(test, casa.id, '-500', { title: 'Casa' });

    await send()
      .set(adminAuth)
      .send({ userId: casa.id, text: 'Campainha tocou' })
      .expect(200);

    expect(test.telegram.sent).toEqual([
      { to: '-500', text: 'Campainha tocou' },
    ]);
  });

  it('should not be able to reach a chat that was never confirmed', async () => {
    const user = await createUser(test);
    await linkTelegram(test, user.id, '1001');
    await startAndReadCode(test, '6666');

    await send()
      .set(adminAuth)
      .send({ userId: user.id, text: 'Só para a Maria' })
      .expect(200);

    expect(test.telegram.sent.map((m) => m.to)).toEqual(['1001']);
  });

  it('should not be able to send without the admin token', async () => {
    const body = { userId: 'u1', text: 'Oi' };

    await send().send(body).expect(401);
    await send()
      .set('Authorization', 'Bearer token-errado')
      .send(body)
      .expect(401);
  });

  it('should not be able to send an invalid body', async () => {
    const response = await send()
      .set(adminAuth)
      .send({ userId: 'u1', text: '   ' })
      .expect(400);

    expect((response.body.message as string[]).join(' ')).toContain('text');
    expect(test.telegram.sent).toHaveLength(0);
  });

  it('should not be able to send to an unknown user', async () => {
    const response = await send()
      .set(adminAuth)
      .send({ userId: 'nao-existe', text: 'Oi' })
      .expect(404);

    expect(response.body.code).toBe('NOTIFICATION_RECIPIENT_NOT_FOUND');
  });

  it('should not be able to send to a user without a linked channel', async () => {
    const user = await createUser(test);

    const response = await send()
      .set(adminAuth)
      .send({ userId: user.id, text: 'Oi' })
      .expect(422);

    expect(response.body.code).toBe('NOTIFICATION_RECIPIENT_HAS_NO_CHANNEL');
  });

  it('should not be able to get a success when no channel delivers', async () => {
    const user = await createUser(test);
    await linkTelegram(test, user.id, '1001');
    test.telegram.failWith('temporary_failure');

    const response = await send()
      .set(adminAuth)
      .send({ userId: user.id, text: 'Oi' })
      .expect(502);

    expect(response.body).toEqual({
      deliveries: [
        {
          channel: 'telegram',
          status: 'temporary_failure',
          reason: 'falha simulada',
        },
      ],
    });
  });
});

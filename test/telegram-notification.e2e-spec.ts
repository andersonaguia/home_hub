import request from 'supertest';
import type { UserResponse } from '../src/identity/presentation/users.schema.js';
import {
  adminAuth,
  createTestApp,
  type TestApp,
} from './support/create-test-app.js';

describe('Vínculo com o Telegram e notificação direta (e2e)', () => {
  let test: TestApp;
  const http = () => request(test.app.getHttpServer());

  beforeEach(async () => {
    test = await createTestApp();
  });

  afterEach(async () => {
    await test.close();
  });

  const createUser = async (name = 'Maria') => {
    const response = await http()
      .post('/v1/users')
      .set(adminAuth)
      .send({ name })
      .expect(201);
    return response.body as { id: string };
  };

  const startAndReadCode = async (chatId: string) => {
    const reply = await test.chat.send('start', { address: chatId });
    const code = reply?.match(/vínculo é: (\w+)/)?.[1];
    if (!code) throw new Error(`Resposta sem código: ${reply}`);
    return code;
  };

  const linkTelegram = async (userId: string, chatId: string) => {
    const code = await startAndReadCode(chatId);
    await http()
      .post(`/v1/users/${userId}/channels/confirm`)
      .set(adminAuth)
      .send({ code })
      .expect(200);
  };

  it('fluxo completo: cadastro, /start, confirmação e mensagem entregue', async () => {
    const user = await createUser();
    const code = await startAndReadCode('1001');

    const confirmed = await http()
      .post(`/v1/users/${user.id}/channels/confirm`)
      .set(adminAuth)
      .send({ code })
      .expect(200);
    expect(confirmed.body.channels).toEqual([
      { channel: 'telegram', address: '1001', linkedAt: expect.any(String) },
    ]);

    const sent = await http()
      .post('/v1/notifications')
      .set(adminAuth)
      .send({ userId: user.id, text: 'Campainha tocou' })
      .expect(200);

    expect(test.telegram.sent).toEqual([
      { to: '1001', text: 'Campainha tocou' },
    ]);
    expect(sent.body).toEqual({
      deliveries: [
        {
          channel: 'telegram',
          status: 'delivered',
          providerMessageId: 'msg-1',
        },
      ],
    });
  });

  it('uma conversa não vinculada não recebe nada', async () => {
    const user = await createUser();
    await linkTelegram(user.id, '1001');
    await startAndReadCode('6666');

    await http()
      .post('/v1/notifications')
      .set(adminAuth)
      .send({ userId: user.id, text: 'Só para a Maria' })
      .expect(200);

    expect(test.telegram.sent.map((m) => m.to)).toEqual(['1001']);
  });

  it('lista os usuários com seus canais', async () => {
    const maria = await createUser('Maria');
    await createUser('João');
    await linkTelegram(maria.id, '1001');

    const { body } = await http().get('/v1/users').set(adminAuth).expect(200);

    expect(
      (body as { users: UserResponse[] }).users.map((u) => [
        u.name,
        u.role,
        u.channels.length,
      ]),
    ).toEqual([
      ['Maria', 'member', 1],
      ['João', 'member', 0],
    ]);
  });

  it('avisa quem já está vinculado em vez de emitir outro código', async () => {
    const user = await createUser();
    await linkTelegram(user.id, '1001');

    const reply = await test.chat.send('start', { address: '1001' });

    expect(reply).toBe('Esta conta já está vinculada ao usuário Maria.');
  });

  describe('erros', () => {
    it.each([
      ['post', '/v1/users'],
      ['get', '/v1/users'],
      ['post', '/v1/users/x/channels/confirm'],
      ['post', '/v1/notifications'],
    ] as const)(
      '%s %s exige o token de administração',
      async (method, path) => {
        await http()[method](path).send({}).expect(401);
        await http()
          [method](path)
          .set('Authorization', 'Bearer token-errado')
          .send({})
          .expect(401);
      },
    );

    it('400 quando o corpo é inválido', async () => {
      const response = await http()
        .post('/v1/notifications')
        .set(adminAuth)
        .send({ userId: 'u1', text: '   ' })
        .expect(400);

      expect(response.body.message.join(' ')).toContain('text');
      expect(test.telegram.sent).toHaveLength(0);
    });

    it('404 quando o destinatário não existe', async () => {
      const response = await http()
        .post('/v1/notifications')
        .set(adminAuth)
        .send({ userId: 'nao-existe', text: 'Oi' })
        .expect(404);

      expect(response.body.code).toBe('NOTIFICATION_RECIPIENT_NOT_FOUND');
    });

    it('422 quando o usuário não tem canal vinculado', async () => {
      const user = await createUser();

      const response = await http()
        .post('/v1/notifications')
        .set(adminAuth)
        .send({ userId: user.id, text: 'Oi' })
        .expect(422);

      expect(response.body.code).toBe('NOTIFICATION_RECIPIENT_HAS_NO_CHANNEL');
    });

    it('422 quando o código de vínculo é inválido', async () => {
      const user = await createUser();

      const response = await http()
        .post(`/v1/users/${user.id}/channels/confirm`)
        .set(adminAuth)
        .send({ code: 'ZZZ999' })
        .expect(422);

      expect(response.body.code).toBe('IDENTITY_LINK_CODE_INVALID');
    });

    it('422 ao reutilizar um código já consumido, mesmo para outro usuário', async () => {
      const maria = await createUser('Maria');
      const joao = await createUser('João');
      const code = await startAndReadCode('1001');
      await http()
        .post(`/v1/users/${maria.id}/channels/confirm`)
        .set(adminAuth)
        .send({ code })
        .expect(200);

      const response = await http()
        .post(`/v1/users/${joao.id}/channels/confirm`)
        .set(adminAuth)
        .send({ code })
        .expect(422);

      expect(response.body.code).toBe('IDENTITY_LINK_CODE_INVALID');
    });

    it('502 com o motivo quando o Telegram não entrega', async () => {
      const user = await createUser();
      await linkTelegram(user.id, '1001');
      test.telegram.failWith('temporary_failure');

      const response = await http()
        .post('/v1/notifications')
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
});

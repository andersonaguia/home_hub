import request from 'supertest';
import {
  adminAuth,
  createTestApp,
  type TestApp,
} from '../../support/create-test-app.js';
import { createUser, startAndReadCode } from '../../support/identity.js';

describe('Confirm Channel Link (e2e)', () => {
  let test: TestApp;
  const http = () => request(test.app.getHttpServer());
  const confirm = (userId: string) =>
    http().post(`/v1/users/${userId}/channels/confirm`);

  beforeEach(async () => {
    test = await createTestApp();
  });

  afterEach(async () => {
    await test.close();
  });

  it('should be able to link a private chat to the user', async () => {
    const user = await createUser(test);
    const code = await startAndReadCode(test, '1001');

    const response = await confirm(user.id)
      .set(adminAuth)
      .send({ code: ` ${code.toLowerCase()} ` })
      .expect(200);

    expect(response.body).toMatchObject({
      id: user.id,
      channels: [
        { channel: 'telegram', address: '1001', linkedAt: expect.any(String) },
      ],
    });
  });

  it('should be able to link a group to the user', async () => {
    const casa = await createUser(test, 'Casa');
    const code = await startAndReadCode(test, '-500', { title: 'Casa' });

    const response = await confirm(casa.id)
      .set(adminAuth)
      .send({ code })
      .expect(200);

    expect(response.body.channels).toEqual([
      { channel: 'telegram', address: '-500', linkedAt: expect.any(String) },
    ]);
  });

  it('should not be able to confirm without the admin token', async () => {
    const user = await createUser(test);
    const code = await startAndReadCode(test, '1001');

    await confirm(user.id).send({ code }).expect(401);
    await confirm(user.id)
      .set('Authorization', 'Bearer token-errado')
      .send({ code })
      .expect(401);
  });

  it('should not be able to confirm with an invalid body', async () => {
    const user = await createUser(test);

    await confirm(user.id).set(adminAuth).send({}).expect(400);
    await confirm(user.id).set(adminAuth).send({ code: '   ' }).expect(400);
  });

  it('should not be able to confirm for an unknown user', async () => {
    const code = await startAndReadCode(test, '1001');

    const response = await confirm('nao-existe')
      .set(adminAuth)
      .send({ code })
      .expect(404);

    expect(response.body.code).toBe('IDENTITY_USER_NOT_FOUND');
  });

  it('should not be able to confirm an unknown code', async () => {
    const user = await createUser(test);

    const response = await confirm(user.id)
      .set(adminAuth)
      .send({ code: 'ZZZ999' })
      .expect(422);

    expect(response.body.code).toBe('IDENTITY_LINK_CODE_INVALID');
  });

  it('should not be able to reuse a consumed code, even for another user', async () => {
    const maria = await createUser(test, 'Maria');
    const joao = await createUser(test, 'João');
    const code = await startAndReadCode(test, '1001');
    await confirm(maria.id).set(adminAuth).send({ code }).expect(200);

    const response = await confirm(joao.id)
      .set(adminAuth)
      .send({ code })
      .expect(422);

    expect(response.body.code).toBe('IDENTITY_LINK_CODE_INVALID');
  });
});

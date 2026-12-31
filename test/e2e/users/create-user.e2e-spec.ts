import request from 'supertest';
import { validate, version } from 'uuid';
import {
  adminAuth,
  createTestApp,
  type TestApp,
} from '../../support/create-test-app.js';

describe('Create User (e2e)', () => {
  let test: TestApp;
  const http = () => request(test.app.getHttpServer());

  beforeEach(async () => {
    test = await createTestApp();
  });

  afterEach(async () => {
    await test.close();
  });

  it('should be able to create a user', async () => {
    const response = await http()
      .post('/v1/users')
      .set(adminAuth)
      .send({ name: '  Maria  ' })
      .expect(201);

    expect(response.body).toEqual({
      id: expect.any(String),
      name: 'Maria',
      role: 'member',
      enabled: true,
      createdAt: expect.any(String),
      channels: [],
    });
    expect(validate(response.body.id)).toBe(true);
    expect(version(response.body.id)).toBe(7);
  });

  it('should be able to create an admin user', async () => {
    const response = await http()
      .post('/v1/users')
      .set(adminAuth)
      .send({ name: 'Maria', role: 'admin' })
      .expect(201);

    expect(response.body.role).toBe('admin');
  });

  it('should not be able to create a user without the admin token', async () => {
    await http().post('/v1/users').send({ name: 'Maria' }).expect(401);
    await http()
      .post('/v1/users')
      .set('Authorization', 'Bearer token-errado')
      .send({ name: 'Maria' })
      .expect(401);
  });

  it.each([
    {},
    { name: '   ' },
    { name: 'x'.repeat(81) },
    { name: 'Maria', role: 'owner' },
  ])(
    'should not be able to create a user with the invalid body %j',
    async (body) => {
      await http().post('/v1/users').set(adminAuth).send(body).expect(400);

      const { body: list } = await http().get('/v1/users').set(adminAuth);
      expect(list.users).toEqual([]);
    },
  );
});

import request from 'supertest';
import type { UserResponse } from '../../../src/identity/presentation/users.schema.js';
import {
  adminAuth,
  createTestApp,
  type TestApp,
} from '../../support/create-test-app.js';
import { createUser, linkTelegram } from '../../support/identity.js';

describe('List Users (e2e)', () => {
  let test: TestApp;
  const http = () => request(test.app.getHttpServer());

  beforeEach(async () => {
    test = await createTestApp();
  });

  afterEach(async () => {
    await test.close();
  });

  it('should be able to list users with their channels, oldest first', async () => {
    const maria = await createUser(test, 'Maria');
    await createUser(test, 'João');
    await linkTelegram(test, maria.id, '1001');

    const { body } = await http().get('/v1/users').set(adminAuth).expect(200);

    expect(
      (body as { users: UserResponse[] }).users.map((u) => [
        u.name,
        u.role,
        u.channels.map((c) => c.address),
      ]),
    ).toEqual([
      ['Maria', 'member', ['1001']],
      ['João', 'member', []],
    ]);
  });

  it('should be able to list when there are no users', async () => {
    const { body } = await http().get('/v1/users').set(adminAuth).expect(200);

    expect(body).toEqual({ users: [] });
  });

  it('should not be able to list users without the admin token', async () => {
    await http().get('/v1/users').expect(401);
    await http()
      .get('/v1/users')
      .set('Authorization', 'Bearer token-errado')
      .expect(401);
  });
});

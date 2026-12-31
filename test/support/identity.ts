import request from 'supertest';
import type { UserResponse } from '../../src/identity/presentation/users.schema.js';
import { adminAuth, type TestApp } from './create-test-app.js';

export async function createUser(
  test: TestApp,
  name = 'Maria',
): Promise<UserResponse> {
  const response = await request(test.app.getHttpServer())
    .post('/v1/users')
    .set(adminAuth)
    .send({ name })
    .expect(201);
  return response.body as UserResponse;
}

export async function startAndReadCode(
  test: TestApp,
  chatId: string,
  group?: { title: string },
): Promise<string> {
  const reply = await test.chat.send('start', {
    address: chatId,
    isPrivate: !group,
    chatTitle: group?.title,
  });
  const code = reply?.match(/é: (\w+)/)?.[1];
  if (!code) throw new Error(`Reply without a code: ${reply}`);
  return code;
}

export async function linkTelegram(
  test: TestApp,
  userId: string,
  chatId: string,
  group?: { title: string },
): Promise<void> {
  const code = await startAndReadCode(test, chatId, group);
  await request(test.app.getHttpServer())
    .post(`/v1/users/${userId}/channels/confirm`)
    .set(adminAuth)
    .send({ code })
    .expect(200);
}

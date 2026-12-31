import { createHash, timingSafeEqual } from 'node:crypto';
import { AdminAuthenticator } from '../application/ports/admin-authenticator.js';

const digest = (value: string): Buffer =>
  createHash('sha256').update(value).digest();

export class TokenAdminAuthenticator extends AdminAuthenticator {
  private readonly expected: Buffer;

  constructor(adminToken: string) {
    super();
    this.expected = digest(adminToken);
  }

  isValid(token: string): boolean {
    return timingSafeEqual(digest(token), this.expected);
  }
}

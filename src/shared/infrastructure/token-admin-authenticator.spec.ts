import { TokenAdminAuthenticator } from './token-admin-authenticator.js';

describe('Token Admin Authenticator', () => {
  const authenticator = new TokenAdminAuthenticator(
    'token-correto-de-teste-1234',
  );

  it('should be able to accept the configured token', () => {
    expect(authenticator.isValid('token-correto-de-teste-1234')).toBe(true);
  });

  it.each(['', 'token-correto', 'token-correto-de-teste-12345', 'outro'])(
    'should not be able to accept %j',
    (token) => {
      expect(authenticator.isValid(token)).toBe(false);
    },
  );
});

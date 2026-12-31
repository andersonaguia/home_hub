import { TokenAdminAuthenticator } from './token-admin-authenticator.js';

describe('TokenAdminAuthenticator', () => {
  const authenticator = new TokenAdminAuthenticator(
    'token-correto-de-teste-1234',
  );

  it('aceita o token configurado', () => {
    expect(authenticator.isValid('token-correto-de-teste-1234')).toBe(true);
  });

  it.each(['', 'token-correto', 'token-correto-de-teste-12345', 'outro'])(
    'rejeita %j',
    (token) => {
      expect(authenticator.isValid(token)).toBe(false);
    },
  );
});

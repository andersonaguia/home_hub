export abstract class AdminAuthenticator {
  abstract isValid(token: string): boolean;
}

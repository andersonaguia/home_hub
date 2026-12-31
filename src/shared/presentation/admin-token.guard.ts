import {
  Inject,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { Request } from 'express';
import { AdminAuthenticator } from '../application/ports/admin-authenticator.js';

@Injectable()
export class AdminTokenGuard implements CanActivate {
  constructor(
    @Inject(AdminAuthenticator)
    private readonly authenticator: AdminAuthenticator,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const [scheme, token] = (request.headers.authorization ?? '').split(' ');

    if (scheme !== 'Bearer' || !token || !this.authenticator.isValid(token)) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Token de administração ausente ou inválido.',
      });
    }
    return true;
  }
}

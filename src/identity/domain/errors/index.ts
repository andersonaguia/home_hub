import { DomainError } from '../../../shared/domain/index.js';

export class InvalidUserName extends DomainError {
  readonly code = 'IDENTITY_INVALID_USER_NAME';
  readonly category = 'invalid';
  constructor() {
    super('O nome do usuário deve ter entre 1 e 80 caracteres.');
  }
}

export class UserNotFound extends DomainError {
  readonly code = 'IDENTITY_USER_NOT_FOUND';
  readonly category = 'not_found';
  constructor() {
    super('Usuário não encontrado.');
  }
}

export class LinkCodeInvalid extends DomainError {
  readonly code = 'IDENTITY_LINK_CODE_INVALID';
  readonly category = 'invalid';
  constructor() {
    super('Código de vínculo inválido ou expirado.');
  }
}

export class ChannelAlreadyLinked extends DomainError {
  readonly code = 'IDENTITY_CHANNEL_ALREADY_LINKED';
  readonly category = 'conflict';
  constructor() {
    super('Esta conta já está vinculada a outro usuário.');
  }
}

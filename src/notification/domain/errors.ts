import { DomainError } from '../../shared/domain/index.js';

export class InvalidNotificationText extends DomainError {
  readonly code = 'NOTIFICATION_INVALID_TEXT';
  readonly category = 'invalid';
  constructor(maxLength: number) {
    super(`O texto da notificação deve ter entre 1 e ${maxLength} caracteres.`);
  }
}

export class RecipientNotFound extends DomainError {
  readonly code = 'NOTIFICATION_RECIPIENT_NOT_FOUND';
  readonly category = 'not_found';
  constructor() {
    super('Destinatário não encontrado ou desativado.');
  }
}

export class RecipientHasNoChannel extends DomainError {
  readonly code = 'NOTIFICATION_RECIPIENT_HAS_NO_CHANNEL';
  readonly category = 'invalid';
  constructor() {
    super('O destinatário não tem nenhum canal vinculado.');
  }
}

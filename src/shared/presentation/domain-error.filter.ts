import {
  Catch,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  DomainError,
  type DomainErrorCategory,
} from '../domain/domain-error.js';

const STATUS_BY_CATEGORY: Record<DomainErrorCategory, number> = {
  not_found: 404,
  conflict: 409,
  invalid: 422,
  forbidden: 403,
};

@Catch(DomainError)
export class DomainErrorFilter implements ExceptionFilter<DomainError> {
  catch(error: DomainError, host: ArgumentsHost): void {
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(STATUS_BY_CATEGORY[error.category])
      .json({ code: error.code, message: error.message });
  }
}

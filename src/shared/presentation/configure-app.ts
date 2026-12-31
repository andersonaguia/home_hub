import {
  StandardSchemaValidationPipe,
  type INestApplication,
} from '@nestjs/common';
import { DomainErrorFilter } from './domain-error.filter.js';

export function configureApp(app: INestApplication): void {
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useGlobalFilters(new DomainErrorFilter());
}

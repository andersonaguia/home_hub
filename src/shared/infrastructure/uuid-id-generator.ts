import { v7 as uuidv7 } from 'uuid';
import { IdGenerator } from '../application/ports/id-generator.js';

export class UuidIdGenerator extends IdGenerator {
  next(): string {
    return uuidv7();
  }
}

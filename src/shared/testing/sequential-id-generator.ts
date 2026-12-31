import { IdGenerator } from '../application/ports/id-generator.js';

export class SequentialIdGenerator extends IdGenerator {
  private count = 0;

  constructor(private readonly prefix = 'id') {
    super();
  }

  next(): string {
    this.count += 1;
    return `${this.prefix}-${this.count}`;
  }
}

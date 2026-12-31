import { LinkCodeGenerator } from '../application/ports/link-code-generator.js';

export class FixedLinkCodeGenerator extends LinkCodeGenerator {
  private count = 0;
  private readonly queue: string[];

  constructor(...codes: string[]) {
    super();
    this.queue = codes;
  }

  next(): string {
    this.count += 1;
    return this.queue.shift() ?? `CODE${this.count}`;
  }
}

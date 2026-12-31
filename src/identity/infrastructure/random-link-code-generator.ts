import { randomInt } from 'node:crypto';
import { LinkCodeGenerator } from '../application/ports/link-code-generator.js';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const LENGTH = 6;

export class RandomLinkCodeGenerator extends LinkCodeGenerator {
  next(): string {
    return Array.from(
      { length: LENGTH },
      () => ALPHABET[randomInt(ALPHABET.length)],
    ).join('');
  }
}

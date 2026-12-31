export type DomainErrorCategory =
  'not_found' | 'conflict' | 'invalid' | 'forbidden';

export abstract class DomainError extends Error {
  abstract readonly code: string;
  abstract readonly category: DomainErrorCategory;

  protected constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

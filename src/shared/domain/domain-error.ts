/** Violação de regra de negócio. `code` é estável e serve para tradução na borda. */
export abstract class DomainError extends Error {
  abstract readonly code: string;

  protected constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

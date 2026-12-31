/** Entidade: comparada pela identidade, não pelos atributos. */
export abstract class Entity<Id extends string = string> {
  protected constructor(readonly id: Id) {}

  equals(other?: Entity<Id>): boolean {
    if (!other || other.constructor !== this.constructor) return false;
    return other.id === this.id;
  }
}

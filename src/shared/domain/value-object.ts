import { deepEqual } from './deep-equal.js';

/**
 * Objeto de valor: imutável e comparado pelo conteúdo, não por identidade.
 * As subclasses validam as invariantes antes de chamar o construtor.
 */
export abstract class ValueObject<Props extends object> {
  protected readonly props: Readonly<Props>;

  protected constructor(props: Props) {
    this.props = Object.freeze({ ...props });
  }

  equals(other?: ValueObject<Props>): boolean {
    if (!other || other.constructor !== this.constructor) return false;
    return deepEqual(this.props, other.props);
  }
}

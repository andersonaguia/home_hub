import { ValueObject } from './value-object.js';

class Money extends ValueObject<{ amount: number; currency: string }> {
  static of(amount: number, currency: string): Money {
    return new Money({ amount, currency });
  }
  get amount(): number {
    return this.props.amount;
  }
  tryToMutate(): void {
    (this.props as { amount: number }).amount = 0;
  }
}

class Weight extends ValueObject<{ amount: number; currency: string }> {
  static of(amount: number, currency: string): Weight {
    return new Weight({ amount, currency });
  }
}

describe('Value Object', () => {
  it('should be able to equal another with the same content', () => {
    expect(Money.of(10, 'BRL').equals(Money.of(10, 'BRL'))).toBe(true);
  });

  it('should not be able to equal another with different content', () => {
    expect(Money.of(10, 'BRL').equals(Money.of(11, 'BRL'))).toBe(false);
  });

  it('should not be able to equal another type with the same content', () => {
    expect(Money.of(10, 'BRL').equals(Weight.of(10, 'BRL'))).toBe(false);
  });

  it('should not be able to equal undefined', () => {
    expect(Money.of(10, 'BRL').equals(undefined)).toBe(false);
  });

  it('should not be able to be mutated', () => {
    const money = Money.of(10, 'BRL');
    expect(() => money.tryToMutate()).toThrow(TypeError);
    expect(money.amount).toBe(10);
  });
});

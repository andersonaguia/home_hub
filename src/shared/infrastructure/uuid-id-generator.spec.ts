import { validate, version } from 'uuid';
import { UuidIdGenerator } from './uuid-id-generator.js';

describe('UuidIdGenerator', () => {
  const generator = new UuidIdGenerator();

  it('gera UUID versão 7 válido', () => {
    const id = generator.next();

    expect(validate(id)).toBe(true);
    expect(version(id)).toBe(7);
  });

  it('gera identificadores únicos e em ordem crescente', () => {
    const ids = Array.from({ length: 1000 }, () => generator.next());

    expect(new Set(ids).size).toBe(1000);
    expect([...ids].sort()).toEqual(ids);
  });
});

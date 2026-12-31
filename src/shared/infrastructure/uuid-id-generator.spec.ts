import { validate, version } from 'uuid';
import { UuidIdGenerator } from './uuid-id-generator.js';

describe('Uuid Id Generator', () => {
  const generator = new UuidIdGenerator();

  it('should be able to generate a valid UUID version 7', () => {
    const id = generator.next();

    expect(validate(id)).toBe(true);
    expect(version(id)).toBe(7);
  });

  it('should be able to generate unique ids in ascending order', () => {
    const ids = Array.from({ length: 1000 }, () => generator.next());

    expect(new Set(ids).size).toBe(1000);
    expect([...ids].sort()).toEqual(ids);
  });
});

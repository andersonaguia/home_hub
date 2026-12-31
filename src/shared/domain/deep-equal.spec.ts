import { deepEqual } from './deep-equal.js';

describe('Deep Equal', () => {
  it.each([
    [1, 1],
    ['a', 'a'],
    [null, null],
    [NaN, NaN],
    [new Date(1000), new Date(1000)],
    [
      [1, { a: 2 }],
      [1, { a: 2 }],
    ],
    [{ a: { b: [1, 2] } }, { a: { b: [1, 2] } }],
  ])('should be able to treat as equal: %j and %j', (a, b) => {
    expect(deepEqual(a, b)).toBe(true);
  });

  it.each([
    [1, 2],
    [1, '1'],
    [null, {}],
    [new Date(1000), new Date(2000)],
    [[1, 2], [1]],
    [{ a: 1 }, { a: 1, b: undefined }],
    [{ a: undefined }, { b: undefined }],
    [[], {}],
  ])('should not be able to treat as equal: %j and %j', (a, b) => {
    expect(deepEqual(a, b)).toBe(false);
  });
});

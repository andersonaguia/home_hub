import { deepEqual } from './deep-equal.js';

describe('deepEqual', () => {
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
  ])('considera iguais: %j e %j', (a, b) => {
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
  ])('considera diferentes: %j e %j', (a, b) => {
    expect(deepEqual(a, b)).toBe(false);
  });
});

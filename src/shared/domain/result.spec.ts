import { err, ok, type Result } from './result.js';

function half(n: number): Result<number, 'odd'> {
  return n % 2 === 0 ? ok(n / 2) : err('odd');
}

describe('Result', () => {
  it('should be able to carry the value on success', () => {
    const result = half(4);
    expect(result.ok && result.value).toBe(2);
  });

  it('should be able to carry the error on failure', () => {
    const result = half(3);
    expect(!result.ok && result.error).toBe('odd');
  });
});

import { err, ok, type Result } from './result.js';

function half(n: number): Result<number, 'odd'> {
  return n % 2 === 0 ? ok(n / 2) : err('odd');
}

describe('Result', () => {
  it('carrega o valor em caso de sucesso', () => {
    const result = half(4);
    expect(result.ok && result.value).toBe(2);
  });

  it('carrega o erro em caso de falha', () => {
    const result = half(3);
    expect(!result.ok && result.error).toBe('odd');
  });
});

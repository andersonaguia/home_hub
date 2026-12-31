import { FakeClock } from '../../shared/testing/fake-clock.js';
import { CheckHealth } from './check-health.js';
import type { HealthProbe } from './ports/health-probe.js';

const now = new Date('2026-12-31T12:00:00Z');
const clock = new FakeClock(now);

const up = (name: string): HealthProbe => ({ name, check: async () => {} });
const down = (name: string, message: string): HealthProbe => ({
  name,
  check: async () => {
    throw new Error(message);
  },
});
const hanging = (name: string): HealthProbe => ({
  name,
  check: () => new Promise<void>(() => {}),
});

describe('CheckHealth', () => {
  it('reporta ok quando todas as dependências respondem', async () => {
    const report = await new CheckHealth([up('database')], clock).execute();

    expect(report).toEqual({
      status: 'ok',
      checkedAt: now,
      checks: { database: { status: 'up' } },
    });
  });

  it('reporta indisponível quando alguma dependência falha', async () => {
    const report = await new CheckHealth(
      [up('database'), down('broker', 'conexão recusada')],
      clock,
    ).execute();

    expect(report.status).toBe('unavailable');
    expect(report.checks).toEqual({
      database: { status: 'up' },
      broker: { status: 'down', error: 'conexão recusada' },
    });
  });

  it('trata como falha a dependência que não responde a tempo', async () => {
    const report = await new CheckHealth(
      [hanging('database')],
      clock,
      10,
    ).execute();

    expect(report.status).toBe('unavailable');
    expect(report.checks.database).toEqual({
      status: 'down',
      error: 'sem resposta em 10 ms',
    });
  });

  it('reporta ok quando não há dependências a verificar', async () => {
    const report = await new CheckHealth([], clock).execute();
    expect(report.status).toBe('ok');
  });
});

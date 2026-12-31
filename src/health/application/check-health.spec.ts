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

describe('Check Health', () => {
  it('should be able to report ok when every dependency responds', async () => {
    const report = await new CheckHealth([up('database')], clock).execute();

    expect(report).toEqual({
      status: 'ok',
      checkedAt: now,
      checks: { database: { status: 'up' } },
    });
  });

  it('should not be able to report ok when a dependency fails', async () => {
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

  it('should not be able to report ok when a dependency times out', async () => {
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

  it('should be able to report ok when there are no dependencies', async () => {
    const report = await new CheckHealth([], clock).execute();
    expect(report.status).toBe('ok');
  });
});

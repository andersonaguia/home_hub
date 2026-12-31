import type { Clock } from '../../shared/application/ports/clock.js';
import type { HealthProbe } from './ports/health-probe.js';

export interface ProbeResult {
  readonly status: 'up' | 'down';
  readonly error?: string;
}

export interface HealthReport {
  readonly status: 'ok' | 'unavailable';
  readonly checkedAt: Date;
  readonly checks: Readonly<Record<string, ProbeResult>>;
}

const DEFAULT_TIMEOUT_MS = 3000;

/** Consulta todas as dependências em paralelo e consolida o estado do serviço. */
export class CheckHealth {
  constructor(
    private readonly probes: readonly HealthProbe[],
    private readonly clock: Clock,
    private readonly timeoutMs: number = DEFAULT_TIMEOUT_MS,
  ) {}

  async execute(): Promise<HealthReport> {
    const results = await Promise.all(
      this.probes.map(async (probe) => [probe.name, await this.run(probe)]),
    );
    const checks = Object.fromEntries(results) as Record<string, ProbeResult>;
    const allUp = Object.values(checks).every((c) => c.status === 'up');

    return {
      status: allUp ? 'ok' : 'unavailable',
      checkedAt: this.clock.now(),
      checks,
    };
  }

  private async run(probe: HealthProbe): Promise<ProbeResult> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () => reject(new Error(`sem resposta em ${this.timeoutMs} ms`)),
        this.timeoutMs,
      );
    });

    try {
      await Promise.race([probe.check(), timeout]);
      return { status: 'up' };
    } catch (error) {
      return {
        status: 'down',
        error: error instanceof Error ? error.message : String(error),
      };
    } finally {
      clearTimeout(timer);
    }
  }
}

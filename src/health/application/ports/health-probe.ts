export abstract class HealthProbe {
  abstract readonly name: string;
  abstract check(): Promise<void>;
}

export const HEALTH_PROBES = Symbol('HealthProbes');

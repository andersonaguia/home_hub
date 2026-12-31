/** Verificação de uma dependência externa. `check` rejeita quando ela está indisponível. */
export abstract class HealthProbe {
  abstract readonly name: string;
  abstract check(): Promise<void>;
}

/** Token da lista de verificações ativas (uma coleção não tem classe para servir de token). */
export const HEALTH_PROBES = Symbol('HealthProbes');

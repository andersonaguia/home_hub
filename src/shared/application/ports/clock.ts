/**
 * Fonte de tempo. Injetada para que regras dependentes de hora sejam testáveis.
 * Classe abstrata: serve de contrato e de token de injeção ao mesmo tempo.
 */
export abstract class Clock {
  abstract now(): Date;
}

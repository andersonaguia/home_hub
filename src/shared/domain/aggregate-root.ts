import type { DomainEvent } from './domain-event.js';
import { Entity } from './entity.js';

/**
 * Raiz de agregado: fronteira de consistência. Registra os eventos de domínio
 * produzidos por suas operações; quem persiste o agregado os publica depois.
 */
export abstract class AggregateRoot<
  Id extends string = string,
> extends Entity<Id> {
  #events: DomainEvent[] = [];

  protected record(event: DomainEvent): void {
    this.#events.push(event);
  }

  /** Devolve os eventos pendentes e esvazia a lista. */
  pullDomainEvents(): DomainEvent[] {
    const events = this.#events;
    this.#events = [];
    return events;
  }
}

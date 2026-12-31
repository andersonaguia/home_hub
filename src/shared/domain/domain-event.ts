/** Fato relevante que aconteceu no domínio. Nomeado no passado: `device.registered`. */
export interface DomainEvent {
  readonly name: string;
  readonly aggregateId: string;
  readonly occurredAt: Date;
}

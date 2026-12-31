import { AggregateRoot } from './aggregate-root.js';
import type { DomainEvent } from './domain-event.js';

class Lamp extends AggregateRoot {
  static create(id: string): Lamp {
    return new Lamp(id);
  }
  turnOn(at: Date): void {
    this.record({
      name: 'lamp.turned_on',
      aggregateId: this.id,
      occurredAt: at,
    });
  }
}

class Fan extends AggregateRoot {
  static create(id: string): Fan {
    return new Fan(id);
  }
}

describe('Entity And Aggregate Root', () => {
  it('should be able to compare by identity', () => {
    expect(Lamp.create('1').equals(Lamp.create('1'))).toBe(true);
    expect(Lamp.create('1').equals(Lamp.create('2'))).toBe(false);
  });

  it('should not be able to equal another type with the same id', () => {
    expect(Lamp.create('1').equals(Fan.create('1'))).toBe(false);
  });

  it('should be able to record events and deliver them only once', () => {
    const lamp = Lamp.create('1');
    const at = new Date('2026-12-31T12:00:00Z');
    lamp.turnOn(at);

    expect(lamp.pullDomainEvents()).toEqual<DomainEvent[]>([
      { name: 'lamp.turned_on', aggregateId: '1', occurredAt: at },
    ]);
    expect(lamp.pullDomainEvents()).toEqual([]);
  });
});

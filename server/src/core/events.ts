import type { BagEligibility, BloodGroup, Rhesus } from '@prisma/client';
import type { ComponentTypeValue } from '../config/product-config.schema.js';

export interface ComponentCreatedPayload {
  componentId: number;
  componentType: ComponentTypeValue;
  bagId: number | null;
  occurredAt: string;
}

export interface TemperatureExcursionPayload {
  temperatureLogId: number;
  equipmentId: number;
  occurredAt: string;
}

export interface RequestAllocatePayload {
  requestId: number;
  requestLineId: number;
  actorUserId: number;
  componentIds?: number[];
  occurredAt: string;
}

export interface BagTestedPayload {
  bagId: number;
  eligibility: BagEligibility;
  bloodGroup: BloodGroup;
  rhesus: Rhesus;
  occurredAt: string;
}

export interface DomainEventMap {
  'component.created': ComponentCreatedPayload;
  'temperature.excursion': TemperatureExcursionPayload;
  'request.allocate': RequestAllocatePayload;
  'bag.tested': BagTestedPayload;
}

export type DomainEventName = keyof DomainEventMap;
type EventHandler = (payload: unknown) => void | Promise<void>;

export class EventBus {
  private readonly handlers = new Map<DomainEventName, Set<EventHandler>>();

  on<K extends DomainEventName>(event: K, handler: (payload: DomainEventMap[K]) => void | Promise<void>): () => void {
    const set = this.handlers.get(event) ?? new Set<EventHandler>();
    const wrapped = handler as EventHandler;
    set.add(wrapped);
    this.handlers.set(event, set);
    return () => {
      set.delete(wrapped);
    };
  }

  async emit<K extends DomainEventName>(event: K, payload: DomainEventMap[K]): Promise<void> {
    const set = this.handlers.get(event);
    if (!set) return;
    for (const handler of [...set]) {
      await handler(payload);
    }
  }
}

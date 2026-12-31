import type { ComponentType } from '@prisma/client';

const DAY_MS = 24 * 60 * 60 * 1000;

// Nilai bawaan sementara yang perlu diverifikasi terhadap pedoman bank darah.
export const DEFAULT_COMPONENT_SHELF_LIFE_DAYS: Record<ComponentType, number> = {
  PRBC: 35,
  TC: 5,
  FFP: 365,
};

// Volume bawaan sementara bila petugas tidak mengisi volume per komponen.
export const DEFAULT_COMPONENT_VOLUMES_ML: Record<ComponentType, number> = {
  PRBC: 250,
  TC: 50,
  FFP: 200,
};

export function getShelfLifeDays(type: ComponentType): number {
  return DEFAULT_COMPONENT_SHELF_LIFE_DAYS[type];
}

export function calculateExpiresAt(productionDate: Date, type: ComponentType): Date {
  return new Date(productionDate.getTime() + getShelfLifeDays(type) * DAY_MS);
}

export function getDefaultVolume(type: ComponentType): number {
  return DEFAULT_COMPONENT_VOLUMES_ML[type];
}

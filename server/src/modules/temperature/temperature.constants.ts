import type { ComponentType } from '@prisma/client';

export interface TemperatureRange {
  min: number;
  max: number;
}

// Nilai bawaan sementara yang perlu diverifikasi terhadap pedoman bank darah.
// Sumber tunggal untuk validasi penempatan dan penandaan penyimpangan.
export const DEFAULT_COMPONENT_TEMPERATURE_RANGES: Record<ComponentType, TemperatureRange> = {
  PRBC: { min: 2, max: 6 },
  TC: { min: 20, max: 24 },
  FFP: { min: -25, max: -18 },
};

export function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function getComponentTemperatureRange(type: ComponentType): TemperatureRange {
  return { ...DEFAULT_COMPONENT_TEMPERATURE_RANGES[type] };
}

export function isEquipmentRangeCompatible(
  equipmentRange: TemperatureRange,
  componentType: ComponentType,
): boolean {
  const required = getComponentTemperatureRange(componentType);
  return equipmentRange.min <= required.min && equipmentRange.max >= required.max;
}

export function isTemperatureExcursion(
  temperature: number,
  equipmentRange: TemperatureRange,
): boolean {
  return temperature < equipmentRange.min || temperature > equipmentRange.max;
}

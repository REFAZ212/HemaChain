import type { ProductConfig } from './product-config.schema.js';

export interface FeatureModelViolation {
  id: string;
  message: string;
}

export function validateFeatureModel(config: ProductConfig): FeatureModelViolation[] {
  const violations: FeatureModelViolation[] = [];
  const features = config.features;

  if (features.componentTypes.length < 1) {
    violations.push({
      id: 'OR',
      message: 'OR: Jenis Komponen harus memilih minimal satu komponen',
    });
  }

  if (features.allocation !== 'MANUAL' && features.allocation !== 'FEFO') {
    violations.push({
      id: 'XOR',
      message: 'XOR: Alokasi Komponen harus tepat satu dari MANUAL atau FEFO',
    });
  }

  if (features.labTesting && !features.donorManagement) {
    violations.push({
      id: 'C1',
      message: 'C1: Pengujian Lab membutuhkan Manajemen Donor',
    });
  }

  if (features.fractionation && !features.labTesting) {
    violations.push({
      id: 'C2',
      message: 'C2: Fraksionasi membutuhkan Pengujian Laboratorium',
    });
  }

  if (features.excursionAlert && !features.temperatureMonitoring) {
    violations.push({
      id: 'C3',
      message: 'C3: Peringatan Excursion membutuhkan Pemantauan Suhu',
    });
  }

  if (features.delivery && !features.temperatureMonitoring) {
    violations.push({
      id: 'C4',
      message: 'C4: Pengiriman membutuhkan Pemantauan Suhu',
    });
  }

  if (features.componentTypes.includes('TC') && !features.temperatureMonitoring) {
    violations.push({
      id: 'C5',
      message: 'C5: Komponen TC membutuhkan Pemantauan Suhu',
    });
  }

  return violations;
}

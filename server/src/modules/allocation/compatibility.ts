import type { BloodGroup, ComponentType, Rhesus } from '@prisma/client';

// Asumsi: PRD hanya menyebut pencocokan jenis, golongan, dan rhesus tanpa tabel
// kompatibilitas donor-resipien. Implementasi awal memakai pencocokan persis.
export interface ComponentIdentity {
  componentType: ComponentType;
  bloodGroup: BloodGroup;
  rhesus: Rhesus;
}

export interface FefoCandidate extends ComponentIdentity {
  id: number;
  expiresAt: Date;
}

export function isCompatibleComponent(
  component: ComponentIdentity,
  need: ComponentIdentity,
): boolean {
  return (
    component.componentType === need.componentType &&
    component.bloodGroup === need.bloodGroup &&
    component.rhesus === need.rhesus
  );
}

export function selectFefoComponents<T extends FefoCandidate>(
  candidates: readonly T[],
  need: ComponentIdentity,
  quantity: number,
  now: Date,
): T[] {
  if (quantity <= 0) return [];
  return candidates
    .filter(
      (candidate) =>
        candidate.expiresAt.getTime() > now.getTime() &&
        isCompatibleComponent(candidate, need),
    )
    .sort(
      (left, right) =>
        left.expiresAt.getTime() - right.expiresAt.getTime() || left.id - right.id,
    )
    .slice(0, quantity);
}

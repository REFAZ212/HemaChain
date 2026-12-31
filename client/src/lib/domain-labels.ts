import type {
  BagEligibility,
  ComponentStatus,
  ComponentType,
  DiscardReason,
  RequestStatus,
  Urgency,
} from '../api/types.js';

export const COMPONENT_TYPE_LABELS: Record<ComponentType, string> = {
  PRBC: 'PRBC',
  TC: 'TC',
  FFP: 'FFP',
};

export const COMPONENT_STATUS_LABELS: Record<ComponentStatus, string> = {
  AVAILABLE: 'TERSEDIA',
  QUARANTINED: 'DIKARANTINA',
  ALLOCATED: 'DIALOKASIKAN',
  DISTRIBUTED: 'TERDISTRIBUSI',
  EXPIRED: 'KEDALUWARSA',
  DISCARDED: 'DIBUANG',
};

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  NEW: 'BARU',
  PARTIALLY_FULFILLED: 'DIPENUHI SEBAGIAN',
  FULFILLED: 'DIPENUHI',
  CANCELLED: 'DIBATALKAN',
};

export const URGENCY_LABELS: Record<Urgency, string> = {
  ROUTINE: 'RUTIN',
  URGENT: 'MENDESAK',
  EMERGENCY: 'DARURAT',
};

export const DISCARD_REASON_LABELS: Record<DiscardReason, string> = {
  EXPIRED: 'Kedaluwarsa',
  DAMAGED: 'Rusak',
  EXCURSION: 'Excursion suhu',
  OTHER: 'Lainnya',
};

export const COMPONENT_STATUSES: ComponentStatus[] = [
  'AVAILABLE',
  'QUARANTINED',
  'ALLOCATED',
  'DISTRIBUTED',
  'EXPIRED',
  'DISCARDED',
];

export const BLOOD_GROUPS = ['A', 'B', 'AB', 'O'] as const;
export const RHESUS_VALUES = ['POSITIVE', 'NEGATIVE'] as const;
export const DISCARD_REASONS: DiscardReason[] = ['EXPIRED', 'DAMAGED', 'EXCURSION', 'OTHER'];
export const URGENCIES: Urgency[] = ['ROUTINE', 'URGENT', 'EMERGENCY'];
export const REQUEST_STATUSES: RequestStatus[] = [
  'NEW',
  'PARTIALLY_FULFILLED',
  'FULFILLED',
  'CANCELLED',
];

export const BAG_ELIGIBILITY_LABELS: Record<BagEligibility, string> = {
  PENDING: 'MENUNGGU UJI',
  ELIGIBLE: 'LAYAK',
  NOT_ELIGIBLE: 'TIDAK LAYAK',
};

export const BAG_ELIGIBILITY_BADGE: Record<BagEligibility, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  ELIGIBLE: 'bg-green-100 text-green-800',
  NOT_ELIGIBLE: 'bg-red-100 text-red-800',
};

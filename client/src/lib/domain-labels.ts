import type {
  BagEligibility,
  ComponentStatus,
  ComponentType,
  DiscardReason,
  RequestStatus,
  Role,
  ShipmentStatus,
  Urgency,
} from '../api/types.js';

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Admin',
  STOCK_OFFICER: 'Petugas Stok',
  HOSPITAL_STAFF: 'Staf RS',
  DONOR_OFFICER: 'Petugas Donor',
  LAB_OFFICER: 'Petugas Lab',
};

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

export const SHIPMENT_STATUS_LABELS: Record<ShipmentStatus, string> = {
  PREPARING: 'DISIAPKAN',
  IN_TRANSIT: 'DALAM PERJALANAN',
  RECEIVED: 'DITERIMA',
  CANCELLED: 'DIBATALKAN',
};

export const BAG_ELIGIBILITY_BADGE: Record<BagEligibility, string> = {
  PENDING: 'border-warning-200 bg-warning-50 text-warning-800',
  ELIGIBLE: 'border-success-200 bg-success-50 text-success-800',
  NOT_ELIGIBLE: 'border-danger-200 bg-danger-50 text-danger-800',
};

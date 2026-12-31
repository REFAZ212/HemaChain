import type { ReactNode } from 'react';
import type {
  BagEligibility,
  ComponentStatus,
  RequestStatus,
  ShipmentStatus,
  Urgency,
} from '../../api/types.js';
import {
  BAG_ELIGIBILITY_LABELS,
  COMPONENT_STATUS_LABELS,
  REQUEST_STATUS_LABELS,
  SHIPMENT_STATUS_LABELS,
  URGENCY_LABELS,
} from '../../lib/domain-labels.js';
import { Icon, type IconName } from './icons.js';

export type StatusTone =
  | 'neutral'
  | 'muted'
  | 'expired'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'distributed';

const toneClasses: Record<StatusTone, string> = {
  neutral: 'border-border bg-canvas text-ink-muted',
  muted: 'border-border bg-surface text-ink-subtle',
  expired: 'border-ink/15 bg-ink/5 text-ink',
  success: 'border-success-200 bg-success-50 text-success-800',
  warning: 'border-warning-200 bg-warning-50 text-warning-800',
  danger: 'border-danger-200 bg-danger-50 text-danger-800',
  info: 'border-info-200 bg-info-50 text-info-800',
  distributed: 'border-distributed-200 bg-distributed-50 text-distributed-800',
};

export interface StatusPillProps {
  tone: StatusTone;
  children: ReactNode;
  icon?: IconName;
  className?: string;
}

export function StatusPill({ tone, children, icon, className = '' }: StatusPillProps) {
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-semibold ${toneClasses[tone]} ${className}`}
    >
      {icon ? <Icon name={icon} size={13} /> : null}
      <span>{children}</span>
    </span>
  );
}

type StatusMeta = { tone: StatusTone; icon: IconName; className?: string };

const COMPONENT_STATUS_META: Record<ComponentStatus, StatusMeta> = {
  AVAILABLE: { tone: 'success', icon: 'check' },
  QUARANTINED: { tone: 'warning', icon: 'shield' },
  ALLOCATED: { tone: 'info', icon: 'clock' },
  DISTRIBUTED: { tone: 'distributed', icon: 'truck' },
  EXPIRED: { tone: 'expired', icon: 'clock' },
  DISCARDED: { tone: 'neutral', icon: 'trash' },
};

export function ComponentStatusPill({ status }: { status: ComponentStatus }) {
  const meta = COMPONENT_STATUS_META[status];
  return (
    <StatusPill tone={meta.tone} icon={meta.icon} className={meta.className}>
      {COMPONENT_STATUS_LABELS[status]}
    </StatusPill>
  );
}

const REQUEST_STATUS_META: Record<RequestStatus, StatusMeta> = {
  NEW: { tone: 'info', icon: 'plus' },
  PARTIALLY_FULFILLED: { tone: 'warning', icon: 'clock' },
  FULFILLED: { tone: 'success', icon: 'check' },
  CANCELLED: { tone: 'neutral', icon: 'x' },
};

export function RequestStatusPill({ status }: { status: RequestStatus }) {
  const meta = REQUEST_STATUS_META[status];
  return (
    <StatusPill tone={meta.tone} icon={meta.icon} className={meta.className}>
      {REQUEST_STATUS_LABELS[status]}
    </StatusPill>
  );
}

const URGENCY_META: Record<Urgency, StatusMeta> = {
  ROUTINE: { tone: 'neutral', icon: 'clock' },
  URGENT: { tone: 'warning', icon: 'alert-triangle' },
  EMERGENCY: {
    tone: 'danger',
    icon: 'alert-triangle',
    className: 'tracking-wide ring-1 ring-danger-200',
  },
};

export function UrgencyPill({ urgency }: { urgency: Urgency }) {
  const meta = URGENCY_META[urgency];
  return (
    <StatusPill tone={meta.tone} icon={meta.icon} className={meta.className}>
      {URGENCY_LABELS[urgency]}
    </StatusPill>
  );
}

const ELIGIBILITY_META: Record<BagEligibility, StatusMeta> = {
  PENDING: { tone: 'warning', icon: 'clock' },
  ELIGIBLE: { tone: 'success', icon: 'check' },
  NOT_ELIGIBLE: { tone: 'danger', icon: 'x' },
};

export function EligibilityPill({ eligibility }: { eligibility: BagEligibility }) {
  const meta = ELIGIBILITY_META[eligibility];
  return (
    <StatusPill tone={meta.tone} icon={meta.icon} className={meta.className}>
      {BAG_ELIGIBILITY_LABELS[eligibility]}
    </StatusPill>
  );
}

const SHIPMENT_STATUS_META: Record<ShipmentStatus, StatusMeta> = {
  PREPARING: { tone: 'neutral', icon: 'package' },
  IN_TRANSIT: { tone: 'info', icon: 'truck' },
  RECEIVED: { tone: 'success', icon: 'check' },
  CANCELLED: { tone: 'neutral', icon: 'x' },
};

export function ShipmentStatusPill({ status }: { status: ShipmentStatus }) {
  const meta = SHIPMENT_STATUS_META[status];
  return (
    <StatusPill tone={meta.tone} icon={meta.icon} className={meta.className}>
      {SHIPMENT_STATUS_LABELS[status]}
    </StatusPill>
  );
}

export function TemperatureStatusPill({ isExcursion }: { isExcursion: boolean }) {
  return (
    <StatusPill
      tone={isExcursion ? 'danger' : 'success'}
      icon={isExcursion ? 'alert-triangle' : 'check'}
    >
      {isExcursion ? 'PENYIMPANGAN' : 'NORMAL'}
    </StatusPill>
  );
}

export interface ExpiryPillProps {
  daysUntilExpiry: number;
  warningDays: number;
}

export function ExpiryPill({ daysUntilExpiry, warningDays }: ExpiryPillProps) {
  const expired = daysUntilExpiry < 0;
  const dueToday = daysUntilExpiry === 0;
  const warning = !expired && !dueToday && daysUntilExpiry <= warningDays;
  const label = expired
    ? `LEWAT ${Math.abs(daysUntilExpiry)} HARI`
    : dueToday
      ? 'H-0 HARI INI'
      : `H-${daysUntilExpiry}`;
  return (
    <StatusPill
      tone={expired || dueToday ? 'danger' : warning ? 'warning' : 'neutral'}
      icon={expired || dueToday ? 'alert-triangle' : warning ? 'clock' : 'calendar'}
    >
      {label}
    </StatusPill>
  );
}

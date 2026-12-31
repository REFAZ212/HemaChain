import type { ComponentStatus } from '../../api/types.js';
import { COMPONENT_STATUS_LABELS } from '../../lib/domain-labels.js';

const STATUS_BADGE: Record<ComponentStatus, string> = {
  AVAILABLE: 'bg-green-100 text-green-800',
  QUARANTINED: 'bg-amber-100 text-amber-800',
  ALLOCATED: 'bg-blue-100 text-blue-800',
  DISTRIBUTED: 'bg-purple-100 text-purple-800',
  EXPIRED: 'bg-red-100 text-red-800',
  DISCARDED: 'bg-slate-200 text-slate-700',
};

export function ComponentStatusBadge({ status }: { status: ComponentStatus }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[status]}`}
    >
      {COMPONENT_STATUS_LABELS[status]}
    </span>
  );
}

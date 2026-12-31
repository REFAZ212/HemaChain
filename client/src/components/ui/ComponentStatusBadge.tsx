import type { ComponentStatus } from '../../api/types.js';
import { ComponentStatusPill } from './StatusPill.js';

export function ComponentStatusBadge({ status }: { status: ComponentStatus }) {
  return <ComponentStatusPill status={status} />;
}

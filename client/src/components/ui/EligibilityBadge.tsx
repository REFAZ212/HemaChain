import type { BagEligibility } from '../../api/types.js';
import { BAG_ELIGIBILITY_BADGE, BAG_ELIGIBILITY_LABELS } from '../../lib/domain-labels.js';

export function EligibilityBadge({ eligibility }: { eligibility: BagEligibility }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${BAG_ELIGIBILITY_BADGE[eligibility]}`}
    >
      {BAG_ELIGIBILITY_LABELS[eligibility]}
    </span>
  );
}

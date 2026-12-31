import type { BagEligibility } from '../../api/types.js';
import { EligibilityPill } from './StatusPill.js';

export function EligibilityBadge({ eligibility }: { eligibility: BagEligibility }) {
  return <EligibilityPill eligibility={eligibility} />;
}

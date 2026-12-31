import type { BloodGroup, Rhesus } from '../../api/types.js';

export interface BloodTypeBadgeProps {
  bloodGroup: BloodGroup;
  rhesus: Rhesus;
  className?: string;
}

export function BloodTypeBadge({ bloodGroup, rhesus, className = '' }: BloodTypeBadgeProps) {
  const sign = rhesus === 'POSITIVE' ? '+' : '−';
  const signLabel = rhesus === 'POSITIVE' ? 'Positif' : 'Negatif';
  return (
    <span
      className={`inline-flex items-center gap-1 ${className}`}
      aria-label={`Golongan darah ${bloodGroup} ${signLabel}`}
    >
      <span className="inline-flex min-w-8 items-center justify-center rounded-md border border-brand-200 bg-brand-50 px-1.5 py-0.5 font-mono text-sm font-bold leading-none text-brand-800">
        {bloodGroup}
      </span>
      <span className="inline-flex min-w-6 items-center justify-center rounded-md border border-border bg-canvas px-1.5 py-0.5 font-mono text-sm font-bold leading-none text-ink">
        {sign}
      </span>
    </span>
  );
}

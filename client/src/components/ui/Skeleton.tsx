export interface SkeletonProps {
  className?: string;
  lines?: number;
}

export function Skeleton({ className = 'h-4 w-full' }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={`block animate-pulse-subtle rounded-md bg-slate-200 ${className}`}
    />
  );
}

export function SkeletonText({ lines = 3, className = '' }: SkeletonProps) {
  return (
    <span className={`block space-y-2 ${className}`} aria-hidden="true">
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton
          key={index}
          className={`h-4 ${index === lines - 1 ? 'w-2/3' : 'w-full'}`}
        />
      ))}
    </span>
  );
}

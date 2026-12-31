import { useId, type SelectHTMLAttributes } from 'react';
import { Icon } from './icons.js';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  optional?: boolean;
}

export function Select({
  label,
  error,
  hint,
  optional = false,
  id,
  className = '',
  children,
  required,
  ...props
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const errorId = `${selectId}-error`;
  const hintId = `${selectId}-hint`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <div className="space-y-1.5">
      {label ? (
        <label htmlFor={selectId} className="block text-sm font-medium text-ink">
          {label}
          {required ? (
            <span className="ml-0.5 text-danger-700" aria-hidden="true">
              *
            </span>
          ) : null}
          {optional ? (
            <span className="ml-1 text-xs font-normal text-ink-muted">(opsional)</span>
          ) : null}
        </label>
      ) : null}
      <div className="relative">
        <select
          id={selectId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`block min-h-10 w-full appearance-none rounded-lg border bg-surface px-3 py-2 pr-9 text-sm text-ink shadow-xs outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:cursor-not-allowed disabled:bg-canvas disabled:text-ink-muted ${
            error
              ? 'border-danger-600 focus:border-danger-600 focus:ring-danger-100'
              : 'border-border hover:border-ink-subtle'
          } ${className}`}
          {...props}
        >
          {children}
        </select>
        <Icon
          name="chevron-down"
          size={16}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted"
        />
      </div>
      {error ? (
        <p id={errorId} role="alert" className="flex items-start gap-1 text-xs text-danger-700">
          <Icon name="alert-triangle" size={14} className="mt-0.5" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

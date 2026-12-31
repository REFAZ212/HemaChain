import type { ReactNode } from 'react';
import { Icon } from './icons.js';

export interface FormFieldProps {
  label?: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  hint,
  error,
  required = false,
  optional = false,
  children,
  className = '',
}: FormFieldProps) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label ? (
        <label htmlFor={htmlFor} className="block text-sm font-medium text-ink">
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
      {children}
      {error ? (
        <p role="alert" className="flex items-start gap-1 text-xs text-danger-700">
          <Icon name="alert-triangle" size={14} className="mt-0.5" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="text-xs text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}

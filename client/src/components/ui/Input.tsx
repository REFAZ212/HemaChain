import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { Icon } from './icons.js';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  leadingIcon?: ReactNode;
  trailingAction?: ReactNode;
}

export function Input({
  label,
  error,
  hint,
  optional = false,
  leadingIcon,
  trailingAction,
  id,
  className = '',
  required,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <div className="space-y-1.5">
      {label ? (
        <label htmlFor={inputId} className="block text-sm font-medium text-ink">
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
        {leadingIcon ? (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-ink-muted">
            {leadingIcon}
          </span>
        ) : null}
        <input
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`block min-h-10 w-full rounded-lg border bg-surface px-3 py-2 text-sm text-ink shadow-xs outline-none transition placeholder:text-ink-subtle focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:cursor-not-allowed disabled:bg-canvas disabled:text-ink-muted ${
            leadingIcon ? 'pl-9' : ''
          } ${trailingAction ? 'pr-11' : ''} ${
            error
              ? 'border-danger-600 focus:border-danger-600 focus:ring-danger-100'
              : 'border-border hover:border-ink-subtle'
          } ${className}`}
          {...props}
        />
        {trailingAction ? (
          <span className="absolute inset-y-0 right-1 flex items-center">{trailingAction}</span>
        ) : null}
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

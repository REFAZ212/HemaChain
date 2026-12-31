import type { ComponentPropsWithRef, ReactNode } from 'react';
import { Icon } from './icons.js';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'danger'
  | 'danger-outline';

export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-500 font-bold text-white hover:bg-brand-600 active:bg-brand-700 disabled:hover:bg-brand-500',
  secondary:
    'border border-border bg-surface text-ink hover:bg-canvas disabled:hover:bg-surface',
  ghost: 'text-ink-muted hover:bg-canvas hover:text-ink disabled:hover:bg-transparent',
  danger:
    'bg-ink text-white hover:bg-ink-muted active:bg-ink disabled:hover:bg-ink',
  'danger-outline':
    'border border-ink/20 bg-surface text-ink hover:bg-canvas disabled:hover:bg-surface',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-8 gap-1.5 px-2.5 py-1 text-xs',
  md: 'min-h-10 gap-2 px-3.5 py-2 text-sm',
  lg: 'min-h-11 gap-2 px-4 py-2.5 text-sm',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  leftIcon,
  className = '',
  type = 'button',
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center rounded-lg font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50 ${variantClasses[variant]} ${sizeClasses[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {loading ? (
        <Icon name="loader" size={16} className="animate-spin" />
      ) : (
        leftIcon
      )}
      {children}
    </button>
  );
}

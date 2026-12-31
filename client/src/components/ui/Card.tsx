import type { HTMLAttributes, ReactNode } from 'react';

export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: CardPadding;
  header?: ReactNode;
  footer?: ReactNode;
  as?: 'div' | 'section' | 'article';
}

const paddingClasses: Record<CardPadding, string> = {
  none: '',
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-5',
};

export function Card({
  padding = 'md',
  header,
  footer,
  as: Element = 'div',
  className = '',
  children,
  ...props
}: CardProps) {
  return (
    <Element
      className={`rounded-card border border-border bg-surface shadow-card ${className}`}
      {...props}
    >
      {header ? (
        <div className={`border-b border-border ${padding === 'none' ? 'p-4' : paddingClasses[padding]}`}>
          {header}
        </div>
      ) : null}
      <div className={paddingClasses[padding]}>{children}</div>
      {footer ? (
        <div
          className={`border-t border-border ${padding === 'none' ? 'p-4' : paddingClasses[padding]}`}
        >
          {footer}
        </div>
      ) : null}
    </Element>
  );
}

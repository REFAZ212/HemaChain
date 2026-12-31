export interface LogoMarkProps {
  size?: number;
  className?: string;
  label?: string;
}

export function LogoMark({ size = 36, className = '', label }: LogoMarkProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white ${className}`}
      style={{ width: size, height: size }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <svg
        viewBox="0 0 40 40"
        width={Math.round(size * 0.72)}
        height={Math.round(size * 0.72)}
        fill="none"
        focusable="false"
      >
        <path
          d="M20 4.6c5 6.4 9.4 11.8 9.4 17.3a9.4 9.4 0 0 1-18.8 0C10.6 16.4 15 11 20 4.6Z"
          fill="currentColor"
        />
        <path
          d="M20 14.2c-2.6 3.3-4.7 6.2-4.7 8.9a4.7 4.7 0 0 0 9.4 0c0-2.7-2.1-5.6-4.7-8.9Z"
          className="fill-brand-500"
        />
      </svg>
    </span>
  );
}

import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { fetchExcursions } from '../../api/excursion.js';
import { fetchExpiringComponents } from '../../api/expiry.js';
import type { PublicUser, Role, RuntimeConfig } from '../../api/types.js';
import { canAccessFeature, isFeatureActive } from '../../lib/feature-gating.js';
import { formatLongDateJakarta } from '../../lib/format.js';
import { ROLE_LABELS } from '../../lib/domain-labels.js';
import { Icon } from '../ui/icons.js';

interface TopbarProps {
  config: RuntimeConfig;
  user: PublicUser;
  pageTitle: string;
  pageGroup: string;
  onOpenMobileNav: () => void;
  onLogout: () => void;
}

function initialsOf(name: string, email: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
  }
  if (parts[0]) return parts[0].slice(0, 2).toUpperCase();
  return email.slice(0, 2).toUpperCase();
}

function NotificationButton({
  config,
  roles,
}: {
  config: RuntimeConfig;
  roles: Role[];
}) {
  const showExcursions =
    isFeatureActive(config, 'excursionAlert') && canAccessFeature('excursionAlert', roles);
  const showExpiring =
    isFeatureActive(config, 'expiryAlert') && canAccessFeature('expiryAlert', roles);

  const excursionsQuery = useQuery({
    queryKey: ['excursions'],
    queryFn: fetchExcursions,
    enabled: showExcursions,
    staleTime: 30_000,
  });
  const expiringQuery = useQuery({
    queryKey: ['expiring-components'],
    queryFn: fetchExpiringComponents,
    enabled: showExpiring,
    staleTime: 30_000,
  });

  const excursionCount = showExcursions ? (excursionsQuery.data?.length ?? 0) : 0;
  const expiryCount = showExpiring ? (expiringQuery.data?.data.length ?? 0) : 0;
  const totalCount = excursionCount + expiryCount;

  const target =
    showExcursions && excursionCount > 0
      ? '/fitur/excursionAlert'
      : showExpiring && expiryCount > 0
        ? '/fitur/expiryAlert'
        : showExcursions
          ? '/fitur/excursionAlert'
          : showExpiring
            ? '/fitur/expiryAlert'
            : null;

  const className =
    'relative inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500';
  const label = totalCount > 0 ? `${totalCount} notifikasi` : 'Notifikasi';

  const content = (
    <>
      <Icon name="bell" size={20} />
      {totalCount > 0 ? (
        <span
          className="absolute -right-0.5 -top-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-brand-500 px-1 text-[10px] font-bold leading-4 text-white"
          aria-hidden="true"
        >
          {totalCount > 99 ? '99+' : totalCount}
        </span>
      ) : null}
      <span className="sr-only">{label}</span>
    </>
  );

  if (!target) {
    return (
      <span className={`${className} cursor-default`} aria-label="Tidak ada notifikasi" title="Tidak ada notifikasi">
        {content}
      </span>
    );
  }

  return (
    <Link to={target} className={className} aria-label={label} title={label}>
      {content}
    </Link>
  );
}

function UserMenu({
  user,
  onLogout,
}: {
  user: PublicUser;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const initials = initialsOf(user.name, user.email);
  const roleSummary = user.roles.map((role) => ROLE_LABELS[role]).join(', ');

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Menu akun ${user.name}`}
        className="flex items-center gap-2 rounded-full p-0.5 pr-2 text-left transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
      >
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white">
          {initials}
        </span>
        <span className="hidden min-w-0 lg:block">
          <span className="block max-w-32 truncate text-xs font-semibold text-ink">
            {user.name}
          </span>
          <span className="block max-w-32 truncate text-[11px] text-ink-muted">
            {roleSummary}
          </span>
        </span>
        <Icon name="chevron-down" size={14} className="hidden text-ink-muted lg:block" />
      </button>
      {open ? (
        <div
          role="menu"
          aria-label="Menu akun"
          className="absolute right-0 top-full z-40 mt-2 w-64 rounded-card border border-border bg-surface p-2 shadow-dialog"
        >
          <div className="border-b border-border px-2 pb-3 pt-1">
            <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
            <p className="truncate text-xs text-ink-muted">{user.email}</p>
            <div className="mt-2 flex flex-wrap gap-1">
              {user.roles.map((role) => (
                <span
                  key={role}
                  className="inline-flex rounded-full border border-border bg-canvas px-2 py-0.5 text-[11px] font-semibold text-ink-muted"
                >
                  {ROLE_LABELS[role]}
                </span>
              ))}
            </div>
          </div>
          <div className="pt-1">
            <Link
              to="/tentang"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm text-ink transition-colors hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            >
              <Icon name="info" size={16} />
              Tentang produk
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm font-semibold text-ink transition-colors hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            >
              <Icon name="logout" size={16} />
              Keluar
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function Topbar({
  config,
  user,
  pageTitle,
  pageGroup,
  onOpenMobileNav,
  onLogout,
}: TopbarProps) {
  const dateText = formatLongDateJakarta();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-canvas/90 backdrop-blur">
      <div className="flex items-center gap-2 px-4 py-3 sm:gap-3 lg:px-6">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Buka navigasi"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 lg:hidden"
        >
          <Icon name="menu" size={20} />
        </button>

        <div className="min-w-0 flex-1">
          <nav aria-label="Breadcrumb" className="hidden text-xs text-ink-muted sm:block">
            <span>HemaChain</span>
            <span aria-hidden="true" className="mx-1.5">
              /
            </span>
            <span className="font-medium text-ink">{pageGroup}</span>
          </nav>
          <h1 className="truncate text-base font-bold tracking-tight text-ink sm:text-lg">
            {pageTitle}
          </h1>
          <p className="mt-0.5 truncate text-[11px] text-ink-muted md:hidden">{dateText}</p>
        </div>

        <span className="hidden items-center gap-2 text-xs font-medium text-ink-muted md:inline-flex">
          <Icon name="calendar" size={14} />
          {dateText}
        </span>

        <NotificationButton config={config} roles={user.roles} />
        <UserMenu user={user} onLogout={onLogout} />
      </div>
    </header>
  );
}

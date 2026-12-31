import { useId, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router';
import type { Role, RuntimeConfig } from '../../api/types.js';
import { buildSidebarGroups, isSidebarItemActive } from '../../lib/navigation.js';
import { Icon } from '../ui/icons.js';
import { LogoMark } from '../ui/Logo.js';
import { useDialogFocus } from '../ui/useDialog.js';

interface SidebarContentProps {
  config: RuntimeConfig;
  roles: Role[];
  collapsed: boolean;
  mobile?: boolean;
  onNavigate?: () => void;
  onToggleCollapse?: () => void;
  onCloseMobile?: () => void;
  onLogout: () => void;
}

function SidebarContent({
  config,
  roles,
  collapsed,
  mobile = false,
  onNavigate,
  onToggleCollapse,
  onCloseMobile,
  onLogout,
}: SidebarContentProps) {
  const location = useLocation();
  const [search, setSearch] = useState('');
  const searchId = useId();
  const groups = useMemo(() => buildSidebarGroups(config, roles), [config, roles]);
  const filteredGroups = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return groups;
    return groups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => item.label.toLowerCase().includes(keyword)),
      }))
      .filter((group) => group.items.length > 0);
  }, [groups, search]);

  return (
    <div className="flex h-full w-full flex-col bg-sidebar text-sidebar-text">
      <div className={`relative flex flex-col gap-3 px-3 pt-4 ${collapsed ? 'items-center' : ''}`}>
        <div className={`flex min-w-0 items-center gap-3 ${collapsed ? 'flex-col' : 'pr-9'}`}>
          <LogoMark size={collapsed ? 32 : 38} />
          {!collapsed ? (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-white">HemaChain</p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex rounded-full border border-brand-400/30 bg-brand-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-100">
                  {config.facilityType}
                </span>
              </div>
              <p className="mt-1 truncate text-[11px] text-sidebar-muted" title={config.product}>
                {config.product}
              </p>
            </div>
          ) : null}
        </div>
        {mobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup navigasi"
            className="absolute right-2 top-3 inline-flex h-8 w-8 items-center justify-center rounded-md text-sidebar-muted transition-colors hover:bg-sidebar-raised hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-300"
          >
            <Icon name="x" size={18} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Bentangkan sidebar' : 'Ciutkan sidebar'}
            title={collapsed ? 'Bentangkan sidebar' : 'Ciutkan sidebar'}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-md text-sidebar-muted transition-colors hover:bg-sidebar-raised hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-300 ${collapsed ? '' : 'absolute right-2 top-4'}`}
          >
            <Icon
              name="sidebar"
              size={18}
              className={collapsed ? 'rotate-180' : ''}
            />
          </button>
        )}
      </div>

      {!collapsed ? (
        <div className="px-3 pb-2 pt-4">
          <label htmlFor={searchId} className="sr-only">
            Cari menu
          </label>
          <div className="relative">
            <Icon
              name="search"
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sidebar-muted"
            />
            <input
              id={searchId}
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari menu"
              className="w-full rounded-lg border border-sidebar-border bg-sidebar-raised py-2 pl-9 pr-3 text-sm text-sidebar-text outline-none transition placeholder:text-sidebar-muted focus:border-brand-400 focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
        </div>
      ) : null}

      <nav
        aria-label="Navigasi utama"
        className="min-h-0 flex-1 overflow-y-auto px-3 py-3"
      >
        {filteredGroups.length === 0 ? (
          <p className="px-2 py-3 text-xs text-sidebar-muted">Menu tidak ditemukan.</p>
        ) : (
          filteredGroups.map((group) => (
            <div key={group.label} className="mb-4 last:mb-0">
              {collapsed ? (
                <div className="mx-2 mb-2 border-t border-sidebar-border" />
              ) : (
                <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-[0.16em] text-sidebar-muted">
                  {group.label}
                </p>
              )}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isSidebarItemActive(
                    item.to,
                    location.pathname,
                    location.hash,
                  );
                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        onClick={onNavigate}
                        aria-current={active ? 'page' : undefined}
                        title={collapsed ? item.label : undefined}
                        className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-300 ${
                          collapsed ? 'justify-center' : ''
                        } ${
                          active
                            ? 'bg-brand-500/15 font-semibold text-white'
                            : 'text-sidebar-muted hover:bg-sidebar-raised hover:text-white'
                        }`}
                      >
                        {active ? (
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-brand-400"
                          />
                        ) : null}
                        <Icon
                          name={item.icon}
                          size={18}
                          className={
                            active
                              ? 'text-brand-200'
                              : 'text-sidebar-muted group-hover:text-sidebar-text'
                          }
                        />
                        {collapsed ? (
                          <span className="sr-only">{item.label}</span>
                        ) : (
                          <span className="truncate">{item.label}</span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <button
          type="button"
          onClick={onLogout}
          aria-label="Keluar"
          title={collapsed ? 'Keluar' : undefined}
          className={`flex w-full items-center gap-3 rounded-lg bg-brand-500 px-3 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-300 ${
            collapsed ? 'justify-center px-0' : ''
          }`}
        >
          <Icon name="logout" size={18} />
          {!collapsed ? <span>Keluar</span> : null}
        </button>
      </div>
    </div>
  );
}

interface DesktopSidebarProps {
  config: RuntimeConfig;
  roles: Role[];
  collapsed: boolean;
  onToggleCollapse: () => void;
  onLogout: () => void;
}

export function DesktopSidebar({
  config,
  roles,
  collapsed,
  onToggleCollapse,
  onLogout,
}: DesktopSidebarProps) {
  return (
    <aside
      className={`hidden h-full shrink-0 transition-[width] duration-200 lg:flex ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      <div className="h-full w-full overflow-hidden">
        <SidebarContent
          config={config}
          roles={roles}
          collapsed={collapsed}
          onToggleCollapse={onToggleCollapse}
          onLogout={onLogout}
        />
      </div>
    </aside>
  );
}

interface MobileSidebarProps {
  open: boolean;
  config: RuntimeConfig;
  roles: Role[];
  onClose: () => void;
  onLogout: () => void;
}

export function MobileSidebar({
  open,
  config,
  roles,
  onClose,
  onLogout,
}: MobileSidebarProps) {
  const containerRef = useDialogFocus(open, onClose);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm lg:hidden"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Navigasi utama"
        tabIndex={-1}
        className="animate-drawer-in h-full w-72 max-w-[86vw] overflow-hidden shadow-dialog outline-none"
      >
        <SidebarContent
          config={config}
          roles={roles}
          collapsed={false}
          mobile
          onNavigate={onClose}
          onCloseMobile={onClose}
          onLogout={onLogout}
        />
      </div>
    </div>,
    document.body,
  );
}

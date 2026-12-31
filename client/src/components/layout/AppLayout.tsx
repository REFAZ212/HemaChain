import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { useAuth } from '../../auth/AuthContext.js';
import { useConfig } from '../../config/ConfigContext.js';
import { getPageMeta } from '../../lib/navigation.js';
import { ExcursionAlertBanner } from '../ExcursionAlertBanner.js';
import { DesktopSidebar, MobileSidebar } from './Sidebar.js';
import { Topbar } from './Topbar.js';

const COLLAPSE_STORAGE_KEY = 'hemachain:sidebar-collapsed';

function readCollapsedPreference(): boolean {
  try {
    return window.localStorage.getItem(COLLAPSE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const { config } = useConfig();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(readCollapsedPreference);
  const [mobileOpen, setMobileOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    try {
      window.localStorage.setItem(COLLAPSE_STORAGE_KEY, String(collapsed));
    } catch {
      // Preferensi sidebar opsional; abaikan bila penyimpanan tidak tersedia.
    }
  }, [collapsed]);

  useEffect(() => {
    if (!location.hash) {
      scrollRef.current?.scrollTo({ top: 0 });
      return;
    }
    const id = decodeURIComponent(location.hash.slice(1));
    const target = document.getElementById(id);
    if (target) target.scrollIntoView({ block: 'start' });
  }, [location.pathname, location.hash]);

  const pageMeta = getPageMeta(location.pathname, location.hash);

  useEffect(() => {
    document.title = `${pageMeta.title} · HemaChain`;
  }, [pageMeta.title]);

  if (!config || !user) return null;

  const roles = user.roles;

  return (
    <div className="flex h-dvh overflow-hidden bg-canvas">
      <DesktopSidebar
        config={config}
        roles={roles}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((current) => !current)}
        onLogout={logout}
      />
      <div
        ref={scrollRef}
        className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overflow-x-hidden"
      >
        <Topbar
          config={config}
          user={user}
          pageTitle={pageMeta.title}
          pageGroup={pageMeta.group}
          onOpenMobileNav={() => setMobileOpen(true)}
          onLogout={logout}
        />
        <main className="mx-auto w-full max-w-[1500px] flex-1 space-y-4 px-4 py-5 lg:px-6 lg:py-6">
          <ExcursionAlertBanner />
          <Outlet />
        </main>
      </div>
      <MobileSidebar
        open={mobileOpen}
        config={config}
        roles={roles}
        onClose={() => setMobileOpen(false)}
        onLogout={logout}
      />
    </div>
  );
}

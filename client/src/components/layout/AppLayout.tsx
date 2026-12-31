import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../../auth/AuthContext.js';
import { useConfig } from '../../config/ConfigContext.js';
import { buildNavigation } from '../../lib/feature-gating.js';
import { ExcursionAlertBanner } from '../ExcursionAlertBanner.js';
import { Button } from '../ui/Button.js';

export function AppLayout() {
  const { user, logout } = useAuth();
  const { config } = useConfig();
  if (!config) return null;

  const navigation = buildNavigation(config, user?.roles ?? []);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="text-lg font-bold text-red-700">HemaChain</p>
            <p className="truncate text-xs text-slate-500">{config.product}</p>
          </div>
          <div className="flex min-w-0 items-center gap-3">
            <div className="min-w-0 text-right">
              <p className="truncate text-sm font-medium text-slate-800">{user?.name}</p>
              <p className="truncate text-xs text-slate-500">{user?.email}</p>
            </div>
            <Button variant="secondary" onClick={logout}>
              Keluar
            </Button>
          </div>
        </div>
        <nav aria-label="Navigasi utama" className="border-t border-slate-100">
          <div className="mx-auto flex max-w-6xl flex-wrap gap-1 px-4 py-2">
            {navigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-red-50 text-red-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
        <ExcursionAlertBanner />
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}

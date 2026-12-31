import type { PropsWithChildren } from 'react';
import { Navigate, Outlet } from 'react-router';
import { errorMessage } from '../api/client.js';
import type { Role } from '../api/types.js';
import { useAuth } from '../auth/AuthContext.js';
import { useConfig } from '../config/ConfigContext.js';
import { Button } from '../components/ui/Button.js';

export function RequireAuth() {
  const { isAuthenticated } = useAuth();
  const { config, isLoading, error, refetch } = useConfig();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-sm text-ink-muted">
        Memuat konfigurasi produk...
      </div>
    );
  }
  if (error || !config) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="w-full max-w-md rounded-card border border-danger-200 bg-surface p-5 shadow-card">
          <h1 className="text-base font-semibold text-ink">
            Konfigurasi tidak dapat dimuat
          </h1>
          <p className="mt-2 text-sm text-danger-700">{errorMessage(error)}</p>
          <Button className="mt-4" onClick={refetch}>
            Coba lagi
          </Button>
        </div>
      </div>
    );
  }
  return <Outlet />;
}

export function RequireRoles({
  allow,
  children,
}: PropsWithChildren<{ allow: Role[] }>) {
  const { user } = useAuth();
  if (!user || !user.roles.some((role) => allow.includes(role))) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

export function RequireAdmin({ children }: PropsWithChildren) {
  return <RequireRoles allow={['ADMIN']}>{children}</RequireRoles>;
}

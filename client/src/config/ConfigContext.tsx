import { useQuery } from '@tanstack/react-query';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type PropsWithChildren,
} from 'react';
import { ApiError } from '../api/client.js';
import { fetchConfig } from '../api/config.js';
import type { RuntimeConfig } from '../api/types.js';
import { useAuth } from '../auth/AuthContext.js';

interface ConfigContextValue {
  config: RuntimeConfig | null;
  isLoading: boolean;
  error: unknown;
  refetch: () => void;
}

const ConfigContext = createContext<ConfigContextValue | undefined>(undefined);

export function ConfigProvider({ children }: PropsWithChildren) {
  const { isAuthenticated, logout } = useAuth();
  const query = useQuery({
    queryKey: ['config'],
    queryFn: fetchConfig,
    enabled: isAuthenticated,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      logout();
    }
  }, [query.error, logout]);

  const value = useMemo<ConfigContextValue>(
    () => ({
      config: query.data ?? null,
      isLoading: isAuthenticated && query.isLoading,
      error: query.error,
      refetch: () => {
        void query.refetch();
      },
    }),
    [query, isAuthenticated],
  );

  return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>;
}

export function useConfig(): ConfigContextValue {
  const context = useContext(ConfigContext);
  if (!context) throw new Error('useConfig harus dipakai di dalam ConfigProvider');
  return context;
}

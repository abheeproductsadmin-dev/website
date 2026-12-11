import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, onAuthProblem } from './api';

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: 'owner' | 'staff';
  mustChangePassword: boolean;
}

interface AuthValue {
  admin: AdminUser | null;
  checking: boolean;
  setAdmin: (a: AdminUser | null) => void;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await api<{ admin: AdminUser }>('/auth/me');
      setAdmin(data.admin);
    } catch {
      setAdmin(null);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(
    () =>
      onAuthProblem((status, code) => {
        if (status === 401) setAdmin(null);
        if (code === 'MUST_CHANGE_PASSWORD') setAdmin((a) => (a ? { ...a, mustChangePassword: true } : a));
      }),
    []
  );

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    setAdmin(null);
  }, []);

  return <AuthContext.Provider value={{ admin, checking, setAdmin, refresh, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

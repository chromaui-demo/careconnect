import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, type AuthUser } from '@careconnect/api-client';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  demoLogin: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    localStorage.removeItem('cc_portal_token');
    api
      .me()
      .then(({ user }) => setUser(user))
      // No session yet. Leave the user as is: a sign-in can finish before this
      // check returns, and clearing it here would sign that person out again.
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const { user } = await api.login(email, password);
    setUser(user);
  };
  const demoLogin = async (email: string) => {
    const { user } = await api.demoLogin(email);
    setUser(user);
  };
  const logout = async () => {
    try {
      await api.logout();
      setUser(null);
    } catch {
      window.alert('Sign out failed. Retry or stop the local API to end all sessions.');
    }
  };

  return <AuthContext.Provider value={{ user, loading, login, demoLogin, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

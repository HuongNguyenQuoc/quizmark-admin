import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import {
  adminApi,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
  type AdminProfile
} from "../lib/adminApi";

interface AuthContextValue {
  admin: AdminProfile | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  setAdmin: (next: AdminProfile) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    setStoredToken(null);
    setAdmin(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setAdmin(null);
      setLoading(false);
      return;
    }
    try {
      const me = await adminApi.getMe();
      setAdmin(me);
    } catch {
      setStoredToken(null);
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    void refreshProfile();
    return () => setUnauthorizedHandler(null);
  }, [logout, refreshProfile]);

  const login = useCallback(async (username: string, password: string) => {
    const res = await adminApi.login(username, password);
    setStoredToken(res.token);
    setAdmin(res.admin);
  }, []);

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout, refreshProfile, setAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

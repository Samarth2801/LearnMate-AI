import React, { createContext, useContext, useEffect, useState } from "react";
import { apiRequest, getToken, setToken } from "../api/client";
import type { SystemStatus, User } from "../types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  systemStatus: SystemStatus | null;
  loginWithToken: (token: string, user: User) => void;
  refreshUser: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  systemStatus: null,
  loginWithToken: () => {},
  refreshUser: async () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);

  const refreshUser = async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const [me, status] = await Promise.all([
        apiRequest<User>("/api/auth/me"),
        apiRequest<SystemStatus>("/api/profile/system-status").catch(() => null),
      ]);
      setUser(me);
      if (status) setSystemStatus(status);
    } catch {
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
    const handleUnauth = () => {
      setUser(null);
      setSystemStatus(null);
    };
    window.addEventListener("learnmate:unauthorized", handleUnauth);
    return () => window.removeEventListener("learnmate:unauthorized", handleUnauth);
  }, []);

  const loginWithToken = (token: string, u: User) => {
    setToken(token);
    setUser(u);
    apiRequest<SystemStatus>("/api/profile/system-status")
      .then(setSystemStatus)
      .catch(() => {});
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setSystemStatus(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, systemStatus, loginWithToken, refreshUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

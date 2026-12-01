"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { ApiError, getMe, login, logout as apiLogout, signup } from "./api";
import type { AuthSession, AuthUser } from "./types";

const TOKEN_STORAGE_KEY = "oceanlab_access_token";

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  setSession: (session: AuthSession) => void;
  setTokenFromCallback: (token: string) => Promise<AuthUser | null>;
  loginWithCredentials: (email: string, password: string) => Promise<AuthUser>;
  signupWithCredentials: (email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  clearSession: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = useCallback(() => {
    setToken(null);
    setUser(null);
    if (typeof window !== "undefined") {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }, []);

  const setSession = useCallback((session: AuthSession) => {
    setToken(session.accessToken);
    setUser(session.user);
    if (typeof window !== "undefined") {
      localStorage.setItem(TOKEN_STORAGE_KEY, session.accessToken);
    }
  }, []);

  const setTokenFromCallback = useCallback(
    async (accessToken: string): Promise<AuthUser | null> => {
      try {
        const res = await getMe(accessToken);
        setSession({ accessToken, user: res.user });
        return res.user;
      } catch {
        clearSession();
        return null;
      }
    },
    [clearSession, setSession],
  );

  useEffect(() => {
    let active = true;

    async function hydrate() {
      if (typeof window === "undefined") return;
      const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!savedToken) {
        if (active) setIsLoading(false);
        return;
      }

      try {
        const res = await getMe(savedToken);
        if (active) {
          setToken(savedToken);
          setUser(res.user);
        }
      } catch (err) {
        if (active) {
          if (err instanceof ApiError && err.status === 401) {
            clearSession();
          } else {
            // Keep token if backend was momentarily unreachable, but clear user until verified
            setToken(savedToken);
          }
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    hydrate();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const loginWithCredentials = useCallback(
    async (email: string, password: string) => {
      const res = await login(email, password);
      setSession(res.session);
      return res.session.user;
    },
    [setSession],
  );

  const signupWithCredentials = useCallback(
    async (email: string, password: string) => {
      const res = await signup(email, password);
      setSession(res.session);
      return res.session.user;
    },
    [setSession],
  );

  const logout = useCallback(async () => {
    const activeToken = token;
    clearSession();
    try {
      await apiLogout(activeToken);
    } catch {
      // Stateless JWT logout; local removal is authoritative
    }
  }, [clearSession, token]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isLoading,
      setSession,
      setTokenFromCallback,
      loginWithCredentials,
      signupWithCredentials,
      logout,
      clearSession,
    }),
    [
      user,
      token,
      isLoading,
      setSession,
      setTokenFromCallback,
      loginWithCredentials,
      signupWithCredentials,
      logout,
      clearSession,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}

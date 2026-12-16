import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  authService,
  TOKEN_STORAGE_KEY,
  REFRESH_STORAGE_KEY,
  USER_STORAGE_KEY,
} from '../api';

const AuthContext = createContext(null);

function normalizeRole(role) {
  if (role === 'SUPER_ADMIN') return 'ADMIN';
  if (role === 'ROUTE_MANAGER' || role === 'ACCOUNTANT') return 'SUB_ADMIN';
  return role || '';
}

function getStoredSession() {
  try {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token || token === 'demo-jwt-access-token') {
      return { token: null, user: null };
    }
    const rawUser = localStorage.getItem(USER_STORAGE_KEY);
    if (!rawUser) return { token, user: null };
    const parsed = JSON.parse(rawUser);
    return { token, user: { ...parsed, role: normalizeRole(parsed.role) } };
  } catch {
    return { token: null, user: null };
  }
}

export function AuthProvider({ children }) {
  const initialSession = getStoredSession();
  const [user, setUser] = useState(initialSession.user);
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(initialSession.token && initialSession.user));
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(Boolean(initialSession.token));

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(REFRESH_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setUser(null);
    setIsAuthenticated(false);
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  useEffect(() => {
    const handleForceLogout = () => clearSession();
    window.addEventListener('auth:logout', handleForceLogout);
    return () => window.removeEventListener('auth:logout', handleForceLogout);
  }, [clearSession]);

  useEffect(() => {
    const { token } = getStoredSession();
    if (!token) {
      clearSession();
      setInitializing(false);
      return;
    }

    let active = true;
    authService
      .fetchProfile()
      .then((profile) => {
        if (!active || !profile) return;
        const normalized = { ...profile, role: normalizeRole(profile.role) };
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(normalized));
        setUser(normalized);
        setIsAuthenticated(true);
      })
      .catch(() => {
        if (active) clearSession();
      })
      .finally(() => {
        if (active) setInitializing(false);
      });

    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(async (credentials) => {
    setLoading(true);
    try {
      const data = await authService.login({ ...credentials, portal: 'admin' });
      if (data?.accessToken) {
        localStorage.setItem(TOKEN_STORAGE_KEY, data.accessToken);
      }
      if (data?.refreshToken) {
        localStorage.setItem(REFRESH_STORAGE_KEY, data.refreshToken);
      }
      if (data?.user) {
        const normalized = { ...data.user, role: normalizeRole(data.user.role) };
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(normalized));
        setUser(normalized);
        setIsAuthenticated(true);
      }
      return data;
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        loading,
        initializing,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}

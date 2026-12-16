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
  return role || 'ADMIN';
}

const DEFAULT_DEMO_USER = {
  id: 'ST-01',
  name: 'Karthik Velan',
  email: 'karthik@milktransportcrm.in',
  role: 'ADMIN',
  avatarInitials: 'KV',
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return { ...parsed, role: normalizeRole(parsed.role) };
      }
    } catch {
      // ignore invalid JSON
    }
    return DEFAULT_DEMO_USER;
  });

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    if (localStorage.getItem('mtcrm_logged_out') === 'true') {
      return false;
    }
    return Boolean(localStorage.getItem(TOKEN_STORAGE_KEY) || localStorage.getItem(USER_STORAGE_KEY) || true);
  });
  const [loading, setLoading] = useState(false);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(REFRESH_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    localStorage.setItem('mtcrm_logged_out', 'true');
    setUser(null);
    setIsAuthenticated(false);
  }, []);

  useEffect(() => {
    const handleForceLogout = () => logout();
    window.addEventListener('auth:logout', handleForceLogout);
    return () => window.removeEventListener('auth:logout', handleForceLogout);
  }, [logout]);

  const login = useCallback(async (credentials) => {
    setLoading(true);
    try {
      const data = await authService.login(credentials);
      localStorage.removeItem('mtcrm_logged_out');
      if (data?.accessToken) {
        localStorage.setItem(TOKEN_STORAGE_KEY, data.accessToken);
      }
      if (data?.refreshToken) {
        localStorage.setItem(REFRESH_STORAGE_KEY, data.refreshToken);
      }
      if (data?.user) {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
        setUser(data.user);
        setIsAuthenticated(true);
      }
      return data;
    } finally {
      setLoading(false);
    }
  }, []);

  const switchDemoRole = useCallback((roleName) => {
    const roleProfiles = {
      ADMIN: { id: 'ST-01', name: 'Karthik Velan', email: 'karthik@milktransportcrm.in', role: 'ADMIN', avatarInitials: 'KV' },
      SUB_ADMIN: { id: 'ST-03', name: 'Divya Bharathi', email: 'divya@milktransportcrm.in', role: 'SUB_ADMIN', avatarInitials: 'DB' },
    };
    const nextUser = roleProfiles[normalizeRole(roleName)] || DEFAULT_DEMO_USER;
    localStorage.setItem(TOKEN_STORAGE_KEY, 'demo-jwt-access-token');
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
    setIsAuthenticated(true);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        loading,
        login,
        logout,
        switchDemoRole,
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

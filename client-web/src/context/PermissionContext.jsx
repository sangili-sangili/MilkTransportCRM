import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { MENU_DEFINITIONS, rbacService } from '../api';
import { useAuth } from './AuthContext';

const PermissionContext = createContext(null);

export function PermissionProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setRoles([]);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    rbacService
      .getRoles()
      .then((data) => {
        if (active && Array.isArray(data)) {
          setRoles(data);
        }
      })
      .catch(() => {
        if (active) setRoles([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const currentRole = useMemo(() => {
    if (!user?.role) return null;
    return roles.find((r) => r.name === user.role) || null;
  }, [roles, user?.role]);

  const can = useCallback(
    (menuKey, action = 'view') => {
      const permissionsSource = currentRole?.permissions || user?.permissions;
      if (permissionsSource?.[menuKey]) {
        return Boolean(permissionsSource[menuKey][action]);
      }
      if (user?.role === 'ADMIN') return true;
      return false;
    },
    [currentRole, user?.permissions, user?.role]
  );

  const visibleMenus = useMemo(() => {
    return MENU_DEFINITIONS.filter((m) => can(m.key, 'view'));
  }, [can]);

  const updateRolePermissions = useCallback(async (roleId, updatedPermissions) => {
    const saved = await rbacService.updateRolePermissions(roleId, updatedPermissions);
    setRoles((prev) =>
      prev.map((r) =>
        r.id === roleId ? { ...r, permissions: saved?.permissions || updatedPermissions } : r
      )
    );
  }, []);

  return (
    <PermissionContext.Provider
      value={{
        roles,
        currentRole,
        visibleMenus,
        loading,
        can,
        updateRolePermissions,
      }}
    >
      {children}
    </PermissionContext.Provider>
  );
}

export function usePermissionContext() {
  const ctx = useContext(PermissionContext);
  if (!ctx) {
    throw new Error('usePermissionContext must be used inside a PermissionProvider');
  }
  return ctx;
}

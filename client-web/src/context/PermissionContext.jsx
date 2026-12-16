import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_ROLES, MENU_DEFINITIONS, rbacService } from '../api';
import { useAuth } from './AuthContext';

const PermissionContext = createContext(null);

export function PermissionProvider({ children }) {
  const { user } = useAuth();
  const [roles, setRoles] = useState(INITIAL_ROLES);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    rbacService
      .getRoles()
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setRoles(data);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentRole = useMemo(() => {
    const roleName = user?.role || 'ADMIN';
    return roles.find((r) => r.name === roleName) || null;
  }, [roles, user?.role]);

  const can = useCallback(
    (menuKey, action = 'view') => {
      if (!currentRole?.permissions) return false;
      const menuPerm = currentRole.permissions[menuKey];
      if (!menuPerm) return false;
      return Boolean(menuPerm[action]);
    },
    [currentRole]
  );

  const visibleMenus = useMemo(() => {
    return MENU_DEFINITIONS.filter((m) => can(m.key, 'view'));
  }, [can]);

  const updateRolePermissions = useCallback(async (roleId, updatedPermissions) => {
    await rbacService.updateRolePermissions(roleId, updatedPermissions);
    setRoles((prev) =>
      prev.map((r) => (r.id === roleId ? { ...r, permissions: updatedPermissions } : r))
    );
  }, []);

  const addRole = useCallback((newRole) => {
    setRoles((prev) => [...prev, newRole]);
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
        addRole,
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

import { usePermissionContext } from '../context';

/**
 * Convenience hook for checking RBAC permissions on a module/menu key.
 */
export function usePermission(menuKey) {
  const { can, currentRole, visibleMenus } = usePermissionContext();

  if (!menuKey) {
    return { can, currentRole, visibleMenus };
  }

  return {
    canView: can(menuKey, 'view'),
    canCreate: can(menuKey, 'create'),
    canEdit: can(menuKey, 'edit'),
    canDelete: can(menuKey, 'delete'),
    canApprove: can(menuKey, 'approve'),
    can,
    currentRole,
  };
}

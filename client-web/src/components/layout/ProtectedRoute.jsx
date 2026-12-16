import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert, LogOut } from 'lucide-react';
import { ADMIN_PANEL_ROLES } from '../../api';
import { useAuth } from '../../context';
import { usePermission } from '../../hooks';

export function ProtectedRoute({ children, menuKey }) {
  const { isAuthenticated, user, logout, switchDemoRole } = useAuth();
  const { can } = usePermission();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!ADMIN_PANEL_ROLES.includes(user?.role)) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg-canvas)]">
        <div className="max-w-md w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center shadow-lg">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-[var(--text-primary)] mb-1">Admin Panel Access Restricted</h2>
          <p className="text-sm text-[var(--text-secondary)] mb-5">
            Your account role (<span className="font-semibold text-[var(--text-primary)]">{user?.role || 'Unknown'}</span>) is for the mobile app only.
            Web Admin Panel access is restricted to <span className="font-semibold">Admin</span> and <span className="font-semibold">Sub Admin</span> roles.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => switchDemoRole('ADMIN')}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--accent-primary)] text-white cursor-pointer"
            >
              Switch to Admin
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (menuKey && !can(menuKey, 'view')) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-8 text-center shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">Access Restricted</h2>
          <p className="text-sm text-[var(--text-secondary)] mt-2">
            Your active role does not have <code className="px-1.5 py-0.5 rounded bg-[var(--bg-surface-muted)]">view</code> permission for{' '}
            <strong>{menuKey}</strong>. Switch role in the top bar or adjust permissions in Roles &amp; Permissions.
          </p>
        </div>
      </div>
    );
  }

  return children;
}

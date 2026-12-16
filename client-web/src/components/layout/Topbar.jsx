import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, Moon, Plus, Sun } from 'lucide-react';
import { settingsService } from '../../api';
import { useAuth, usePermissionContext, useTheme } from '../../context';
import { formatCurrency } from '../../utils';

const ROUTE_TITLES = {
  '/dashboard': 'Morning Pasture Overview',
  '/milk-reports': 'Milk Reports',
  '/enquiries': 'Enquiries & Requests',
  '/users': 'People & Network',
  '/payments': 'Payments & Payroll',
  '/accounts': 'Accounts & Ledger',
  '/reports': 'Reports & Analytics',
  '/rbac': 'Role & Menu RBAC',
  '/settings': 'Settings',
};

export function Topbar({ onOpenMobileSidebar }) {
  const { user, logout, switchDemoRole } = useAuth();
  const { roles } = usePermissionContext();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [baseRate, setBaseRate] = useState(42.5);

  useEffect(() => {
    settingsService.getSettings().then((s) => {
      if (s?.cycleRules?.clientInhouseRatePerLiter != null) {
        setBaseRate(Number(s.cycleRules.clientInhouseRatePerLiter));
      }
    });
  }, [location.pathname]);

  const pageTitle = ROUTE_TITLES[location.pathname] || 'Overview';

  return (
    <header className="h-15 shrink-0 bg-[var(--bg-app)] border-b border-[var(--border-subtle)] px-4 lg:px-6 flex items-center justify-between gap-3">
      {/* Left: Breadcrumb + Cycle Pill */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="p-2 rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] lg:hidden cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1.5 text-sm truncate">
          <span className="text-[var(--text-muted)] font-medium hidden sm:inline">Dashboard</span>
          <span className="text-[var(--text-muted)] hidden sm:inline">/</span>
          <span className="font-bold text-[var(--text-primary)] truncate">{pageTitle}</span>
        </div>

        <div className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-secondary)] shadow-2xs">
          <span>Active Cycle:</span>
          <strong className="text-[var(--text-primary)]">Dec 16 – Dec 31 (15-Day)</strong>
          <span className="text-[var(--text-muted)]">•</span>
          <span>Base Rate:</span>
          <strong className="text-[var(--accent-primary)]">{formatCurrency(baseRate)}/L</strong>
        </div>
      </div>

      {/* Right: Log Milk CTA, Role switch, Theme, Notification, Profile */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigate('/milk-reports')}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#2D6A4F] hover:bg-[#184332] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Log Milk Collection</span>
        </button>

        <select
          value={user?.role || 'ADMIN'}
          onChange={(e) => switchDemoRole(e.target.value)}
          aria-label="Switch demo role"
          title="Switch RBAC Role Preview"
          className="hidden 2xl:block px-2 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-primary)] cursor-pointer"
        >
          {roles.map((r) => (
            <option key={r.id} value={r.name}>
              {r.displayName}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          aria-label="Toggle theme"
          title={isDark ? 'Morning Light' : 'Night Pasture'}
        >
          {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => navigate('/enquiries')}
          className="relative p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          aria-label="Pending enquiries notifications"
          title="View pending enquiries"
        >
          <Bell className="w-3.5 h-3.5" />
          <span className="w-2 h-2 rounded-full bg-[#D97736] absolute top-1.5 right-1.5" />
        </button>

        <div className="flex items-center gap-1.5 pl-1">
          <div className="w-8 h-8 rounded-full bg-[#184332] text-[#FBF8F1] text-xs font-bold flex items-center justify-center border border-[#52B788]/50">
            {user?.avatarInitials || 'KV'}
          </div>
          <button
            type="button"
            onClick={logout}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}

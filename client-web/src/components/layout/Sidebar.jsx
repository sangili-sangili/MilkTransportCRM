import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  ChevronsUpDown,
  ClipboardList,
  Droplets,
  IndianRupee,
  LayoutGrid,
  Settings,
  ShieldCheck,
  Store,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { enquiryService, settingsService } from '../../api';
import { useAuth } from '../../context';
import { usePermission } from '../../hooks';

const SIDEBAR_SECTIONS = [
  {
    title: 'OPERATIONS',
    items: [
      { key: 'dashboard', permKey: 'dashboard', label: 'Dashboard', to: '/dashboard', icon: LayoutGrid },
      {
        key: 'milk_reports',
        permKey: 'milk_reports',
        label: 'Milk Reports',
        subtitle: 'Client / Customer',
        to: '/milk-reports',
        icon: Droplets,
      },
      {
        key: 'enquiries',
        permKey: 'enquiries',
        label: 'Enquiries & Requests',
        to: '/enquiries',
        icon: ClipboardList,
        dynamicBadge: 'enquiries',
      },
    ],
  },
  {
    title: 'PEOPLE',
    items: [
      { key: 'staff', permKey: 'users', label: 'Staff Management', to: '/users?tab=staff', tab: 'staff', icon: Users },
      { key: 'clients', permKey: 'users', label: 'Client Management', to: '/users?tab=clients', tab: 'clients', icon: UserCheck },
      { key: 'customers', permKey: 'users', label: 'Customer Management', to: '/users?tab=customers', tab: 'customers', icon: Store },
    ],
  },
  {
    title: 'FINANCIALS',
    items: [
      { key: 'payments', permKey: 'payments', label: 'Payments & Payroll', to: '/payments', icon: IndianRupee },
      { key: 'accounts', permKey: 'accounts', label: 'Accounts & Ledger', to: '/accounts', icon: BookOpen },
      { key: 'reports', permKey: 'reports', label: 'Reports & Analytics', to: '/reports', icon: BarChart3 },
    ],
  },
  {
    title: 'CONTROLS',
    items: [
      { key: 'rbac', permKey: 'rbac', label: 'Role & Menu RBAC', to: '/rbac', icon: ShieldCheck },
      { key: 'settings', permKey: 'settings', label: 'Settings', to: '/settings', icon: Settings },
    ],
  },
];

export function Sidebar({ mobileOpen, onCloseMobile }) {
  const { can, currentRole } = usePermission();
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const [pendingEnquiriesCount, setPendingEnquiriesCount] = useState(0);
  const [branding, setBranding] = useState({ companyName: 'MilkTransportCRM', companyLogo: '' });

  useEffect(() => {
    let active = true;
    const loadBranding = () => {
      settingsService
        .getBranding()
        .then((b) => {
          if (active && b) setBranding(b);
        })
        .catch(() => {});
    };
    loadBranding();
    const onSettingsUpdated = (e) => {
      const rules = e?.detail?.cycleRules;
      if (rules) {
        setBranding({
          companyName: rules.companyName || 'MilkTransportCRM',
          companyLogo: rules.companyLogo || '',
        });
      } else {
        loadBranding();
      }
    };
    window.addEventListener('mtcrm:settings-updated', onSettingsUpdated);
    return () => {
      active = false;
      window.removeEventListener('mtcrm:settings-updated', onSettingsUpdated);
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !can('enquiries', 'view')) {
      setPendingEnquiriesCount(0);
      return;
    }

    let active = true;
    const loadCount = () => {
      enquiryService
        .list()
        .then((rows) => {
          if (!active || !Array.isArray(rows)) return;
          const pending = rows.filter(
            (r) => r.status === 'Pending' || r.status === 'Under Review'
          ).length;
          setPendingEnquiriesCount(pending);
        })
        .catch(() => {});
    };

    loadCount();
    window.addEventListener('mtcrm:enquiries-updated', loadCount);
    return () => {
      active = false;
      window.removeEventListener('mtcrm:enquiries-updated', loadCount);
    };
  }, [isAuthenticated, location.pathname, can]);

  const isItemActive = (item) => {
    if (item.tab) {
      if (location.pathname !== '/users') return false;
      const currentTab = new URLSearchParams(location.search).get('tab') || 'clients';
      return currentTab === item.tab;
    }
    return location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 h-screen w-64 shrink-0 bg-[var(--bg-sidebar)] text-white flex flex-col overflow-hidden transition-transform duration-200 ease-out select-none ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Top Brand */}
        <div className="shrink-0 flex items-center justify-between px-4 py-3.5 border-b border-white/10">
          <Link to="/dashboard" onClick={onCloseMobile} className="flex items-center gap-2.5 min-w-0">
            {branding.companyLogo ? (
              <img
                src={branding.companyLogo}
                alt={branding.companyName || 'Company Logo'}
                className="w-8 h-8 rounded-lg object-contain bg-white p-0.5 shrink-0"
              />
            ) : (
              <svg viewBox="0 0 36 36" fill="none" className="w-8 h-8 shrink-0" aria-hidden="true">
                <path
                  d="M17.5 6C10.5 7 5.5 13 5.5 20.5C5.5 24.5 7.5 27.5 11 29C11 22 14 15.5 19.5 11.5C17 16 16.5 21.5 18.5 28.5C24.5 27 29.5 21.5 29.5 14.5C29.5 9.5 24.5 5 17.5 6Z"
                  fill="#52B788"
                />
                <path
                  d="M23 19.5C23 19.5 19 24.2 19 27C19 29.2 20.8 31 23 31C25.2 31 27 29.2 27 27C27 24.2 23 19.5 23 19.5Z"
                  fill="#FBF8F1"
                />
              </svg>
            )}
            <span className="font-bold text-[15px] tracking-tight text-white truncate">
              {branding.companyName || 'MilkTransportCRM'}
            </span>
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 lg:hidden cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Grouped Menu (distributed evenly across sidebar height without scrolling) */}
        <nav className="flex-1 min-h-0 px-3 py-2 flex flex-col justify-evenly overflow-hidden">
          {SIDEBAR_SECTIONS.map((section) => {
            const visibleItems = section.items.filter((item) => can(item.permKey, 'view'));
            if (visibleItems.length === 0) return null;

            return (
              <div key={section.title} className="space-y-1.5 [@media(max-height:740px)]:space-y-0.5">
                <div className="px-2.5 pb-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/45">
                  {section.title}
                </div>
                <div className="space-y-1.5 [@media(max-height:740px)]:space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const active = isItemActive(item);
                    return (
                      <Link
                        key={item.key}
                        to={item.to}
                        onClick={onCloseMobile}
                        className={`flex items-center justify-between gap-2 px-3 py-2 [@media(max-height:740px)]:py-1.5 rounded-xl text-[13px] transition-colors ${
                          active
                            ? 'bg-[#FBF8F1] text-[#184332] font-semibold shadow-sm'
                            : 'text-white/82 font-medium hover:bg-[var(--bg-sidebar-hover)] hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              active ? 'text-[#184332]' : 'text-[#9bc59f]'
                            }`}
                          />
                          <span className="truncate leading-tight">
                            <span className="block truncate">{item.label}</span>
                            {item.subtitle && (
                              <span
                                className={`block text-[10px] font-normal mt-0.5 ${
                                  active ? 'text-[#2D6A4F]/80' : 'text-white/50'
                                }`}
                              >
                                {item.subtitle}
                              </span>
                            )}
                          </span>
                        </span>

                        {(() => {
                          const badgeCount =
                            item.dynamicBadge === 'enquiries' ? pendingEnquiriesCount : item.badgeCount;
                          return typeof badgeCount === 'number' && badgeCount > 0 ? (
                            <span className="px-1.5 py-0.5 min-w-[20px] text-center rounded-full text-[10px] font-bold bg-[#D97736] text-white shrink-0">
                              {badgeCount}
                            </span>
                          ) : null;
                        })()}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Bottom User Profile Pill */}
        <div className="shrink-0 p-3 border-t border-white/10">
          <Link
            to="/rbac"
            onClick={onCloseMobile}
            className="flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl bg-white/6 hover:bg-white/10 border border-white/10 transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#52B788] text-[#184332] text-xs font-extrabold flex items-center justify-center shrink-0">
                {user?.avatarInitials || 'KV'}
              </div>
              <div className="min-w-0 leading-tight">
                <div className="text-xs font-semibold text-white truncate">
                  {user?.name || 'Karthik Velan'}
                </div>
                <div className="text-[11px] text-[#9bc59f] truncate">
                  ({currentRole?.displayName || (user?.role === 'SUB_ADMIN' ? 'Sub Admin' : 'Admin')})
                </div>
              </div>
            </div>
            <ChevronsUpDown className="w-3.5 h-3.5 text-white/55 shrink-0" />
          </Link>
        </div>
      </aside>
    </>
  );
}

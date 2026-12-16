export const MENU_DEFINITIONS = [
  { key: 'dashboard', label: 'Morning Pasture', path: '/dashboard' },
  { key: 'milk_reports', label: 'Milk Reports', path: '/milk-reports' },
  { key: 'enquiries', label: 'Enquiries & Approvals', path: '/enquiries' },
  { key: 'users', label: 'Users & Network', path: '/users' },
  { key: 'payments', label: 'Payments & Cycles', path: '/payments' },
  { key: 'accounts', label: 'Accounts & Feed', path: '/accounts' },
  { key: 'reports', label: 'Analytics & Shrinkage', path: '/reports' },
  { key: 'rbac', label: 'Roles & Permissions', path: '/rbac' },
  { key: 'settings', label: 'Rate & Cycle Rules', path: '/settings' },
];

export const APP_ROLES = [
  { key: 'ADMIN', label: 'Admin', scope: 'App & Admin Panel' },
  { key: 'STAFF', label: 'Staff', scope: 'Mobile App Only' },
  { key: 'CLIENT', label: 'Client', scope: 'Mobile App Only' },
];

export const ADMIN_PANEL_ROLES = ['ADMIN', 'SUB_ADMIN'];

export const ROUTE_OPTIONS = [
  'Head Office',
  'North Meadow Van-01',
  'Kaveri Valley Van-02',
  'Green Ridge Van-03',
  'East Pasture Van-04',
  'Banyan Creek Van-05',
];

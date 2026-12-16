import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  CreditCard,
  FileCheck2,
  MapPin,
  Pencil,
  Phone,
  Shield,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { ROUTE_OPTIONS } from '../../api';
import { Badge, Button, Drawer, Modal } from '../../components/ui';
import { usePermissionContext } from '../../context';

const EMPTY_STAFF_FORM = {
  name: '',
  email: '',
  phone: '',
  role: 'STAFF',
  routes: ['North Meadow Van-01'],
  status: 'Active',
  joinedDate: new Date().toISOString().slice(0, 10),
  aadhaarNumber: '',
  panNumber: '',
  drivingLicense: '',
  emergencyContact: '',
  address: '',
  accountNumber: '',
  bankName: '',
  ifscCode: '',
  upiId: '',
};

function staffToForm(staff) {
  if (!staff) return { ...EMPTY_STAFF_FORM };
  return {
    name: staff.name || '',
    email: staff.email || '',
    phone: staff.phone || '',
    role: staff.role || 'STAFF',
    routes: Array.isArray(staff.routes)
      ? staff.routes
      : staff.route
        ? [staff.route]
        : [],
    status: staff.status || 'Active',
    joinedDate: staff.joinedDate || new Date().toISOString().slice(0, 10),
    aadhaarNumber: staff.kyc?.aadhaarNumber || '',
    panNumber: staff.kyc?.panNumber || '',
    drivingLicense: staff.kyc?.drivingLicense || '',
    emergencyContact: staff.kyc?.emergencyContact || '',
    address: staff.kyc?.address || '',
    accountNumber: staff.bank?.accountNumber || '',
    bankName: staff.bank?.bankName || '',
    ifscCode: staff.bank?.ifscCode || '',
    upiId: staff.bank?.upiId || '',
  };
}

function formToStaffPayload(form) {
  return {
    name: form.name.trim(),
    email: form.email.trim(),
    phone: form.phone.trim(),
    role: form.role,
    routes: form.routes,
    status: form.status,
    joinedDate: form.joinedDate,
    kyc: {
      aadhaarNumber: form.aadhaarNumber.trim(),
      panNumber: form.panNumber.trim().toUpperCase(),
      drivingLicense: form.drivingLicense.trim().toUpperCase(),
      emergencyContact: form.emergencyContact.trim(),
      address: form.address.trim(),
    },
    bank: {
      accountNumber: form.accountNumber.trim(),
      bankName: form.bankName.trim(),
      ifscCode: form.ifscCode.trim().toUpperCase(),
      upiId: form.upiId.trim(),
    },
  };
}

function MultiRouteSelect({ selectedRoutes, onChange }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const toggleRoute = (route) => {
    if (selectedRoutes.includes(route)) {
      onChange(selectedRoutes.filter((r) => r !== route));
    } else {
      onChange([...selectedRoutes, route]);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-left flex items-center justify-between gap-2 text-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/30"
      >
        <div className="flex flex-wrap gap-1.5 flex-1">
          {selectedRoutes.length === 0 ? (
            <span className="text-[var(--text-muted)] text-xs">Select one or more routes...</span>
          ) : (
            selectedRoutes.map((route) => (
              <span
                key={route}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--color-pasture-100)] text-[var(--color-pasture-800)] dark:bg-[var(--color-pasture-900)]/70 dark:text-[var(--color-pasture-200)]"
              >
                {route}
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleRoute(route);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.stopPropagation();
                      toggleRoute(route);
                    }
                  }}
                  className="hover:text-rose-600 cursor-pointer"
                  aria-label={`Remove ${route}`}
                >
                  <X className="w-3 h-3" />
                </span>
              </span>
            ))
          )}
        </div>
        <ChevronDown className={`w-4 h-4 text-[var(--text-muted)] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute z-30 mt-1.5 w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl shadow-xl overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 text-[11px]">
            <span className="font-semibold text-[var(--text-secondary)]">
              {selectedRoutes.length} of {ROUTE_OPTIONS.length} selected
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onChange([...ROUTE_OPTIONS])}
                className="text-[var(--accent-primary)] font-semibold hover:underline cursor-pointer"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-[var(--text-muted)] hover:text-rose-600 cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
          <div className="max-h-48 overflow-y-auto p-1.5 space-y-0.5">
            {ROUTE_OPTIONS.map((route) => {
              const checked = selectedRoutes.includes(route);
              return (
                <button
                  key={route}
                  type="button"
                  onClick={() => toggleRoute(route)}
                  className={`w-full px-2.5 py-2 rounded-lg text-xs flex items-center justify-between transition-colors cursor-pointer ${
                    checked
                      ? 'bg-[var(--color-pasture-50)] dark:bg-[var(--color-pasture-900)]/40 text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]'
                  }`}
                >
                  <span>{route}</span>
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center border ${
                      checked
                        ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white'
                        : 'border-[var(--border-subtle)]'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function StaffFormModal({ open, onClose, onSave, editingStaff }) {
  const { roles } = usePermissionContext();
  const [form, setForm] = useState(EMPTY_STAFF_FORM);

  useEffect(() => {
    if (open) {
      setForm(staffToForm(editingStaff));
    }
  }, [open, editingStaff]);

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formToStaffPayload(form), editingStaff?.id);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="max-w-2xl"
      title={editingStaff ? `Edit Staff · ${editingStaff.name}` : 'Add Staff Member'}
      subtitle="Configure role access, multi-route assignment, KYC verification, and bank payout details."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Basic & Role Assignment */}
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            <UserCheck className="w-3.5 h-3.5" />
            <span>Basic Information &amp; Role</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setField('name', e.target.value)}
                placeholder="e.g. Karthik Velan"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Phone Number *</label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setField('phone', e.target.value)}
                placeholder="e.g. 98422 11001"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Work Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setField('email', e.target.value)}
                placeholder="staff@milktransportcrm.in"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Role &amp; Access Level *</label>
              <select
                required
                value={form.role}
                onChange={(e) => setField('role', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm cursor-pointer"
              >
                <option value="STAFF">Staff — Mobile App Only (STAFF)</option>
                <option value="SUB_ADMIN">Sub Admin — Admin Panel (SUB_ADMIN)</option>
                <option value="ADMIN">Admin — Full Admin Panel (ADMIN)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Employment Status</label>
              <select
                value={form.status}
                onChange={(e) => setField('status', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm cursor-pointer"
              >
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Joined Date</label>
              <input
                type="date"
                value={form.joinedDate}
                onChange={(e) => setField('joinedDate', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Assigned Collection Routes (Multi-Select)
            </label>
            <MultiRouteSelect selectedRoutes={form.routes} onChange={(val) => setField('routes', val)} />
          </div>
        </div>

        {/* KYC Details */}
        <div className="space-y-3 pt-3 border-t border-[var(--border-subtle)]">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>KYC &amp; Identity Details</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Aadhaar Number *</label>
              <input
                type="text"
                required
                value={form.aadhaarNumber}
                onChange={(e) => setField('aadhaarNumber', e.target.value)}
                placeholder="XXXX XXXX XXXX"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">PAN Number</label>
              <input
                type="text"
                value={form.panNumber}
                onChange={(e) => setField('panNumber', e.target.value)}
                placeholder="ABCDE1234F"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Driving License No.</label>
              <input
                type="text"
                value={form.drivingLicense}
                onChange={(e) => setField('drivingLicense', e.target.value)}
                placeholder="TN-38-20200012345"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Emergency Contact</label>
              <input
                type="text"
                value={form.emergencyContact}
                onChange={(e) => setField('emergencyContact', e.target.value)}
                placeholder="Name & Phone"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Residential Address</label>
            <textarea
              rows={2}
              value={form.address}
              onChange={(e) => setField('address', e.target.value)}
              placeholder="Door No, Street, Village / City, Pincode"
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm resize-none"
            />
          </div>
        </div>

        {/* Bank Account Details */}
        <div className="space-y-3 pt-3 border-t border-[var(--border-subtle)]">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            <CreditCard className="w-3.5 h-3.5" />
            <span>Bank &amp; Salary Account Details</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Bank Account Number *</label>
              <input
                type="text"
                required
                value={form.accountNumber}
                onChange={(e) => setField('accountNumber', e.target.value)}
                placeholder="e.g. 50100294817263"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Bank Name *</label>
              <input
                type="text"
                required
                value={form.bankName}
                onChange={(e) => setField('bankName', e.target.value)}
                placeholder="e.g. HDFC Bank / SBI"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">IFSC Code *</label>
              <input
                type="text"
                required
                value={form.ifscCode}
                onChange={(e) => setField('ifscCode', e.target.value)}
                placeholder="e.g. HDFC0001245"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">UPI ID (Optional)</label>
              <input
                type="text"
                value={form.upiId}
                onChange={(e) => setField('upiId', e.target.value)}
                placeholder="e.g. name@oksbi"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{editingStaff ? 'Update Staff' : 'Save Staff Member'}</Button>
        </div>
      </form>
    </Modal>
  );
}

export function StaffViewDrawer({ staff, onClose, onEdit, canEdit }) {
  if (!staff) return null;
  const routesList = Array.isArray(staff.routes) ? staff.routes : staff.route ? [staff.route] : [];

  return (
    <Drawer
      open={Boolean(staff)}
      onClose={onClose}
      title={staff.name}
      subtitle={`${staff.id} · Joined ${staff.joinedDate || '—'}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {canEdit && (
            <Button
              onClick={() => {
                onClose();
                onEdit(staff);
              }}
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit Staff
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-5 text-sm">
        {/* Role & Status Summary */}
        <div className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <Shield className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>RBAC Role:</span>
              <Badge tone="pasture">{staff.role}</Badge>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <Phone className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>{staff.phone}</span>
              {staff.email && <span>· {staff.email}</span>}
            </div>
          </div>
          <Badge tone={staff.status === 'Active' ? 'success' : staff.status === 'On Leave' ? 'warning' : 'neutral'}>
            {staff.status}
          </Badge>
        </div>

        {/* Assigned Routes */}
        <div className="p-4 rounded-2xl border border-[var(--border-subtle)] space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <MapPin className="w-3.5 h-3.5" />
            <span>Assigned Routes ({routesList.length})</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {routesList.length === 0 ? (
              <span className="text-xs text-[var(--text-muted)]">No routes assigned</span>
            ) : (
              routesList.map((rt) => (
                <Badge key={rt} tone="info">
                  {rt}
                </Badge>
              ))
            )}
          </div>
        </div>

        {/* KYC Info */}
        <div className="p-4 rounded-2xl border border-[var(--border-subtle)] space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>KYC Details</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <div className="text-[var(--text-muted)]">Aadhaar No.</div>
              <div className="font-semibold mt-0.5">{staff.kyc?.aadhaarNumber || '—'}</div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">PAN No.</div>
              <div className="font-semibold mt-0.5">{staff.kyc?.panNumber || '—'}</div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">Driving License</div>
              <div className="font-semibold mt-0.5">{staff.kyc?.drivingLicense || '—'}</div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">Emergency Contact</div>
              <div className="font-semibold mt-0.5">{staff.kyc?.emergencyContact || '—'}</div>
            </div>
          </div>
          <div className="text-xs pt-1 border-t border-[var(--border-subtle)]">
            <div className="text-[var(--text-muted)]">Address</div>
            <div className="font-medium mt-0.5">{staff.kyc?.address || '—'}</div>
          </div>
        </div>

        {/* Bank Info */}
        <div className="p-4 rounded-2xl border border-[var(--border-subtle)] space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <Building2 className="w-3.5 h-3.5" />
            <span>Bank Account Details</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <div className="text-[var(--text-muted)]">Account Number</div>
              <div className="font-semibold mt-0.5">{staff.bank?.accountNumber || '—'}</div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">Bank Name</div>
              <div className="font-semibold mt-0.5">{staff.bank?.bankName || '—'}</div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">IFSC Code</div>
              <div className="font-semibold mt-0.5">{staff.bank?.ifscCode || '—'}</div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">UPI ID</div>
              <div className="font-semibold mt-0.5">{staff.bank?.upiId || '—'}</div>
            </div>
          </div>
        </div>
      </div>
    </Drawer>
  );
}

export function StaffDeleteModal({ staff, onClose, onConfirm }) {
  if (!staff) return null;

  return (
    <Modal
      open={Boolean(staff)}
      onClose={onClose}
      maxWidth="max-w-md"
      title="Delete Staff Member"
      subtitle="This action removes the staff record from active operations."
    >
      <div className="space-y-4">
        <p className="text-sm text-[var(--text-secondary)]">
          Are you sure you want to delete <strong className="text-[var(--text-primary)]">{staff.name}</strong> ({staff.id})?
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => onConfirm(staff.id)}>
            <Trash2 className="w-4 h-4" />
            Delete Staff
          </Button>
        </div>
      </div>
    </Modal>
  );
}

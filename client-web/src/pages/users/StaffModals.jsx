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
import { ROUTE_OPTIONS, userService } from '../../api';
import { Badge, Button, Drawer, Modal } from '../../components/ui';
import { usePermissionContext, useToast } from '../../context';
import {
  onlyDigits,
  onlyPhoneDigits,
  sanitizeAlnumUpper,
  sanitizeEmailInput,
  sanitizeOrgName,
  sanitizePersonName,
  STRICT_EMAIL_REGEX,
} from '../../utils';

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
    name: sanitizePersonName(staff.name || ''),
    email: sanitizeEmailInput(staff.email || ''),
    phone: onlyPhoneDigits(staff.phone || ''),
    role: staff.role || 'STAFF',
    routes: Array.isArray(staff.routes)
      ? staff.routes
      : staff.route
        ? [staff.route]
        : [],
    status: staff.status || 'Active',
    joinedDate: staff.joinedDate || new Date().toISOString().slice(0, 10),
    aadhaarNumber: onlyDigits(staff.kyc?.aadhaarNumber || '', 12),
    panNumber: sanitizeAlnumUpper(staff.kyc?.panNumber || '', 10),
    drivingLicense: (staff.kyc?.drivingLicense || '').toUpperCase().slice(0, 50),
    emergencyContact: sanitizeOrgName(staff.kyc?.emergencyContact || '', 120),
    address: (staff.kyc?.address || '').slice(0, 500),
    accountNumber: onlyDigits(staff.bank?.accountNumber || '', 20),
    bankName: sanitizeOrgName(staff.bank?.bankName || '', 100),
    ifscCode: sanitizeAlnumUpper(staff.bank?.ifscCode || '', 11),
    upiId: (staff.bank?.upiId || '').slice(0, 100),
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
  const [availableRoutes, setAvailableRoutes] = useState(ROUTE_OPTIONS);
  const containerRef = useRef(null);

  useEffect(() => {
    userService
      .listByGroup()
      .then((u) => {
        if (Array.isArray(u?.routes) && u.routes.length > 0) {
          setAvailableRoutes(u.routes);
        }
      })
      .catch(() => {});
  }, []);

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
              {selectedRoutes.length} of {availableRoutes.length} selected
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onChange([...availableRoutes])}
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
            {availableRoutes.map((route) => {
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
  const toast = useToast();
  const [form, setForm] = useState(EMPTY_STAFF_FORM);

  useEffect(() => {
    if (open) {
      setForm(staffToForm(editingStaff));
    }
  }, [open, editingStaff]);

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (form.phone.length !== 10) {
      toast.error('Phone number must be exactly 10 digits.');
      return;
    }
    if (form.email && !STRICT_EMAIL_REGEX.test(form.email.trim())) {
      toast.error('Please enter a valid email address (e.g. name@gmail.com).');
      return;
    }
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
                minLength={2}
                maxLength={120}
                pattern="[A-Za-z\s.]{2,120}"
                title="Only letters, spaces, and dots are allowed"
                value={form.name}
                onChange={(e) => setField('name', sanitizePersonName(e.target.value))}
                placeholder="e.g. Karthik Velan"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Phone Number (10 Digits) *</label>
              <input
                type="tel"
                inputMode="numeric"
                required
                minLength={10}
                maxLength={10}
                pattern="[0-9]{10}"
                title="Enter exactly 10 digits (numbers only)"
                value={form.phone}
                onChange={(e) => setField('phone', onlyPhoneDigits(e.target.value))}
                placeholder="e.g. 9842211001"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Work Email</label>
              <input
                type="email"
                maxLength={150}
                pattern="[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,6}"
                title="Enter a valid email (e.g. name@domain.com)"
                value={form.email}
                onChange={(e) => setField('email', sanitizeEmailInput(e.target.value))}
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
                inputMode="numeric"
                required
                minLength={12}
                maxLength={12}
                pattern="[0-9]{12}"
                title="Enter exactly 12 digits (numbers only)"
                value={form.aadhaarNumber}
                onChange={(e) => setField('aadhaarNumber', onlyDigits(e.target.value, 12))}
                placeholder="12-digit Aadhaar number"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">PAN Number</label>
              <input
                type="text"
                minLength={10}
                maxLength={10}
                pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]"
                title="Format: ABCDE1234F (10 characters)"
                value={form.panNumber}
                onChange={(e) => setField('panNumber', sanitizeAlnumUpper(e.target.value, 10))}
                placeholder="ABCDE1234F"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Driving License No.</label>
              <input
                type="text"
                maxLength={50}
                value={form.drivingLicense}
                onChange={(e) => setField('drivingLicense', e.target.value.toUpperCase().slice(0, 50))}
                placeholder="TN-38-20200012345"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Emergency Contact</label>
              <input
                type="text"
                maxLength={120}
                value={form.emergencyContact}
                onChange={(e) => setField('emergencyContact', sanitizeOrgName(e.target.value, 120))}
                placeholder="Name & Phone"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Residential Address</label>
            <textarea
              rows={2}
              maxLength={500}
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
                inputMode="numeric"
                required
                minLength={6}
                maxLength={20}
                pattern="[0-9]{6,20}"
                title="Bank account number must be 6–20 digits"
                value={form.accountNumber}
                onChange={(e) => setField('accountNumber', onlyDigits(e.target.value, 20))}
                placeholder="e.g. 50100294817263"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Bank Name *</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={form.bankName}
                onChange={(e) => setField('bankName', sanitizeOrgName(e.target.value, 100))}
                placeholder="e.g. HDFC Bank / SBI"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">IFSC Code *</label>
              <input
                type="text"
                required
                minLength={11}
                maxLength={11}
                pattern="[A-Za-z]{4}0[A-Za-z0-9]{6}"
                title="11-character IFSC Code (e.g. HDFC0001245)"
                value={form.ifscCode}
                onChange={(e) => setField('ifscCode', sanitizeAlnumUpper(e.target.value, 11))}
                placeholder="e.g. HDFC0001245"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">UPI ID (Optional)</label>
              <input
                type="text"
                maxLength={100}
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

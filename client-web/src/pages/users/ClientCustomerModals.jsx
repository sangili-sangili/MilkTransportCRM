import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  CreditCard,
  Factory,
  FileCheck2,
  MapPin,
  Pencil,
  Phone,
  Settings,
  Store,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Drawer, Modal } from '../../components/ui';
import { formatCurrency, formatLiters } from '../../utils';

const EMPTY_CLIENT_FORM = {
  name: '',
  village: '',
  phone: '',
  assignedStaffId: '',
  cowsCount: '12',
  cycle: '15_DAY',
  avgDailyLiters: '150',
  ratePerLiter: '45',
  status: 'Active',
  accountNumber: '',
  bankName: '',
  ifscCode: '',
  upiId: '',
  aadhaarNumber: '',
  address: '',
};

const EMPTY_CUSTOMER_FORM = {
  name: '',
  type: 'Factory',
  phone: '',
  dailyCommitmentL: '1000',
  factoryRatePerLiter: '49.5',
  creditTerms: '15 Days',
  status: 'Active',
  gstNumber: '',
  address: '',
  accountNumber: '',
  bankName: '',
  ifscCode: '',
};

export function ClientFormModal({ open, onClose, onSave, editingClient, staffList = [] }) {
  const [form, setForm] = useState(EMPTY_CLIENT_FORM);

  useEffect(() => {
    if (!open) return;
    if (editingClient) {
      setForm({
        name: editingClient.name || '',
        village: editingClient.village || '',
        phone: editingClient.phone || '',
        assignedStaffId: editingClient.assignedStaffId || '',
        cowsCount: String(editingClient.cowsCount ?? 10),
        cycle: editingClient.cycle || '15_DAY',
        avgDailyLiters: String(editingClient.avgDailyLiters ?? 120),
        ratePerLiter: String(editingClient.ratePerLiter ?? 45),
        status: editingClient.status || 'Active',
        accountNumber: editingClient.bank?.accountNumber || '',
        bankName: editingClient.bank?.bankName || '',
        ifscCode: editingClient.bank?.ifscCode || '',
        upiId: editingClient.bank?.upiId || '',
        aadhaarNumber: editingClient.kyc?.aadhaarNumber || '',
        address: editingClient.kyc?.address || '',
      });
    } else {
      setForm(EMPTY_CLIENT_FORM);
    }
  }, [open, editingClient]);

  const setField = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const avgL = Number(form.avgDailyLiters || 0);
    const rate = Number(form.ratePerLiter || 45);
    const today = new Date().toISOString().slice(0, 10);
    const matchedStaff = staffList.find((s) => s.id === form.assignedStaffId);

    onSave(
      {
        name: form.name.trim(),
        village: form.village.trim(),
        phone: form.phone.trim(),
        assignedStaffId: form.assignedStaffId || '',
        assignedStaffName: matchedStaff?.name || '',
        cowsCount: Number(form.cowsCount || 0),
        cycle: form.cycle,
        avgDailyLiters: avgL,
        ratePerLiter: rate,
        activeBalance: editingClient?.activeBalance ?? 0,
        status: form.status,
        bank: {
          accountNumber: form.accountNumber.trim(),
          bankName: form.bankName.trim(),
          ifscCode: form.ifscCode.trim().toUpperCase(),
          upiId: form.upiId.trim(),
        },
        kyc: {
          aadhaarNumber: form.aadhaarNumber.trim(),
          address: form.address.trim(),
        },
        milkEntries: editingClient?.milkEntries || [
          { date: today, liters: avgL, amount: Number((avgL * rate).toFixed(2)) },
        ],
      },
      editingClient?.id
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="max-w-2xl"
      title={editingClient ? `Edit Farmer Client · ${editingClient.name}` : 'Add Farmer Client'}
      subtitle="Manage farm supply details, settlement cycle, and payout bank account number."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Farm / Client Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setField('name', e.target.value)}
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
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Village *</label>
            <input
              type="text"
              required
              value={form.village}
              onChange={(e) => setField('village', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Cows</label>
              <input
                type="number"
                value={form.cowsCount}
                onChange={(e) => setField('cowsCount', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Payout Cycle</label>
              <select
                value={form.cycle}
                onChange={(e) => setField('cycle', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              >
                <option value="15_DAY">15-Day</option>
                <option value="30_DAY">30-Day</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Avg Daily Liters (L)</label>
            <input
              type="number"
              step="0.5"
              value={form.avgDailyLiters}
              onChange={(e) => setField('avgDailyLiters', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Status</label>
            <select
              value={form.status}
              onChange={(e) => setField('status', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            >
              <option value="Active">Active</option>
              <option value="Paused">Paused</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Assigned Staff
            </label>
            <select
              value={form.assignedStaffId}
              onChange={(e) => setField('assignedStaffId', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm cursor-pointer"
            >
              <option value="">Unassigned</option>
              {staffList.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.id} · {st.role})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-3 pt-3 border-t border-[var(--border-subtle)]">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            <CreditCard className="w-3.5 h-3.5" />
            <span>Bank Account &amp; Payout Details</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Account Number *</label>
              <input
                type="text"
                required
                value={form.accountNumber}
                onChange={(e) => setField('accountNumber', e.target.value)}
                placeholder="e.g. 409182736451"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Bank Name</label>
              <input
                type="text"
                value={form.bankName}
                onChange={(e) => setField('bankName', e.target.value)}
                placeholder="e.g. State Bank of India"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">IFSC Code</label>
              <input
                type="text"
                value={form.ifscCode}
                onChange={(e) => setField('ifscCode', e.target.value)}
                placeholder="e.g. SBIN0001842"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">UPI ID</label>
              <input
                type="text"
                value={form.upiId}
                onChange={(e) => setField('upiId', e.target.value)}
                placeholder="e.g. farm@oksbi"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
          </div>
        </div>

        <div className="space-y-3 pt-3 border-t border-[var(--border-subtle)]">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Farmer KYC</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Aadhaar Number</label>
              <input
                type="text"
                value={form.aadhaarNumber}
                onChange={(e) => setField('aadhaarNumber', e.target.value)}
                placeholder="XXXX XXXX XXXX"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Farm Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setField('address', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{editingClient ? 'Update Client' : 'Save Client'}</Button>
        </div>
      </form>
    </Modal>
  );
}

export function ClientViewDrawer({ client, onClose, onEdit, canEdit }) {
  if (!client) return null;

  return (
    <Drawer
      open={Boolean(client)}
      onClose={onClose}
      title={client.name}
      subtitle={`${client.id} · ${client.village}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {canEdit && (
            <Button
              onClick={() => {
                onClose();
                onEdit(client);
              }}
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit Client
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-5 text-sm">
        <div className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] flex items-center justify-between">
          <div>
            <div className="text-xs text-[var(--text-muted)]">Filtered Milk Supply</div>
            <div className="text-xl font-bold text-[var(--accent-primary)]">
              {formatLiters(client.filteredLiters ?? client.avgDailyLiters)}
            </div>
            <div className="text-xs font-semibold text-[var(--text-primary)] mt-0.5">
              Amount: {formatCurrency(client.filteredAmount ?? 0)}
            </div>
          </div>
          <Badge tone={client.cycle === '15_DAY' ? 'pasture' : 'info'}>
            {client.cycle === '15_DAY' ? '15-Day Cycle' : '30-Day Cycle'}
          </Badge>
        </div>

        <div className="p-4 rounded-2xl border border-[var(--border-subtle)] space-y-2 text-xs">
          <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <Phone className="w-3.5 h-3.5" />
            <span>Farm Profile</span>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div><span className="text-[var(--text-muted)]">Phone:</span> <strong>{client.phone}</strong></div>
            <div><span className="text-[var(--text-muted)]">Cows:</span> <strong>{client.cowsCount}</strong></div>
            <div><span className="text-[var(--text-muted)]">Avg/Day:</span> <strong>{formatLiters(client.avgDailyLiters)}</strong></div>
            <div><span className="text-[var(--text-muted)]">Feed/Loan Bal:</span> <strong>{formatCurrency(client.activeBalance)}</strong></div>
            <div className="col-span-2"><span className="text-[var(--text-muted)]">Assigned Staff:</span> <strong>{client.assignedStaffName || 'Unassigned'}</strong></div>
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-[var(--border-subtle)] space-y-2 text-xs">
          <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <Building2 className="w-3.5 h-3.5" />
            <span>Bank Account Details</span>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div>
              <div className="text-[var(--text-muted)]">Account Number</div>
              <div className="font-semibold mt-0.5">{client.bank?.accountNumber || '—'}</div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">Bank Name</div>
              <div className="font-semibold mt-0.5">{client.bank?.bankName || '—'}</div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">IFSC Code</div>
              <div className="font-semibold mt-0.5">{client.bank?.ifscCode || '—'}</div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">UPI ID</div>
              <div className="font-semibold mt-0.5">{client.bank?.upiId || '—'}</div>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-[var(--border-subtle)] space-y-2 text-xs">
          <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <MapPin className="w-3.5 h-3.5" />
            <span>KYC Details</span>
          </div>
          <div><span className="text-[var(--text-muted)]">Aadhaar:</span> <strong>{client.kyc?.aadhaarNumber || '—'}</strong></div>
          <div><span className="text-[var(--text-muted)]">Address:</span> <span className="font-medium">{client.kyc?.address || '—'}</span></div>
        </div>
      </div>
    </Drawer>
  );
}

export function CustomerFormModal({ open, onClose, onSave, editingCustomer, retailInhouseRate }) {
  const [form, setForm] = useState(EMPTY_CUSTOMER_FORM);

  useEffect(() => {
    if (!open) return;
    if (editingCustomer) {
      setForm({
        name: editingCustomer.name || '',
        type: editingCustomer.type || 'Factory',
        phone: editingCustomer.phone || '',
        dailyCommitmentL: String(editingCustomer.dailyCommitmentL ?? 500),
        factoryRatePerLiter: String(editingCustomer.factoryRatePerLiter ?? 49.5),
        creditTerms: editingCustomer.creditTerms || '15 Days',
        status: editingCustomer.status || 'Active',
        gstNumber: editingCustomer.gstNumber || '',
        address: editingCustomer.address || '',
        accountNumber: editingCustomer.bank?.accountNumber || '',
        bankName: editingCustomer.bank?.bankName || '',
        ifscCode: editingCustomer.bank?.ifscCode || '',
      });
    } else {
      setForm(EMPTY_CUSTOMER_FORM);
    }
  }, [open, editingCustomer]);

  const setField = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const dailyL = Number(form.dailyCommitmentL || 0);
    const today = new Date().toISOString().slice(0, 10);
    const isFactory = form.type === 'Factory';

    onSave(
      {
        name: form.name.trim(),
        type: form.type,
        phone: form.phone.trim(),
        dailyCommitmentL: dailyL,
        factoryRatePerLiter: isFactory ? Number(form.factoryRatePerLiter || 0) : null,
        creditTerms: form.creditTerms.trim(),
        outstandingReceivable: editingCustomer?.outstandingReceivable ?? 0,
        status: form.status,
        gstNumber: form.gstNumber.trim().toUpperCase(),
        address: form.address.trim(),
        bank: {
          accountNumber: form.accountNumber.trim(),
          bankName: form.bankName.trim(),
          ifscCode: form.ifscCode.trim().toUpperCase(),
        },
        supplyEntries: editingCustomer?.supplyEntries || [{ date: today, liters: dailyL }],
      },
      editingCustomer?.id
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="max-w-2xl"
      title={editingCustomer ? `Edit Buyer · ${editingCustomer.name}` : 'Add Factory / Retail Customer'}
      subtitle="Factories specify their own procurement rate per liter; Retail Customers use the in-house Settings rate."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Buyer Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setField('name', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Channel Type *</label>
            <select
              value={form.type}
              onChange={(e) => setField('type', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm cursor-pointer"
            >
              <option value="Factory">Factory (Chilling Plant)</option>
              <option value="Retail Customer">Retail Customer</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Phone *</label>
            <input
              type="text"
              required
              value={form.phone}
              onChange={(e) => setField('phone', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Daily Volume Commitment (L)</label>
            <input
              type="number"
              required
              value={form.dailyCommitmentL}
              onChange={(e) => setField('dailyCommitmentL', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            />
          </div>

          {/* Conditional Rate Section: Factory input vs Retail in-house Settings rate */}
          {form.type === 'Factory' ? (
            <div>
              <label className="block text-xs font-semibold text-[var(--accent-primary)] mb-1">
                Factory Rate Provided Per Liter (₹/L) *
              </label>
              <input
                type="number"
                step="0.05"
                required
                value={form.factoryRatePerLiter}
                onChange={(e) => setField('factoryRatePerLiter', e.target.value)}
                placeholder="e.g. 49.50"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--accent-primary)]/50 text-sm font-semibold"
              />
            </div>
          ) : (
            <div className="p-2.5 rounded-xl bg-[var(--color-pasture-50)] dark:bg-[var(--color-pasture-900)]/40 border border-[var(--color-pasture-200)] dark:border-[var(--color-pasture-700)] flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  In-House Retail Rate (Settings)
                </div>
                <div className="text-sm font-bold text-[var(--accent-primary)]">
                  {formatCurrency(retailInhouseRate)} / L
                </div>
              </div>
              <Link
                to="/settings"
                onClick={onClose}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:underline"
              >
                <Settings className="w-3 h-3" /> Edit in Settings
              </Link>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Credit Terms</label>
            <input
              type="text"
              value={form.creditTerms}
              onChange={(e) => setField('creditTerms', e.target.value)}
              placeholder="e.g. 15 Days"
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">GST Number</label>
            <input
              type="text"
              value={form.gstNumber}
              onChange={(e) => setField('gstNumber', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Status</label>
            <select
              value={form.status}
              onChange={(e) => setField('status', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="space-y-3 pt-3 border-t border-[var(--border-subtle)]">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            <CreditCard className="w-3.5 h-3.5" />
            <span>Billing Account &amp; Address</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Account Number</label>
              <input
                type="text"
                value={form.accountNumber}
                onChange={(e) => setField('accountNumber', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Bank Name</label>
              <input
                type="text"
                value={form.bankName}
                onChange={(e) => setField('bankName', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">IFSC Code</label>
              <input
                type="text"
                value={form.ifscCode}
                onChange={(e) => setField('ifscCode', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm uppercase"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Delivery Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setField('address', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{editingCustomer ? 'Update Buyer' : 'Save Buyer'}</Button>
        </div>
      </form>
    </Modal>
  );
}

export function CustomerViewDrawer({ customer, onClose, onEdit, canEdit }) {
  if (!customer) return null;
  const isFactory = customer.type === 'Factory';

  return (
    <Drawer
      open={Boolean(customer)}
      onClose={onClose}
      title={customer.name}
      subtitle={`${customer.id} · ${customer.type}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {canEdit && (
            <Button
              onClick={() => {
                onClose();
                onEdit(customer);
              }}
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit Buyer
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-5 text-sm">
        <div className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] flex items-center justify-between">
          <div>
            <div className="text-xs text-[var(--text-muted)]">Filtered Milk Supplied</div>
            <div className="text-xl font-bold text-[var(--accent-primary)]">
              {formatLiters(customer.filteredLiters ?? customer.dailyCommitmentL)}
            </div>
            <div className="text-xs font-semibold text-[var(--text-primary)] mt-0.5">
              Total Amount: {formatCurrency(customer.filteredAmount ?? 0)}
            </div>
          </div>
          <Badge tone={isFactory ? 'pasture' : 'info'}>
            {isFactory ? <Factory className="w-3 h-3" /> : <Store className="w-3 h-3" />}
            {customer.type}
          </Badge>
        </div>

        <div className="p-4 rounded-2xl border border-[var(--border-subtle)] space-y-2 text-xs">
          <div className="font-bold uppercase tracking-wider text-[var(--text-muted)]">Pricing &amp; Contract</div>
          <div className="flex justify-between">
            <span className="text-[var(--text-secondary)]">Rate Per Liter</span>
            <span className="font-bold text-[var(--accent-primary)]">
              {formatCurrency(customer.effectiveRate)} / L{' '}
              <span className="font-normal text-[var(--text-muted)]">
                ({isFactory ? 'Factory Rate' : 'In-House Settings'})
              </span>
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-secondary)]">Daily Commitment</span>
            <span className="font-semibold">{formatLiters(customer.dailyCommitmentL, 0)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-secondary)]">Credit Terms</span>
            <span className="font-semibold">{customer.creditTerms}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-secondary)]">Outstanding Receivable</span>
            <span className="font-semibold">{formatCurrency(customer.outstandingReceivable)}</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-[var(--border-subtle)] space-y-2 text-xs">
          <div className="font-bold uppercase tracking-wider text-[var(--text-muted)]">Bank &amp; Tax Details</div>
          <div><span className="text-[var(--text-muted)]">Account No:</span> <strong>{customer.bank?.accountNumber || '—'}</strong></div>
          <div><span className="text-[var(--text-muted)]">Bank / IFSC:</span> <strong>{customer.bank?.bankName || '—'} {customer.bank?.ifscCode ? `(${customer.bank.ifscCode})` : ''}</strong></div>
          <div><span className="text-[var(--text-muted)]">GST No:</span> <strong>{customer.gstNumber || '—'}</strong></div>
          <div><span className="text-[var(--text-muted)]">Address:</span> <span>{customer.address || '—'}</span></div>
        </div>
      </div>
    </Drawer>
  );
}

export function ConfirmDeleteModal({ item, entityLabel, onClose, onConfirm }) {
  if (!item) return null;

  return (
    <Modal
      open={Boolean(item)}
      onClose={onClose}
      maxWidth="max-w-md"
      title={`Delete ${entityLabel}`}
      subtitle="This removes the record from active operations."
    >
      <div className="space-y-4">
        <p className="text-sm text-[var(--text-secondary)]">
          Are you sure you want to delete <strong className="text-[var(--text-primary)]">{item.name}</strong> ({item.id})?
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => onConfirm(item.id)}>
            <Trash2 className="w-4 h-4" />
            Delete
          </Button>
        </div>
      </div>
    </Modal>
  );
}

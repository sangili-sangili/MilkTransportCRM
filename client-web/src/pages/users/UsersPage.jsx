import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Banknote, CalendarDays, Download, Eye, Pencil, Trash2, UserPlus } from 'lucide-react';
import { settingsService, userService } from '../../api';
import { Badge, Button, DataTable, Modal } from '../../components/ui';
import { useToast } from '../../context';
import { usePermission, usePersistedState } from '../../hooks';
import { exportToExcel, formatCurrency, formatLiters, getTodayISODate } from '../../utils';
import { StaffDeleteModal, StaffFormModal, StaffViewDrawer } from './StaffModals';
import {
  ClientFormModal,
  ClientViewDrawer,
  ConfirmDeleteModal,
  CustomerFormModal,
  CustomerViewDrawer,
} from './ClientCustomerModals';

const VALID_TABS = new Set(['clients', 'customers', 'staff']);

function filterEntriesByDate(entries = [], fromDate, toDate) {
  return entries.filter((entry) => {
    if (fromDate && entry.date < fromDate) return false;
    if (toDate && entry.date > toDate) return false;
    return true;
  });
}

export function UsersPage() {
  const { canCreate, canEdit, canDelete } = usePermission('users');
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = VALID_TABS.has(searchParams.get('tab')) ? searchParams.get('tab') : 'clients';
  const [group, setGroup] = useState(initialTab);
  const [usersMap, setUsersMap] = useState({ staff: [], clients: [], customers: [] });
  const [clientInhouseRate, setClientInhouseRate] = useState(42.5);
  const [retailInhouseRate, setRetailInhouseRate] = useState(54.0);

  const todayISO = useMemo(() => getTodayISODate(), []);

  // Persisted date-wise & client name filters (default to current date; reset only via Reset button)
  const [fromDate, setFromDate, resetFromDate] = usePersistedState('mtcrm_users_from_date', todayISO);
  const [toDate, setToDate, resetToDate] = usePersistedState('mtcrm_users_to_date', todayISO);
  const [clientNameFilter, setClientNameFilter, resetClientNameFilter] = usePersistedState('mtcrm_users_client_name', 'ALL');

  // Staff Add / Edit / View / Delete state
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [viewingStaff, setViewingStaff] = useState(null);
  const [deletingStaff, setDeletingStaff] = useState(null);

  // Client Add / Edit / View / Delete state
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [viewingClient, setViewingClient] = useState(null);
  const [deletingClient, setDeletingClient] = useState(null);

  // Customer / Factory Add / Edit / View / Delete / Payment state
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [viewingCustomer, setViewingCustomer] = useState(null);
  const [deletingCustomer, setDeletingCustomer] = useState(null);
  const [payingCustomer, setPayingCustomer] = useState(null);
  const [custPayForm, setCustPayForm] = useState({ amount: '', paymentMode: 'Hand Cash', referenceNo: '' });

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (VALID_TABS.has(paramTab) && paramTab !== group) {
      setGroup(paramTab);
    }
  }, [searchParams, group]);

  useEffect(() => {
    userService.listByGroup().then(setUsersMap);
    settingsService.getSettings().then((s) => {
      if (s?.cycleRules?.clientInhouseRatePerLiter != null) {
        setClientInhouseRate(Number(s.cycleRules.clientInhouseRatePerLiter));
      }
      if (s?.cycleRules?.retailInhouseRatePerLiter != null) {
        setRetailInhouseRate(Number(s.cycleRules.retailInhouseRatePerLiter));
      }
    });
  }, []);

  const handleSelectGroup = (nextGroup) => {
    setGroup(nextGroup);
    setSearchParams({ tab: nextGroup });
  };

  const clientNameOptions = useMemo(() => {
    return Array.from(new Set(usersMap.clients.map((c) => c.name))).sort((a, b) =>
      a.localeCompare(b)
    );
  }, [usersMap.clients]);

  // Computed Clients with date-filtered & client-name-filtered milk liters + uniform Settings rate
  const enrichedClients = useMemo(() => {
    return usersMap.clients
      .filter((c) => clientNameFilter === 'ALL' || c.name === clientNameFilter)
      .map((c) => {
        const matched = filterEntriesByDate(c.milkEntries, fromDate, toDate);
        const filteredLiters = matched.reduce((sum, e) => sum + Number(e.liters || 0), 0);
        const filteredAmount = filteredLiters * clientInhouseRate;
        return { ...c, effectiveRate: clientInhouseRate, filteredLiters, filteredAmount };
      });
  }, [usersMap.clients, fromDate, toDate, clientInhouseRate, clientNameFilter]);

  const clientTotals = useMemo(() => {
    return enrichedClients.reduce(
      (acc, c) => {
        acc.liters += c.filteredLiters;
        acc.amount += c.filteredAmount;
        return acc;
      },
      { liters: 0, amount: 0 }
    );
  }, [enrichedClients]);

  // Computed Customers / Factories with date-filtered liters & pricing
  const enrichedCustomers = useMemo(() => {
    return usersMap.customers.map((cu) => {
      const effectiveRate =
        cu.type === 'Factory' ? Number(cu.factoryRatePerLiter || 0) : Number(retailInhouseRate || 54);
      const matched = filterEntriesByDate(cu.supplyEntries, fromDate, toDate);
      const filteredLiters = matched.reduce((sum, e) => sum + Number(e.liters || 0), 0);
      const filteredAmount = filteredLiters * effectiveRate;
      return { ...cu, effectiveRate, filteredLiters, filteredAmount };
    });
  }, [usersMap.customers, fromDate, toDate, retailInhouseRate]);

  const customerTotals = useMemo(() => {
    return enrichedCustomers.reduce(
      (acc, cu) => {
        acc.liters += cu.filteredLiters;
        acc.amount += cu.filteredAmount;
        return acc;
      },
      { liters: 0, amount: 0 }
    );
  }, [enrichedCustomers]);

  const handleOpenAdd = () => {
    if (group === 'staff') {
      setEditingStaff(null);
      setStaffModalOpen(true);
    } else if (group === 'clients') {
      setEditingClient(null);
      setClientModalOpen(true);
    } else {
      setEditingCustomer(null);
      setCustomerModalOpen(true);
    }
  };

  // Staff handlers
  const handleSaveStaff = async (payload, existingId) => {
    try {
      if (existingId) {
        const updated = await userService.updateUser('staff', existingId, payload);
        setUsersMap((prev) => ({
          ...prev,
          staff: prev.staff.map((s) => (s.id === existingId ? { ...s, ...updated, id: existingId } : s)),
        }));
        toast.success(`Staff member "${updated.name}" updated.`);
      } else {
        const created = await userService.createUser('staff', payload);
        setUsersMap((prev) => ({ ...prev, staff: [created, ...prev.staff] }));
        toast.success(`Staff member "${created.name}" created.`);
      }
      setStaffModalOpen(false);
      setEditingStaff(null);
    } catch {
      // Error toast triggered globally by axiosInstance interceptor
    }
  };

  const handleConfirmDeleteStaff = async (id) => {
    try {
      await userService.deleteUser('staff', id);
      setUsersMap((prev) => ({ ...prev, staff: prev.staff.filter((s) => s.id !== id) }));
      setDeletingStaff(null);
      toast.success('Staff member deleted.');
    } catch {
      // Error toast triggered globally
    }
  };

  // Client handlers
  const handleSaveClient = async (payload, existingId) => {
    try {
      if (existingId) {
        const updated = await userService.updateUser('clients', existingId, payload);
        setUsersMap((prev) => ({
          ...prev,
          clients: prev.clients.map((c) => (c.id === existingId ? { ...c, ...updated, id: existingId } : c)),
        }));
        toast.success(`Farmer client "${updated.name}" updated.`);
      } else {
        const created = await userService.createUser('clients', payload);
        setUsersMap((prev) => ({ ...prev, clients: [created, ...prev.clients] }));
        toast.success(`Farmer client "${created.name}" created.`);
      }
      setClientModalOpen(false);
      setEditingClient(null);
    } catch {
      // Error toast triggered globally
    }
  };

  const handleConfirmDeleteClient = async (id) => {
    try {
      await userService.deleteUser('clients', id);
      setUsersMap((prev) => ({ ...prev, clients: prev.clients.filter((c) => c.id !== id) }));
      setDeletingClient(null);
      toast.success('Farmer client deleted.');
    } catch {
      // Error toast triggered globally
    }
  };

  // Customer / Factory handlers
  const handleSaveCustomer = async (payload, existingId) => {
    try {
      if (existingId) {
        const updated = await userService.updateUser('customers', existingId, payload);
        setUsersMap((prev) => ({
          ...prev,
          customers: prev.customers.map((cu) => (cu.id === existingId ? { ...cu, ...updated, id: existingId } : cu)),
        }));
        toast.success(`Buyer "${updated.name}" updated.`);
      } else {
        const created = await userService.createUser('customers', payload);
        setUsersMap((prev) => ({ ...prev, customers: [created, ...prev.customers] }));
        toast.success(`Buyer "${created.name}" created.`);
      }
      setCustomerModalOpen(false);
      setEditingCustomer(null);
    } catch {
      // Error toast triggered globally
    }
  };

  const handleConfirmDeleteCustomer = async (id) => {
    try {
      await userService.deleteUser('customers', id);
      setUsersMap((prev) => ({ ...prev, customers: prev.customers.filter((cu) => cu.id !== id) }));
      setDeletingCustomer(null);
      toast.success('Buyer deleted.');
    } catch {
      // Error toast triggered globally
    }
  };

  const handleRecordCustomerPayment = async (e) => {
    e.preventDefault();
    if (!payingCustomer) return;
    try {
      await userService.recordCustomerPayment(payingCustomer.id, {
        amount: Number(custPayForm.amount || 0),
        paymentMode: custPayForm.paymentMode,
        referenceNo: custPayForm.referenceNo,
      });
      const refreshed = await userService.listByGroup();
      setUsersMap(refreshed);
      toast.success(`Payment of ${formatCurrency(custPayForm.amount)} recorded for ${payingCustomer.name}.`);
      setPayingCustomer(null);
    } catch {
      // Error toast triggered globally
    }
  };

  // Export handlers
  const handleExportClients = () => {
    const rows = enrichedClients.map((c) => ({
      'Farmer Code': c.id,
      'Farm / Client Name': c.name,
      Village: c.village,
      Phone: c.phone,
      'Assigned Staff': c.assignedStaffName || 'Unassigned',
      'Account Number': c.bank?.accountNumber || '',
      'Bank Name': c.bank?.bankName || '',
      'IFSC Code': c.bank?.ifscCode || '',
      'Payout Cycle': c.cycle === '15_DAY' ? '15-Day' : '30-Day',
      'Date Range': `${fromDate || 'Start'} to ${toDate || 'End'}`,
      'Milk Liters': Number(c.filteredLiters.toFixed(2)),
      'Total Amount (INR)': Number(c.filteredAmount.toFixed(2)),
      'Feed/Loan Balance': c.activeBalance,
    }));
    exportToExcel(rows, `clients-milk-summary-${fromDate || 'all'}-to-${toDate || 'all'}`, 'Clients');
  };

  const handleExportCustomers = () => {
    const rows = enrichedCustomers.map((cu) => ({
      'Buyer ID': cu.id,
      'Factory / Customer Name': cu.name,
      Channel: cu.type,
      Phone: cu.phone,
      'Rate Source': cu.type === 'Factory' ? 'Factory Rate' : 'In-House Settings',
      'Rate Per Liter (INR)': cu.effectiveRate,
      'Account Number': cu.bank?.accountNumber || '',
      'Date Range': `${fromDate || 'Start'} to ${toDate || 'End'}`,
      'Milk Liters': Number(cu.filteredLiters.toFixed(2)),
      'Total Amount (INR)': Number(cu.filteredAmount.toFixed(2)),
      'Outstanding Receivable': cu.outstandingReceivable,
    }));
    exportToExcel(rows, `factory-customers-summary-${fromDate || 'all'}-to-${toDate || 'all'}`, 'Customers');
  };

  const renderActionsCell = (row, onView, onEdit, onDelete, labelName) => (
    <div className="inline-flex items-center justify-end gap-1">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onView(row);
        }}
        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
        title={`View ${labelName}`}
        aria-label={`View ${row.name}`}
      >
        <Eye className="w-4 h-4" />
      </button>
      {canEdit && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEdit(row);
          }}
          className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-amber-600 hover:bg-amber-500/10 cursor-pointer"
          title={`Edit ${labelName}`}
          aria-label={`Edit ${row.name}`}
        >
          <Pencil className="w-4 h-4" />
        </button>
      )}
      {canDelete && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(row);
          }}
          className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer"
          title={`Delete ${labelName}`}
          aria-label={`Delete ${row.name}`}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}
    </div>
  );

  const staffCols = [
    { key: 'id', header: 'Staff ID' },
    {
      key: 'name',
      header: 'Full Name',
      render: (r) => (
        <div>
          <div className="font-semibold text-[var(--text-primary)]">{r.name}</div>
          <div className="text-[11px] text-[var(--text-muted)]">{r.phone}</div>
        </div>
      ),
    },
    { key: 'role', header: 'RBAC Role', render: (r) => <Badge tone="pasture">{r.role}</Badge> },
    {
      key: 'routes',
      header: 'Assigned Routes',
      accessor: (r) => (Array.isArray(r.routes) ? r.routes.join(', ') : r.route || ''),
      render: (r) => {
        const list = Array.isArray(r.routes) ? r.routes : r.route ? [r.route] : [];
        return (
          <div className="flex flex-wrap gap-1 max-w-[220px]">
            {list.slice(0, 2).map((rt) => (
              <Badge key={rt} tone="info">
                {rt}
              </Badge>
            ))}
            {list.length > 2 && <Badge tone="neutral">+{list.length - 2}</Badge>}
          </div>
        );
      },
    },
    {
      key: 'accountNumber',
      header: 'Account / KYC',
      accessor: (r) => `${r.bank?.accountNumber || ''} ${r.kyc?.aadhaarNumber || ''}`,
      render: (r) => (
        <div className="text-xs">
          <div className="font-medium text-[var(--text-primary)]">
            {r.bank?.accountNumber ? `A/c ••••${r.bank.accountNumber.slice(-4)}` : 'No A/c'}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {r.kyc?.aadhaarNumber ? 'KYC Verified' : 'KYC Pending'}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge tone={r.status === 'Active' ? 'success' : r.status === 'On Leave' ? 'warning' : 'neutral'}>
          {r.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) =>
        renderActionsCell(
          r,
          setViewingStaff,
          (staff) => {
            setEditingStaff(staff);
            setStaffModalOpen(true);
          },
          setDeletingStaff,
          'staff'
        ),
    },
  ];

  const clientCols = [
    { key: 'id', header: 'Code' },
    {
      key: 'name',
      header: 'Farm / Client Name',
      render: (r) => (
        <div>
          <div className="font-semibold text-[var(--text-primary)]">{r.name}</div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {r.village} · {r.phone}
          </div>
        </div>
      ),
    },
    {
      key: 'accountNumber',
      header: 'Account No.',
      accessor: (r) => `${r.bank?.accountNumber || ''} ${r.bank?.bankName || ''}`,
      render: (r) => (
        <div className="text-xs">
          <div className="font-medium text-[var(--text-primary)]">
            {r.bank?.accountNumber || '—'}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">{r.bank?.bankName || 'No Bank'}</div>
        </div>
      ),
    },
    {
      key: 'assignedStaffName',
      header: 'Assigned Staff',
      accessor: (r) => r.assignedStaffName || 'Unassigned',
      render: (r) =>
        r.assignedStaffName ? (
          <Badge tone="pasture">{r.assignedStaffName}</Badge>
        ) : (
          <span className="text-xs text-[var(--text-muted)]">Unassigned</span>
        ),
    },
    {
      key: 'cycle',
      header: 'Cycle',
      render: (r) => <Badge tone="info">{r.cycle === '15_DAY' ? '15-Day' : '30-Day'}</Badge>,
    },
    {
      key: 'filteredLiters',
      header: 'Milk Liters',
      align: 'right',
      render: (r) => <span className="font-semibold">{formatLiters(r.filteredLiters)}</span>,
    },
    {
      key: 'filteredAmount',
      header: 'Total Amount',
      align: 'right',
      render: (r) => (
        <span className="font-bold text-[var(--accent-primary)]">{formatCurrency(r.filteredAmount)}</span>
      ),
    },
    {
      key: 'activeBalance',
      header: 'Feed / Loan Bal',
      align: 'right',
      render: (r) => (
        <span className={r.activeBalance < 0 ? 'text-amber-700 dark:text-amber-300 font-semibold' : ''}>
          {formatCurrency(r.activeBalance)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) =>
        renderActionsCell(
          r,
          setViewingClient,
          (client) => {
            setEditingClient(client);
            setClientModalOpen(true);
          },
          setDeletingClient,
          'client'
        ),
    },
  ];

  const customerCols = [
    { key: 'id', header: 'Buyer ID' },
    {
      key: 'name',
      header: 'Factory / Retail Buyer',
      render: (r) => (
        <div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-semibold text-[var(--text-primary)]">{r.name}</span>
            {r.isMainFactory && <Badge tone="success">Main Factory</Badge>}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">{r.phone}</div>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Channel',
      render: (r) => <Badge tone={r.type === 'Factory' ? 'pasture' : 'info'}>{r.type}</Badge>,
    },
    {
      key: 'effectiveRate',
      header: 'Rate / Liter',
      align: 'right',
      render: (r) => (
        <div className="text-xs">
          <div className="font-bold text-[var(--text-primary)]">{formatCurrency(r.effectiveRate)}/L</div>
          <div className="text-[10px] text-[var(--text-muted)]">
            {r.type === 'Factory' ? 'Factory Provided' : 'In-House Settings'}
          </div>
        </div>
      ),
    },
    {
      key: 'filteredLiters',
      header: 'Milk Liters',
      align: 'right',
      render: (r) => <span className="font-semibold">{formatLiters(r.filteredLiters, 0)}</span>,
    },
    {
      key: 'filteredAmount',
      header: 'Total Amount',
      align: 'right',
      render: (r) => (
        <span className="font-bold text-[var(--accent-primary)]">{formatCurrency(r.filteredAmount)}</span>
      ),
    },
    {
      key: 'outstandingReceivable',
      header: 'Receivable',
      align: 'right',
      render: (r) => <span className="font-semibold">{formatCurrency(r.outstandingReceivable)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center justify-end gap-1">
          {canEdit && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPayingCustomer(r);
                setCustPayForm({
                  amount: String(r.outstandingReceivable || ''),
                  paymentMode: 'Hand Cash',
                  referenceNo: '',
                });
              }}
              className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-500/10 cursor-pointer"
              title="Receive Payment"
              aria-label={`Receive payment from ${r.name}`}
            >
              <Banknote className="w-4 h-4" />
            </button>
          )}
          {renderActionsCell(
            r,
            setViewingCustomer,
            (cu) => {
              setEditingCustomer(cu);
              setCustomerModalOpen(true);
            },
            setDeletingCustomer,
            'buyer'
          )}
        </div>
      ),
    },
  ];

  const DateFilterToolbar = ({ onExport, showClientFilter = false }) => (
    <div className="flex flex-wrap items-center gap-2">
      {showClientFilter && (
        <select
          value={clientNameFilter}
          onChange={(e) => setClientNameFilter(e.target.value)}
          aria-label="Filter by client name"
          className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
        >
          <option value="ALL">All Clients</option>
          {clientNameOptions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      )}
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs">
        <CalendarDays className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
        <span className="text-[var(--text-muted)]">From</span>
        <input
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          aria-label="From date"
          className="bg-transparent text-[var(--text-primary)] font-medium focus:outline-none"
        />
      </div>
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs">
        <span className="text-[var(--text-muted)]">To</span>
        <input
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          aria-label="To date"
          className="bg-transparent text-[var(--text-primary)] font-medium focus:outline-none"
        />
      </div>
      <Button size="sm" variant="secondary" onClick={onExport}>
        <Download className="w-3.5 h-3.5" />
        Export Excel
      </Button>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Users &amp; Dairy Network</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Manage internal staff, milk-supplying farmers (clients), and chilling factories / retail buyers.
          </p>
        </div>
        {canCreate && (
          <Button onClick={handleOpenAdd}>
            <UserPlus className="w-4 h-4" />
            Add {group === 'staff' ? 'Staff' : group === 'clients' ? 'Farmer Client' : 'Factory / Customer'}
          </Button>
        )}
      </div>

      <div className="inline-flex p-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]">
        {[
          { key: 'clients', label: `Clients / Farmers (${usersMap.clients.length})` },
          { key: 'customers', label: `Factories & Customers (${usersMap.customers.length})` },
          { key: 'staff', label: `Internal Staff (${usersMap.staff.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => handleSelectGroup(tab.key)}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              group === tab.key
                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Clients Summary + Table */}
      {group === 'clients' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4">
              <div className="text-xs text-[var(--text-secondary)]">Overall Milk Liters (Filtered Dates)</div>
              <div className="text-xl font-extrabold text-[var(--text-primary)] mt-1">
                {formatLiters(clientTotals.liters)}
              </div>
            </div>
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4">
              <div className="text-xs text-[var(--text-secondary)]">Overall Milk Amount (Filtered Dates)</div>
              <div className="text-xl font-extrabold text-[var(--accent-primary)] mt-1">
                {formatCurrency(clientTotals.amount)}
              </div>
            </div>
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4">
              <div className="text-xs text-[var(--text-secondary)]">Standard Client Rate (Settings)</div>
              <div className="text-xl font-extrabold text-[var(--accent-warm)] mt-1">
                {formatCurrency(clientInhouseRate)} / L
              </div>
            </div>
          </div>

          <DataTable
            columns={clientCols}
            data={enrichedClients}
            storageKey="mtcrm_users_clients"
            hasExtraActiveFilters={fromDate !== todayISO || toDate !== todayISO || clientNameFilter !== 'ALL'}
            onResetExtra={() => {
              resetFromDate();
              resetToDate();
              resetClientNameFilter();
            }}
            onRowClick={(row) => setViewingClient(row)}
            searchPlaceholder="Search farm name, village, or account no..."
            toolbarRight={<DateFilterToolbar onExport={handleExportClients} showClientFilter />}
          />
        </div>
      )}

      {/* Factories & Customers Summary + Table */}
      {group === 'customers' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4">
              <div className="text-xs text-[var(--text-secondary)]">Overall Dispatched Liters (Filtered Dates)</div>
              <div className="text-xl font-extrabold text-[var(--text-primary)] mt-1">
                {formatLiters(customerTotals.liters, 0)}
              </div>
            </div>
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4">
              <div className="text-xs text-[var(--text-secondary)]">Overall Sales Amount (Filtered Dates)</div>
              <div className="text-xl font-extrabold text-[var(--accent-primary)] mt-1">
                {formatCurrency(customerTotals.amount)}
              </div>
            </div>
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4">
              <div className="text-xs text-[var(--text-secondary)]">In-House Retail Rate (Settings)</div>
              <div className="text-xl font-extrabold text-[var(--accent-warm)] mt-1">
                {formatCurrency(retailInhouseRate)} / L
              </div>
            </div>
          </div>

          <DataTable
            columns={customerCols}
            data={enrichedCustomers}
            storageKey="mtcrm_users_customers"
            hasExtraActiveFilters={fromDate !== todayISO || toDate !== todayISO}
            onResetExtra={() => {
              resetFromDate();
              resetToDate();
            }}
            onRowClick={(row) => setViewingCustomer(row)}
            searchPlaceholder="Search factory, retail buyer, or rate..."
            toolbarRight={<DateFilterToolbar onExport={handleExportCustomers} />}
          />
        </div>
      )}

      {/* Staff Table */}
      {group === 'staff' && (
        <DataTable
          columns={staffCols}
          data={usersMap.staff}
          storageKey="mtcrm_users_staff"
          onRowClick={(row) => setViewingStaff(row)}
          searchPlaceholder="Search staff name, role, route, or KYC..."
        />
      )}

      {/* Staff Modals */}
      <StaffFormModal
        open={staffModalOpen}
        onClose={() => {
          setStaffModalOpen(false);
          setEditingStaff(null);
        }}
        onSave={handleSaveStaff}
        editingStaff={editingStaff}
      />
      <StaffViewDrawer
        staff={viewingStaff}
        onClose={() => setViewingStaff(null)}
        canEdit={canEdit}
        onEdit={(staff) => {
          setEditingStaff(staff);
          setStaffModalOpen(true);
        }}
      />
      <StaffDeleteModal
        staff={deletingStaff}
        onClose={() => setDeletingStaff(null)}
        onConfirm={handleConfirmDeleteStaff}
      />

      {/* Client Modals */}
      <ClientFormModal
        open={clientModalOpen}
        onClose={() => {
          setClientModalOpen(false);
          setEditingClient(null);
        }}
        onSave={handleSaveClient}
        editingClient={editingClient}
        staffList={usersMap.staff}
      />
      <ClientViewDrawer
        client={viewingClient}
        onClose={() => setViewingClient(null)}
        canEdit={canEdit}
        onEdit={(client) => {
          setEditingClient(client);
          setClientModalOpen(true);
        }}
      />
      <ConfirmDeleteModal
        item={deletingClient}
        entityLabel="Farmer Client"
        onClose={() => setDeletingClient(null)}
        onConfirm={handleConfirmDeleteClient}
      />

      {/* Factory & Customer Modals */}
      <CustomerFormModal
        open={customerModalOpen}
        onClose={() => {
          setCustomerModalOpen(false);
          setEditingCustomer(null);
        }}
        onSave={handleSaveCustomer}
        editingCustomer={editingCustomer}
        retailInhouseRate={retailInhouseRate}
        customersList={usersMap.customers}
      />
      <CustomerViewDrawer
        customer={viewingCustomer}
        onClose={() => setViewingCustomer(null)}
        canEdit={canEdit}
        onEdit={(customer) => {
          setEditingCustomer(customer);
          setCustomerModalOpen(true);
        }}
      />
      <ConfirmDeleteModal
        item={deletingCustomer}
        entityLabel="Factory / Customer"
        onClose={() => setDeletingCustomer(null)}
        onConfirm={handleConfirmDeleteCustomer}
      />

      <Modal
        open={Boolean(payingCustomer)}
        onClose={() => setPayingCustomer(null)}
        maxWidth="max-w-md"
        title={payingCustomer ? `Receive Payment · ${payingCustomer.name}` : 'Receive Payment'}
        subtitle="Posts receipt to Cashbook Ledger and reduces outstanding receivable."
      >
        {payingCustomer && (
          <form onSubmit={handleRecordCustomerPayment} className="space-y-4">
            <div className="text-xs text-[var(--text-secondary)]">
              Current Outstanding Receivable:{' '}
              <strong className="text-[var(--text-primary)]">{formatCurrency(payingCustomer.outstandingReceivable)}</strong>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Amount Received (₹) *</label>
              <input
                type="number"
                min="1"
                step="0.01"
                required
                value={custPayForm.amount}
                onChange={(e) => setCustPayForm({ ...custPayForm, amount: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm font-semibold"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Payment Mode</label>
                <select
                  value={custPayForm.paymentMode}
                  onChange={(e) => setCustPayForm({ ...custPayForm, paymentMode: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
                >
                  <option value="Hand Cash">Hand Cash</option>
                  <option value="Bank / UPI">Bank / UPI</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Reference / UTR</label>
                <input
                  type="text"
                  value={custPayForm.referenceNo}
                  onChange={(e) => setCustPayForm({ ...custPayForm, referenceNo: e.target.value })}
                  placeholder="Optional receipt #"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setPayingCustomer(null)}>
                Cancel
              </Button>
              <Button type="submit">Record Payment</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

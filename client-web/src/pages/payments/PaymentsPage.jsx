import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle,
  Download,
  FileText,
  Mail,
  Printer,
  RefreshCw,
  Send,
  Users,
  Wallet,
} from 'lucide-react';
import { accountService, paymentService, settingsService } from '../../api';
import { PayslipDocument, printPayslipDocument } from '../../components/payments/PayslipDocument';
import { Badge, Button, DataTable, Drawer, Modal } from '../../components/ui';
import { useToast } from '../../context';
import { usePermission, usePersistedState } from '../../hooks';
import {
  exportToExcel,
  formatCurrency,
  formatDateShort,
  formatLiters,
  getRecentCycles,
  getSettlementCycleWindow,
} from '../../utils';

export function PaymentsPage() {
  const { canApprove, canCreate, canEdit } = usePermission('payments');
  const toast = useToast();

  const [activeTab, setActiveTab] = usePersistedState('mtcrm_payments_tab', 'client');
  const [settlements, setSettlements] = useState([]);
  const [staffPayrolls, setStaffPayrolls] = useState([]);
  const [branding, setBranding] = useState({
    companyName: 'MilkTransportCRM',
    companyAddress: '',
    companyLogo: '',
    companyPhone: '',
    companyEmail: '',
  });
  const [generating, setGenerating] = useState(false);

  const currentMonthRange = useMemo(() => getSettlementCycleWindow(new Date(), '30_DAY'), []);
  const defaultMonthStr = currentMonthRange.startDate.slice(0, 7);

  // Client filters (persisted; reset only via Reset button)
  const [cycleFilter, setCycleFilter, resetCycleFilter] = usePersistedState('mtcrm_payments_cycle', 'ALL');
  const [clientNameFilter, setClientNameFilter, resetClientNameFilter] = usePersistedState('mtcrm_payments_client', 'ALL');
  const [statusFilter, setStatusFilter, resetStatusFilter] = usePersistedState('mtcrm_payments_status', 'ALL');
  const [fromDate, setFromDate, resetFromDate] = usePersistedState('mtcrm_payments_from_date', currentMonthRange.startDate);
  const [toDate, setToDate, resetToDate] = usePersistedState('mtcrm_payments_to_date', currentMonthRange.endDate);

  // Staff filters (persisted; reset only via Reset button)
  const [staffNameFilter, setStaffNameFilter, resetStaffNameFilter] = usePersistedState('mtcrm_payments_staff_name', 'ALL');
  const [staffStatusFilter, setStaffStatusFilter, resetStaffStatusFilter] = usePersistedState('mtcrm_payments_staff_status', 'ALL');
  const [staffFromDate, setStaffFromDate, resetStaffFromDate] = usePersistedState('mtcrm_payments_staff_from', currentMonthRange.startDate);
  const [staffToDate, setStaffToDate, resetStaffToDate] = usePersistedState('mtcrm_payments_staff_to', currentMonthRange.endDate);

  // Active Payslip Drawer ({ kind: 'CLIENT' | 'STAFF', data })
  const [selectedSlip, setSelectedSlip] = useState(null);
  const [selectedPendingIds, setSelectedPendingIds] = useState([]);
  const [editedDeductions, setEditedDeductions] = useState({
    feedDeduction: 0,
    loanDeduction: 0,
    advanceDeduction: 0,
  });
  const [utrInput, setUtrInput] = useState('');
  const [staffPayMode, setStaffPayMode] = useState('Bank / UPI');

  // Single-mail & Bulk-mail state
  const [sendingRowId, setSendingRowId] = useState(null);
  const [customMailTarget, setCustomMailTarget] = useState(null); // { kind, slip, email }
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkScope, setBulkScope] = useState('ALL');
  const [sendingBulk, setSendingBulk] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);

  const recentCycles = useMemo(() => getRecentCycles('15_DAY', 4), []);

  const loadAll = async () => {
    const [settlementRows, payrollRows, brandData] = await Promise.all([
      paymentService.listSettlements(),
      paymentService.listStaffPayrolls(),
      settingsService.getBranding().catch(() => null),
    ]);
    setSettlements(settlementRows || []);
    setStaffPayrolls(payrollRows || []);
    if (brandData) setBranding(brandData);
  };

  useEffect(() => {
    loadAll();
    const onSettingsUpdated = (e) => {
      const rules = e?.detail?.cycleRules;
      if (rules) {
        setBranding({
          companyName: rules.companyName || 'MilkTransportCRM',
          companyAddress: rules.companyAddress || '',
          companyLogo: rules.companyLogo || '',
          companyPhone: rules.companyPhone || '',
          companyEmail: rules.companyEmail || '',
        });
      } else {
        settingsService.getBranding().then((b) => b && setBranding(b)).catch(() => {});
      }
    };
    window.addEventListener('mtcrm:settings-updated', onSettingsUpdated);
    return () => window.removeEventListener('mtcrm:settings-updated', onSettingsUpdated);
  }, []);

  const clientNameOptions = useMemo(() => {
    return Array.from(new Set(settlements.map((s) => s.clientName).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b)
    );
  }, [settlements]);

  const staffNameOptions = useMemo(() => {
    return Array.from(new Set(staffPayrolls.map((s) => s.staffName).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b)
    );
  }, [staffPayrolls]);

  const getPreviousPendingForRow = (row) => {
    if (!row) return [];
    return settlements.filter(
      (s) =>
        s.clientCode === row.clientCode &&
        s.id !== row.id &&
        s.status !== 'Paid' &&
        (s.cycleDate || '') < (row.cycleDate || '')
    );
  };

  useEffect(() => {
    setSelectedPendingIds([]);
    setUtrInput('');
    setStaffPayMode('Bank / UPI');
    if (selectedSlip?.data) {
      setEditedDeductions({
        feedDeduction: Number(selectedSlip.data.feedDeduction || 0),
        loanDeduction: Number(selectedSlip.data.loanDeduction || 0),
        advanceDeduction: Number(selectedSlip.data.advanceDeduction || 0),
      });
    }
  }, [selectedSlip?.kind, selectedSlip?.data?.id]);

  const filteredClients = useMemo(() => {
    return settlements.filter((s) => {
      if (cycleFilter !== 'ALL' && s.cycleType !== cycleFilter) return false;
      if (clientNameFilter !== 'ALL' && s.clientName !== clientNameFilter) return false;
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (fromDate && (s.cycleDate || '') < fromDate) return false;
      if (toDate && (s.cycleDate || '') > toDate) return false;
      return true;
    });
  }, [settlements, cycleFilter, clientNameFilter, statusFilter, fromDate, toDate]);

  const filteredStaff = useMemo(() => {
    return staffPayrolls.filter((row) => {
      if (staffNameFilter !== 'ALL' && row.staffName !== staffNameFilter) return false;
      if (staffStatusFilter !== 'ALL' && row.status !== staffStatusFilter) return false;
      const start = row.salaryStartDate || `${row.month}-01`;
      const end = row.salaryEndDate || `${row.month}-31`;
      if (staffFromDate && end < staffFromDate) return false;
      if (staffToDate && start > staffToDate) return false;
      return true;
    });
  }, [staffPayrolls, staffNameFilter, staffStatusFilter, staffFromDate, staffToDate]);

  const clientTotals = useMemo(() => {
    return filteredClients.reduce(
      (acc, row) => {
        acc.gross += row.grossMilkAmount;
        acc.deductions += row.feedDeduction + row.loanDeduction + row.advanceDeduction;
        acc.net += row.netPayable;
        return acc;
      },
      { gross: 0, deductions: 0, net: 0 }
    );
  }, [filteredClients]);

  const staffTotals = useMemo(() => {
    return filteredStaff.reduce(
      (acc, r) => {
        acc.base += Number(r.baseSalary || 0);
        acc.deductions += Number(r.loanDeduction || 0) + Number(r.advanceDeduction || 0);
        acc.net += Number(r.netSalary || 0);
        return acc;
      },
      { base: 0, deductions: 0, net: 0 }
    );
  }, [filteredStaff]);

  const selectedSlipPendingItems = useMemo(() => {
    if (selectedSlip?.kind !== 'CLIENT') return [];
    return getPreviousPendingForRow(selectedSlip.data);
  }, [selectedSlip, settlements]);

  const selectedPreviousPendingAmount = useMemo(() => {
    return selectedSlipPendingItems
      .filter((item) => selectedPendingIds.includes(item.id))
      .reduce((sum, item) => sum + Number(item.netPayable || 0), 0);
  }, [selectedSlipPendingItems, selectedPendingIds]);

  const drawerCurrentNet = useMemo(() => {
    if (!selectedSlip?.data) return 0;
    const d = selectedSlip.data;
    if (selectedSlip.kind === 'STAFF') {
      return Math.max(
        0,
        Number(d.baseSalary || 0) +
          Number(d.incentiveAmount || 0) -
          Number(editedDeductions.loanDeduction || 0) -
          Number(editedDeductions.advanceDeduction || 0) -
          Number(d.shortageDeduction || 0)
      );
    }
    return Math.max(
      0,
      Number(d.grossMilkAmount || 0) +
        Number(d.transportBonus || 0) -
        Number(editedDeductions.feedDeduction || 0) -
        Number(editedDeductions.loanDeduction || 0) -
        Number(editedDeductions.advanceDeduction || 0)
    );
  }, [selectedSlip, editedDeductions]);

  const combinedTotalToPay = drawerCurrentNet + selectedPreviousPendingAmount;

  const togglePendingId = (id) => {
    setSelectedPendingIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleMarkClientPaid = async () => {
    const slip = selectedSlip?.data;
    if (!slip) return;
    const utr = utrInput.trim() || `UTR${Date.now().toString().slice(-10)}`;
    const idsToPay = [slip.id, ...selectedPendingIds];
    const paidItemsSnapshot = selectedSlipPendingItems.filter((item) => selectedPendingIds.includes(item.id));

    const res = await paymentService.markPaid(slip.id, utr, selectedPendingIds, {
      feedDeduction: Number(editedDeductions.feedDeduction || 0),
      loanDeduction: Number(editedDeductions.loanDeduction || 0),
      advanceDeduction: Number(editedDeductions.advanceDeduction || 0),
    });
    toast.success(`Settlement ${slip.id} marked Paid (${formatCurrency(combinedTotalToPay)}).`);

    setSettlements((prev) =>
      prev.map((row) => {
        if (!idsToPay.includes(row.id)) return row;
        return {
          ...row,
          status: 'Paid',
          paidAt: res.paidAt,
          utrNumber: utr,
          ...(row.id === slip.id
            ? {
                ...editedDeductions,
                netPayable: drawerCurrentNet,
                ...(paidItemsSnapshot.length > 0 ? { settledPendingItems: paidItemsSnapshot } : {}),
              }
            : {}),
        };
      })
    );

    setSelectedSlip((prev) =>
      prev
        ? {
            ...prev,
            data: {
              ...prev.data,
              ...editedDeductions,
              netPayable: drawerCurrentNet,
              status: 'Paid',
              paidAt: res.paidAt,
              utrNumber: utr,
              settledPendingItems: paidItemsSnapshot,
            },
          }
        : null
    );
    setSelectedPendingIds([]);
    setUtrInput('');
  };

  const handleMarkStaffPaid = async () => {
    const slip = selectedSlip?.data;
    if (!slip) return;
    const res = await accountService.payStaffSalary(
      slip.id,
      staffPayMode,
      Number(editedDeductions.loanDeduction || 0),
      Number(editedDeductions.advanceDeduction || 0)
    );
    toast.success(`Salary ${slip.id} marked Paid (${formatCurrency(res.netSalary)}).`);

    const updated = {
      ...slip,
      loanDeduction: Number(editedDeductions.loanDeduction || 0),
      advanceDeduction: Number(editedDeductions.advanceDeduction || 0),
      netSalary: res.netSalary,
      status: 'Paid',
      paidAt: res.paidAt,
      paymentMode: res.paymentMode,
    };
    setStaffPayrolls((prev) => prev.map((r) => (r.id === slip.id ? updated : r)));
    setSelectedSlip((prev) => (prev ? { ...prev, data: updated } : null));
  };

  const handleSendSingleMail = async (kind, slip, overrideEmail = '') => {
    const registeredEmail = kind === 'STAFF' ? slip.staffEmail : slip.clientEmail;
    const targetEmail = (overrideEmail || registeredEmail || '').trim();
    if (!targetEmail) {
      setCustomMailTarget({ kind, slip, email: '' });
      return;
    }

    setSendingRowId(slip.id);
    try {
      const payload = overrideEmail ? { email: targetEmail } : {};
      const res =
        kind === 'STAFF'
          ? await paymentService.sendStaffPayslipMail(slip.id, payload)
          : await paymentService.sendClientPayslipMail(slip.id, payload);
      toast.success(`Payslip ${res.slipId} sent to ${res.to}`);
      setCustomMailTarget(null);
    } finally {
      setSendingRowId(null);
    }
  };

  const handleSendBulkMail = async () => {
    setSendingBulk(true);
    setBulkResult(null);
    try {
      const payload = {
        scope: bulkScope,
        ...(bulkScope === 'CLIENT' ? { settlementIds: filteredClients.map((s) => s.id) } : {}),
        ...(bulkScope === 'STAFF' ? { payrollIds: filteredStaff.map((p) => p.id) } : {}),
        ...(bulkScope === 'ALL'
          ? {
              settlementIds: filteredClients.map((s) => s.id),
              payrollIds: filteredStaff.map((p) => p.id),
            }
          : {}),
      };
      const res = await paymentService.sendBulkPayslips(payload);
      setBulkResult(res);
      toast.success(
        `Dispatched ${res.sentCount} payslip email(s)${res.skippedCount ? ` · ${res.skippedCount} missing email` : ''}.`
      );
    } finally {
      setSendingBulk(false);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      if (activeTab === 'staff') {
        const targetMonth = (staffFromDate || defaultMonthStr).slice(0, 7);
        const batch = await accountService.generateStaffPayroll({ monthKey: targetMonth });
        const refreshed = await paymentService.listStaffPayrolls();
        setStaffPayrolls(refreshed || []);
        toast.success(`Generated ${batch?.generatedCount ?? 0} staff payroll slips for ${targetMonth}.`);
      } else {
        const targetCycle = cycleFilter === '30_DAY' ? '30_DAY' : '15_DAY';
        const batch = await paymentService.generateSettlements({ cycleType: targetCycle });
        const refreshed = await paymentService.listSettlements();
        setSettlements(refreshed || []);
        toast.success(`Generated ${batch?.generatedCount ?? 0} settlements for ${batch?.cycleLabel || targetCycle}.`);
      }
    } finally {
      setGenerating(false);
    }
  };

  const clientColumns = [
    { key: 'id', header: 'Settlement ID' },
    {
      key: 'clientName',
      header: 'Farmer / Client',
      render: (r) => (
        <div>
          <div className="font-semibold text-[var(--text-primary)]">{r.clientName}</div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {r.clientCode} {r.clientEmail ? `· ${r.clientEmail}` : '· No Email'}
          </div>
        </div>
      ),
    },
    {
      key: 'cycleType',
      header: 'Cycle',
      render: (r) => (
        <Badge tone={r.cycleType === '15_DAY' ? 'pasture' : 'info'}>
          {r.cycleType === '15_DAY' ? '15-Day' : '30-Day'} · {r.cycleLabel}
        </Badge>
      ),
    },
    { key: 'totalLiters', header: 'Milk Volume', align: 'right', render: (r) => formatLiters(r.totalLiters) },
    { key: 'grossMilkAmount', header: 'Gross Milk', align: 'right', render: (r) => formatCurrency(r.grossMilkAmount) },
    {
      key: 'deductions',
      header: 'Deductions',
      align: 'right',
      sortValue: (r) => r.feedDeduction + r.loanDeduction + r.advanceDeduction,
      render: (r) => (
        <span className="text-amber-700 dark:text-amber-300">
          -{formatCurrency(r.feedDeduction + r.loanDeduction + r.advanceDeduction)}
        </span>
      ),
    },
    {
      key: 'netPayable',
      header: 'Net Payable',
      align: 'right',
      render: (r) => {
        const prevPending = getPreviousPendingForRow(r);
        const prevSum = prevPending.reduce((s, p) => s + Number(p.netPayable || 0), 0);
        return (
          <div className="text-right">
            <div className="font-bold text-[var(--accent-primary)]">{formatCurrency(r.netPayable)}</div>
            {prevPending.length > 0 && r.status !== 'Paid' && (
              <div className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                +{formatCurrency(prevSum)} prev. pending ({prevPending.length})
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge tone={r.status === 'Paid' ? 'success' : r.status === 'Pending' ? 'danger' : 'warning'}>
          {r.status}
        </Badge>
      ),
    },
    {
      key: 'slip',
      header: 'Payslip & Mail',
      render: (r) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <Button size="sm" variant="secondary" onClick={() => setSelectedSlip({ kind: 'CLIENT', data: r })}>
            <FileText className="w-3.5 h-3.5" />
            View Slip
          </Button>
          {(canEdit || canApprove) && (
            <Button
              size="sm"
              variant="secondary"
              loading={sendingRowId === r.id}
              onClick={() => handleSendSingleMail('CLIENT', r)}
              title={r.clientEmail ? `Send payslip to ${r.clientEmail}` : 'No email saved — click to enter email & send'}
            >
              <Mail className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              Send
            </Button>
          )}
        </div>
      ),
    },
  ];

  const staffColumns = [
    { key: 'id', header: 'Payroll ID' },
    {
      key: 'staffName',
      header: 'Staff & Role',
      render: (r) => (
        <div>
          <div className="font-semibold text-[var(--text-primary)]">{r.staffName}</div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {r.role} {r.staffEmail ? `· ${r.staffEmail}` : '· No Email'}
          </div>
        </div>
      ),
    },
    {
      key: 'month',
      header: 'Salary Period',
      render: (r) => (
        <span className="text-xs text-[var(--text-secondary)]">
          {formatDateShort(r.salaryStartDate || `${r.month}-01`)} –{' '}
          {formatDateShort(r.salaryEndDate || `${r.month}-30`)}
        </span>
      ),
    },
    {
      key: 'collectedLiters',
      header: 'Route Milk',
      align: 'right',
      render: (r) => formatLiters(r.collectedLiters, 0),
    },
    { key: 'baseSalary', header: 'Base Salary', align: 'right', render: (r) => formatCurrency(r.baseSalary) },
    {
      key: 'deductions',
      header: 'Deductions',
      align: 'right',
      sortValue: (r) => Number(r.loanDeduction || 0) + Number(r.advanceDeduction || 0),
      render: (r) => (
        <span className="text-amber-700 dark:text-amber-300">
          -{formatCurrency(Number(r.loanDeduction || 0) + Number(r.advanceDeduction || 0))}
        </span>
      ),
    },
    {
      key: 'netSalary',
      header: 'Net Salary',
      align: 'right',
      render: (r) => <span className="font-bold text-[var(--accent-primary)]">{formatCurrency(r.netSalary)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge tone={r.status === 'Paid' ? 'success' : 'warning'}>{r.status}</Badge>,
    },
    {
      key: 'actions',
      header: 'Payslip & Mail',
      render: (r) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <Button size="sm" variant="secondary" onClick={() => setSelectedSlip({ kind: 'STAFF', data: r })}>
            <FileText className="w-3.5 h-3.5" />
            View Slip
          </Button>
          {(canEdit || canApprove) && (
            <Button
              size="sm"
              variant="secondary"
              loading={sendingRowId === r.id}
              onClick={() => handleSendSingleMail('STAFF', r)}
              title={r.staffEmail ? `Send payslip to ${r.staffEmail}` : 'No email saved — click to enter email & send'}
            >
              <Mail className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              Send
            </Button>
          )}
        </div>
      ),
    },
  ];

  const hasClientFilters =
    cycleFilter !== 'ALL' ||
    clientNameFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    fromDate !== currentMonthRange.startDate ||
    toDate !== currentMonthRange.endDate;

  const hasStaffFilters =
    staffNameFilter !== 'ALL' ||
    staffStatusFilter !== 'ALL' ||
    staffFromDate !== currentMonthRange.startDate ||
    staffToDate !== currentMonthRange.endDate;

  const scopeTargetCounts = useMemo(() => {
    const clientWithMail = filteredClients.filter((c) => Boolean(c.clientEmail)).length;
    const staffWithMail = filteredStaff.filter((s) => Boolean(s.staffEmail)).length;
    return {
      clientsTotal: filteredClients.length,
      clientWithMail,
      staffTotal: filteredStaff.length,
      staffWithMail,
    };
  }, [filteredClients, filteredStaff]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Payments, Payroll &amp; Company Payslips
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {branding.companyName} · Client 15/30-day milk settlements, Staff monthly salary payslips &amp; email delivery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(canEdit || canApprove) && (
            <Button
              variant="secondary"
              onClick={() => {
                setBulkScope('ALL');
                setBulkResult(null);
                setBulkModalOpen(true);
              }}
            >
              <Send className="w-4 h-4 text-[var(--accent-primary)]" />
              Send All Payslips (Mail)
            </Button>
          )}
          {(canApprove || canCreate) && (
            <Button onClick={handleGenerate} loading={generating}>
              <RefreshCw className="w-4 h-4" />
              {activeTab === 'staff' ? 'Generate Staff Month' : 'Generate Cycle Batch'}
            </Button>
          )}
          <Button
            variant="secondary"
            onClick={() =>
              activeTab === 'staff'
                ? exportToExcel(filteredStaff, 'staff-salary-payroll', 'StaffPayroll')
                : exportToExcel(filteredClients, 'milk-settlement-cycle', 'Settlements')
            }
          >
            <Download className="w-4 h-4" />
            Export Sheet
          </Button>
        </div>
      </div>

      {/* Tab Switcher: Clients vs Staff Payslips */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('client')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === 'client'
                ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            Client / Farmer Payslips ({filteredClients.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('staff')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === 'staff'
                ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Staff Salary Payslips ({filteredStaff.length})
          </button>
        </div>

        <div className="text-xs text-[var(--text-muted)]">
          Latest cycle: <strong>{recentCycles[0]?.label}</strong>
        </div>
      </div>

      {/* Active Tab Content */}
      {activeTab === 'client' ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4">
              <div className="text-xs text-[var(--text-secondary)]">Gross Milk Value</div>
              <div className="text-xl font-bold mt-1">{formatCurrency(clientTotals.gross)}</div>
            </div>
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4">
              <div className="text-xs text-[var(--text-secondary)]">Total Feed &amp; Loan Recoveries</div>
              <div className="text-xl font-bold text-amber-700 dark:text-amber-300 mt-1">
                -{formatCurrency(clientTotals.deductions)}
              </div>
            </div>
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4">
              <div className="text-xs text-[var(--text-secondary)]">Net Settlement Disbursal</div>
              <div className="text-xl font-bold text-[var(--accent-primary)] mt-1">
                {formatCurrency(clientTotals.net)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { key: 'ALL', label: 'All Cycles' },
              { key: '15_DAY', label: '15-Day Bi-Monthly' },
              { key: '30_DAY', label: '30-Day Monthly' },
            ].map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setCycleFilter(opt.key)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                  cycleFilter === opt.key
                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <DataTable
            columns={clientColumns}
            data={filteredClients}
            storageKey="mtcrm_payments_table"
            hasExtraActiveFilters={hasClientFilters}
            onResetExtra={() => {
              resetCycleFilter();
              resetClientNameFilter();
              resetStatusFilter();
              resetFromDate();
              resetToDate();
            }}
            onRowClick={(row) => setSelectedSlip({ kind: 'CLIENT', data: row })}
            searchPlaceholder="Search farmer or settlement ID..."
            toolbarRight={
              <div className="flex flex-wrap items-center gap-2">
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

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter by status"
                  className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="Ready">Ready</option>
                  <option value="Pending">Pending</option>
                  <option value="Paid">Paid</option>
                </select>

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
              </div>
            }
          />
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4">
              <div className="text-xs text-[var(--text-secondary)]">Total Base Payroll</div>
              <div className="text-xl font-bold mt-1">{formatCurrency(staffTotals.base)}</div>
            </div>
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4">
              <div className="text-xs text-[var(--text-secondary)]">Staff Loan / Advance Deductions</div>
              <div className="text-xl font-bold text-amber-700 dark:text-amber-300 mt-1">
                -{formatCurrency(staffTotals.deductions)}
              </div>
            </div>
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4">
              <div className="text-xs text-[var(--text-secondary)]">Net Staff Salary Payable</div>
              <div className="text-xl font-bold text-[var(--accent-primary)] mt-1">
                {formatCurrency(staffTotals.net)}
              </div>
            </div>
          </div>

          <DataTable
            columns={staffColumns}
            data={filteredStaff}
            storageKey="mtcrm_payments_staff_table"
            hasExtraActiveFilters={hasStaffFilters}
            onResetExtra={() => {
              resetStaffNameFilter();
              resetStaffStatusFilter();
              resetStaffFromDate();
              resetStaffToDate();
            }}
            onRowClick={(row) => setSelectedSlip({ kind: 'STAFF', data: row })}
            searchPlaceholder="Search staff member, role, or payroll ID..."
            toolbarRight={
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={staffNameFilter}
                  onChange={(e) => setStaffNameFilter(e.target.value)}
                  aria-label="Filter by staff name"
                  className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  <option value="ALL">All Staff</option>
                  {staffNameOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>

                <select
                  value={staffStatusFilter}
                  onChange={(e) => setStaffStatusFilter(e.target.value)}
                  aria-label="Filter staff status"
                  className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="Ready">Ready</option>
                  <option value="Paid">Paid</option>
                </select>

                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs">
                  <CalendarDays className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <input
                    type="date"
                    value={staffFromDate}
                    onChange={(e) => setStaffFromDate(e.target.value)}
                    aria-label="Staff salary from date"
                    className="bg-transparent text-[var(--text-primary)] font-medium focus:outline-none"
                  />
                  <span className="text-[var(--text-muted)]">–</span>
                  <input
                    type="date"
                    value={staffToDate}
                    onChange={(e) => setStaffToDate(e.target.value)}
                    aria-label="Staff salary to date"
                    className="bg-transparent text-[var(--text-primary)] font-medium focus:outline-none"
                  />
                </div>
              </div>
            }
          />
        </>
      )}

      {/* Branded Payslip Drawer */}
      <Drawer
        open={Boolean(selectedSlip)}
        onClose={() => setSelectedSlip(null)}
        widthClass="max-w-2xl"
        title={
          selectedSlip
            ? `${selectedSlip.kind === 'STAFF' ? 'Staff Salary Payslip' : 'Farmer Settlement Payslip'} · ${
                selectedSlip.kind === 'STAFF' ? selectedSlip.data.staffName : selectedSlip.data.clientName
              }`
            : 'Payslip'
        }
        subtitle={
          selectedSlip
            ? `${selectedSlip.data.id} · ${
                selectedSlip.kind === 'STAFF' ? selectedSlip.data.month : selectedSlip.data.cycleLabel
              }`
            : ''
        }
        footer={
          selectedSlip && (
            <div className="flex flex-wrap items-center justify-end gap-2 w-full">
              <Button variant="secondary" onClick={() => setSelectedSlip(null)}>
                Close
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  printPayslipDocument({
                    kind: selectedSlip.kind,
                    slip: selectedSlip.data,
                    branding,
                    editedDeductions,
                    selectedPendingItems: selectedSlipPendingItems.filter((i) =>
                      selectedPendingIds.includes(i.id)
                    ),
                  })
                }
              >
                <Printer className="w-4 h-4" />
                Print / Save PDF
              </Button>
              {(canEdit || canApprove) && (
                <Button
                  variant="secondary"
                  loading={sendingRowId === selectedSlip.data.id}
                  onClick={() => handleSendSingleMail(selectedSlip.kind, selectedSlip.data)}
                >
                  <Mail className="w-4 h-4 text-[var(--accent-primary)]" />
                  Send Payslip to Mail
                </Button>
              )}
              {selectedSlip.data.status !== 'Paid' && canApprove && (
                <Button
                  onClick={selectedSlip.kind === 'STAFF' ? handleMarkStaffPaid : handleMarkClientPaid}
                >
                  <CheckCircle className="w-4 h-4" />
                  Confirm Payout ({formatCurrency(combinedTotalToPay)})
                </Button>
              )}
            </div>
          )
        }
      >
        {selectedSlip && (
          <div className="space-y-4 text-sm">
            {/* Branded Company Payslip Card */}
            <PayslipDocument
              kind={selectedSlip.kind}
              slip={selectedSlip.data}
              branding={branding}
              editedDeductions={editedDeductions}
              onChangeDeduction={(k, val) => setEditedDeductions((prev) => ({ ...prev, [k]: val }))}
              selectedPendingItems={selectedSlipPendingItems.filter((item) =>
                selectedPendingIds.includes(item.id)
              )}
            />

            {/* Previous Pending Checkboxes (Client Settlement only) */}
            {selectedSlip.kind === 'CLIENT' &&
              selectedSlip.data.status !== 'Paid' &&
              selectedSlipPendingItems.length > 0 && (
                <div className="p-4 rounded-2xl border border-amber-500/35 bg-amber-500/8 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                        Previous Month Pending Payable ({selectedSlipPendingItems.length})
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        Select pending cycles to settle together with this payslip.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedPendingIds.length === selectedSlipPendingItems.length) {
                          setSelectedPendingIds([]);
                        } else {
                          setSelectedPendingIds(selectedSlipPendingItems.map((i) => i.id));
                        }
                      }}
                      className="text-xs font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer shrink-0"
                    >
                      {selectedPendingIds.length === selectedSlipPendingItems.length
                        ? 'Unselect All'
                        : 'Select All'}
                    </button>
                  </div>

                  <div className="space-y-2">
                    {selectedSlipPendingItems.map((pendingItem) => {
                      const checked = selectedPendingIds.includes(pendingItem.id);
                      return (
                        <label
                          key={pendingItem.id}
                          className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                            checked
                              ? 'bg-[var(--bg-surface)] border-[var(--accent-primary)]'
                              : 'bg-[var(--bg-surface)]/70 border-[var(--border-subtle)] hover:border-amber-500/50'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePendingId(pendingItem.id)}
                              className="w-4 h-4 accent-[var(--accent-primary)] rounded cursor-pointer shrink-0"
                            />
                            <span className="min-w-0">
                              <span className="block text-xs font-bold text-[var(--text-primary)] truncate">
                                {pendingItem.monthLabel || pendingItem.cycleLabel}
                              </span>
                              <span className="block text-[11px] text-[var(--text-muted)]">
                                {pendingItem.cycleLabel} · {pendingItem.id}
                              </span>
                            </span>
                          </span>
                          <span className="text-xs font-extrabold text-amber-700 dark:text-amber-300 shrink-0">
                            {formatCurrency(pendingItem.netPayable)}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

            {/* Payment Input when Unpaid */}
            {selectedSlip.data.status !== 'Paid' && canApprove && (
              <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/45">
                {selectedSlip.kind === 'CLIENT' ? (
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                      Bank Transfer UTR / Reference (optional)
                    </label>
                    <input
                      type="text"
                      value={utrInput}
                      onChange={(e) => setUtrInput(e.target.value)}
                      placeholder="e.g. HDFC61216904488"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                      Salary Payment Mode
                    </label>
                    <select
                      value={staffPayMode}
                      onChange={(e) => setStaffPayMode(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm cursor-pointer"
                    >
                      <option value="Bank / UPI">Bank / UPI Transfer</option>
                      <option value="Hand Cash">Hand Cash</option>
                    </select>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Prompt for Custom Recipient Email when Profile Email is Missing */}
      <Modal
        open={Boolean(customMailTarget)}
        onClose={() => setCustomMailTarget(null)}
        maxWidth="max-w-md"
        title="Send Payslip by Email"
        subtitle={
          customMailTarget
            ? `No email is saved on profile for ${
                customMailTarget.kind === 'STAFF'
                  ? customMailTarget.slip.staffName
                  : customMailTarget.slip.clientName
              }. Enter recipient email below:`
            : ''
        }
      >
        {customMailTarget && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendSingleMail(customMailTarget.kind, customMailTarget.slip, customMailTarget.email);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Recipient Email Address *
              </label>
              <input
                type="email"
                required
                value={customMailTarget.email}
                onChange={(e) =>
                  setCustomMailTarget((prev) => (prev ? { ...prev, email: e.target.value } : null))
                }
                placeholder="name@example.com"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setCustomMailTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={sendingRowId === customMailTarget.slip.id}>
                <Send className="w-3.5 h-3.5" />
                Send Payslip Email
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Bulk Send All Staff & Client Payslips Modal */}
      <Modal
        open={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        maxWidth="max-w-lg"
        title="Send All Payslips via Email"
        subtitle={`Uses ${branding.companyName} logo & branding from Settings.`}
      >
        <div className="space-y-4 text-sm">
          <div className="space-y-2">
            {[
              {
                key: 'ALL',
                title: 'All Staff & Client Payslips',
                desc: `Clients: ${scopeTargetCounts.clientWithMail}/${scopeTargetCounts.clientsTotal} with email · Staff: ${scopeTargetCounts.staffWithMail}/${scopeTargetCounts.staffTotal} with email`,
              },
              {
                key: 'CLIENT',
                title: 'All Filtered Client / Farmer Payslips',
                desc: `${scopeTargetCounts.clientWithMail} of ${scopeTargetCounts.clientsTotal} filtered farmers have email addresses`,
              },
              {
                key: 'STAFF',
                title: 'All Filtered Staff Salary Payslips',
                desc: `${scopeTargetCounts.staffWithMail} of ${scopeTargetCounts.staffTotal} filtered staff have email addresses`,
              },
            ].map((opt) => (
              <label
                key={opt.key}
                className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer ${
                  bulkScope === opt.key
                    ? 'bg-[var(--color-pasture-50)] dark:bg-[var(--color-pasture-900)]/30 border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-surface-muted)]/40 border-[var(--border-subtle)]'
                }`}
              >
                <input
                  type="radio"
                  name="bulkScope"
                  checked={bulkScope === opt.key}
                  onChange={() => setBulkScope(opt.key)}
                  className="mt-0.5 accent-[var(--accent-primary)] cursor-pointer"
                />
                <div>
                  <div className="text-xs font-bold text-[var(--text-primary)]">{opt.title}</div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{opt.desc}</div>
                </div>
              </label>
            ))}
          </div>

          {bulkResult && (
            <div className="p-3.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs space-y-1.5">
              <div className="font-bold text-[var(--text-primary)]">Delivery Summary</div>
              <div className="flex flex-wrap gap-3">
                <Badge tone="success">Sent: {bulkResult.sentCount}</Badge>
                <Badge tone="warning">Skipped (No Email): {bulkResult.skippedCount}</Badge>
                {bulkResult.failedCount > 0 && <Badge tone="danger">Failed: {bulkResult.failedCount}</Badge>}
              </div>
              {bulkResult.skippedNoEmail?.length > 0 && (
                <div className="text-[11px] text-[var(--text-muted)] pt-1">
                  Missing email: {bulkResult.skippedNoEmail.map((x) => `${x.name} (${x.id})`).join(', ')}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setBulkModalOpen(false)}>
              Close
            </Button>
            <Button onClick={handleSendBulkMail} loading={sendingBulk}>
              <Send className="w-4 h-4" />
              Dispatch Payslip Emails
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

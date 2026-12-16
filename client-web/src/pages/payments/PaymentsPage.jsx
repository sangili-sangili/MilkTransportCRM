import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckCircle, Download, FileText, RefreshCw } from 'lucide-react';
import { paymentService } from '../../api';
import { Badge, Button, DataTable, Drawer } from '../../components/ui';
import { useToast } from '../../context';
import { usePermission, usePersistedState } from '../../hooks';
import {
  exportToExcel,
  formatCurrency,
  formatLiters,
  getRecentCycles,
  getSettlementCycleWindow,
} from '../../utils';

export function PaymentsPage() {
  const { canApprove } = usePermission('payments');
  const toast = useToast();
  const [settlements, setSettlements] = useState([]);
  const [generating, setGenerating] = useState(false);

  const currentMonthRange = useMemo(() => getSettlementCycleWindow(new Date(), '30_DAY'), []);

  // Persisted filters (Date defaults to current month; reset only via Reset button)
  const [cycleFilter, setCycleFilter, resetCycleFilter] = usePersistedState('mtcrm_payments_cycle', 'ALL');
  const [clientNameFilter, setClientNameFilter, resetClientNameFilter] = usePersistedState('mtcrm_payments_client', 'ALL');
  const [statusFilter, setStatusFilter, resetStatusFilter] = usePersistedState('mtcrm_payments_status', 'ALL');
  const [fromDate, setFromDate, resetFromDate] = usePersistedState(
    'mtcrm_payments_from_date',
    currentMonthRange.startDate
  );
  const [toDate, setToDate, resetToDate] = usePersistedState(
    'mtcrm_payments_to_date',
    currentMonthRange.endDate
  );

  // Payslip Drawer, editable deductions & previous-pending checkboxes
  const [selectedSlip, setSelectedSlip] = useState(null);
  const [selectedPendingIds, setSelectedPendingIds] = useState([]);
  const [editedFeedDeduction, setEditedFeedDeduction] = useState(0);
  const [editedLoanDeduction, setEditedLoanDeduction] = useState(0);
  const [editedAdvanceDeduction, setEditedAdvanceDeduction] = useState(0);
  const [utrInput, setUtrInput] = useState('');

  const recentCycles = useMemo(() => getRecentCycles('15_DAY', 4), []);

  useEffect(() => {
    paymentService.listSettlements().then(setSettlements);
  }, []);

  const clientNameOptions = useMemo(() => {
    return Array.from(new Set(settlements.map((s) => s.clientName).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b)
    );
  }, [settlements]);

  // Previous unpaid/pending cycles for any client relative to a given settlement row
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

  // Pre-fill editable deduction inputs & reset checkboxes whenever opening a different payslip
  useEffect(() => {
    setSelectedPendingIds([]);
    setUtrInput('');
    if (selectedSlip) {
      setEditedFeedDeduction(Number(selectedSlip.feedDeduction || 0));
      setEditedLoanDeduction(Number(selectedSlip.loanDeduction || 0));
      setEditedAdvanceDeduction(Number(selectedSlip.advanceDeduction || 0));
    }
  }, [selectedSlip?.id]);

  const filtered = useMemo(() => {
    return settlements.filter((s) => {
      if (cycleFilter !== 'ALL' && s.cycleType !== cycleFilter) return false;
      if (clientNameFilter !== 'ALL' && s.clientName !== clientNameFilter) return false;
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (fromDate && (s.cycleDate || '') < fromDate) return false;
      if (toDate && (s.cycleDate || '') > toDate) return false;
      return true;
    });
  }, [settlements, cycleFilter, clientNameFilter, statusFilter, fromDate, toDate]);

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, row) => {
        acc.gross += row.grossMilkAmount;
        acc.deductions += row.feedDeduction + row.loanDeduction + row.advanceDeduction;
        acc.net += row.netPayable;
        return acc;
      },
      { gross: 0, deductions: 0, net: 0 }
    );
  }, [filtered]);

  const selectedSlipPendingItems = useMemo(() => {
    return getPreviousPendingForRow(selectedSlip);
  }, [selectedSlip, settlements]);

  const selectedPreviousPendingAmount = useMemo(() => {
    return selectedSlipPendingItems
      .filter((item) => selectedPendingIds.includes(item.id))
      .reduce((sum, item) => sum + Number(item.netPayable || 0), 0);
  }, [selectedSlipPendingItems, selectedPendingIds]);

  const currentSlipEditedNet = selectedSlip
    ? Math.max(
        0,
        Number(selectedSlip.grossMilkAmount || 0) +
          Number(selectedSlip.transportBonus || 0) -
          Number(editedFeedDeduction || 0) -
          Number(editedLoanDeduction || 0) -
          Number(editedAdvanceDeduction || 0)
      )
    : 0;

  const combinedTotalToPay = currentSlipEditedNet + selectedPreviousPendingAmount;

  const togglePendingId = (id) => {
    setSelectedPendingIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleMarkPaid = async () => {
    if (!selectedSlip) return;
    const utr = utrInput.trim() || `UTR${Date.now().toString().slice(-10)}`;
    const idsToPay = [selectedSlip.id, ...selectedPendingIds];
    const paidItemsSnapshot = selectedSlipPendingItems.filter((item) =>
      selectedPendingIds.includes(item.id)
    );

      const res = await paymentService.markPaid(selectedSlip.id, utr, selectedPendingIds, {
      feedDeduction: Number(editedFeedDeduction || 0),
      loanDeduction: Number(editedLoanDeduction || 0),
      advanceDeduction: Number(editedAdvanceDeduction || 0),
    });
    toast.success(`Settlement ${selectedSlip.id} marked Paid (${formatCurrency(combinedTotalToPay)}).`);

    setSettlements((prev) =>
      prev.map((row) => {
        if (!idsToPay.includes(row.id)) return row;
        return {
          ...row,
          status: 'Paid',
          paidAt: res.paidAt,
          utrNumber: utr,
          ...(row.id === selectedSlip.id
            ? {
                feedDeduction: Number(editedFeedDeduction || 0),
                loanDeduction: Number(editedLoanDeduction || 0),
                advanceDeduction: Number(editedAdvanceDeduction || 0),
                netPayable: currentSlipEditedNet,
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
            feedDeduction: Number(editedFeedDeduction || 0),
            loanDeduction: Number(editedLoanDeduction || 0),
            advanceDeduction: Number(editedAdvanceDeduction || 0),
            netPayable: currentSlipEditedNet,
            status: 'Paid',
            paidAt: res.paidAt,
            utrNumber: utr,
            settledPendingItems: paidItemsSnapshot,
          }
        : null
    );
    setSelectedPendingIds([]);
    setUtrInput('');
  };

  const columns = [
    { key: 'id', header: 'Settlement ID' },
    { key: 'clientName', header: 'Farmer / Client' },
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
      header: 'Payslip',
      render: (r) => (
        <Button
          size="sm"
          variant="secondary"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedSlip(r);
          }}
        >
          <FileText className="w-3.5 h-3.5" />
          View Slip
        </Button>
      ),
    },
  ];

  const hasExtraActiveFilters =
    cycleFilter !== 'ALL' ||
    clientNameFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    fromDate !== currentMonthRange.startDate ||
    toDate !== currentMonthRange.endDate;

  const handleGenerateCycle = async () => {
    setGenerating(true);
    try {
      const targetCycle = cycleFilter === '30_DAY' ? '30_DAY' : '15_DAY';
      const batch = await paymentService.generateSettlements({ cycleType: targetCycle });
      const refreshed = await paymentService.listSettlements();
      setSettlements(refreshed || []);
      toast.success(`Generated ${batch?.generatedCount ?? 0} settlements for ${batch?.cycleLabel || targetCycle}.`);
    } finally {
      setGenerating(false);
    }
  };

  const handleResetFilters = () => {
    resetCycleFilter();
    resetClientNameFilter();
    resetStatusFilter();
    resetFromDate();
    resetToDate();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">15 / 30-Day Settlement Engine</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Cycle-wise farmer payouts with automatic feed, cattle loan, and cash advance deductions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canApprove && (
            <Button onClick={handleGenerateCycle} loading={generating}>
              <RefreshCw className="w-4 h-4" />
              Generate Cycle Batch
            </Button>
          )}
          <Button
            variant="secondary"
            onClick={() => exportToExcel(filtered, 'milk-settlement-cycle', 'Settlements')}
          >
            <Download className="w-4 h-4" />
            Export Payout Sheet
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4">
          <div className="text-xs text-[var(--text-secondary)]">Gross Milk Value</div>
          <div className="text-xl font-bold mt-1">{formatCurrency(totals.gross)}</div>
        </div>
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4">
          <div className="text-xs text-[var(--text-secondary)]">Total Feed &amp; Loan Recoveries</div>
          <div className="text-xl font-bold text-amber-700 dark:text-amber-300 mt-1">
            -{formatCurrency(totals.deductions)}
          </div>
        </div>
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4">
          <div className="text-xs text-[var(--text-secondary)]">Net Settlement Disbursal</div>
          <div className="text-xl font-bold text-[var(--accent-primary)] mt-1">{formatCurrency(totals.net)}</div>
        </div>
      </div>

      {/* Cycle Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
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
        <div className="text-xs text-[var(--text-muted)]">
          Latest window: <strong>{recentCycles[0]?.label}</strong>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        storageKey="mtcrm_payments_table"
        hasExtraActiveFilters={hasExtraActiveFilters}
        onResetExtra={handleResetFilters}
        onRowClick={(row) => setSelectedSlip(row)}
        searchPlaceholder="Search farmer or settlement ID..."
        toolbarRight={
          <div className="flex flex-wrap items-center gap-2">
            {/* Client Name Filter */}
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

            {/* Status Filter */}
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

            {/* Date Filter (defaults to current month) */}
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

      {/* Payslip Drawer */}
      <Drawer
        open={Boolean(selectedSlip)}
        onClose={() => setSelectedSlip(null)}
        title={selectedSlip ? `Farmer Payslip · ${selectedSlip.clientName}` : 'Payslip'}
        subtitle={selectedSlip ? `${selectedSlip.id} · ${selectedSlip.cycleLabel}` : ''}
        footer={
          selectedSlip && (
            <>
              <Button variant="secondary" onClick={() => setSelectedSlip(null)}>
                Close
              </Button>
              {selectedSlip.status !== 'Paid' && canApprove && (
                <Button onClick={handleMarkPaid}>
                  <CheckCircle className="w-4 h-4" />
                  Confirm Payout ({formatCurrency(combinedTotalToPay)})
                </Button>
              )}
            </>
          )
        }
      >
        {selectedSlip && (
          <div className="space-y-5 text-sm">
            <div className="p-4 rounded-2xl bg-[var(--color-pasture-50)] dark:bg-[var(--color-pasture-900)]/40 border border-[var(--color-pasture-200)] dark:border-[var(--color-pasture-700)] flex items-center justify-between">
              <div>
                <div className="text-xs text-[var(--text-secondary)]">
                  {selectedPreviousPendingAmount > 0
                    ? 'Total Payable (Current + Selected Pending)'
                    : 'Current Cycle Net Payable'}
                </div>
                <div className="text-2xl font-extrabold text-[var(--accent-primary)] mt-0.5">
                  {formatCurrency(combinedTotalToPay)}
                </div>
                {selectedPreviousPendingAmount > 0 && (
                  <div className="text-[11px] text-[var(--text-secondary)] mt-1">
                    Current {formatCurrency(currentSlipEditedNet)} + Previous Pending{' '}
                    {formatCurrency(selectedPreviousPendingAmount)}
                  </div>
                )}
              </div>
              <Badge
                tone={
                  selectedSlip.status === 'Paid'
                    ? 'success'
                    : selectedSlip.status === 'Pending'
                      ? 'danger'
                      : 'warning'
                }
              >
                {selectedSlip.status}
              </Badge>
            </div>

            {/* Previous Month Pending Payable Checkboxes (shown only if pending items exist) */}
            {selectedSlip.status !== 'Paid' && selectedSlipPendingItems.length > 0 && (
              <div className="p-4 rounded-2xl border border-amber-500/35 bg-amber-500/8 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                      Previous Month Pending Payable ({selectedSlipPendingItems.length})
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                      Select pending month payments to settle together with this payslip.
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
                    {selectedPendingIds.length === selectedSlipPendingItems.length ? 'Unselect All' : 'Select All'}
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

            <div className="space-y-2.5 border border-[var(--border-subtle)] rounded-2xl p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Milk Supply Summary
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Total Milk Supplied</span>
                <span className="font-semibold">{formatLiters(selectedSlip.totalLiters)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Gross Milk Value</span>
                <span className="font-semibold">{formatCurrency(selectedSlip.grossMilkAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Quality / Transport Bonus</span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                  +{formatCurrency(selectedSlip.transportBonus)}
                </span>
              </div>
            </div>

            <div className="space-y-2.5 border border-[var(--border-subtle)] rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Cycle Deductions {selectedSlip.status !== 'Paid' && '(Editable)'}
                </div>
                {selectedSlip.status !== 'Paid' && (
                  <span className="text-[10px] text-[var(--text-muted)]">
                    Adjust partial deduction amount
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">Cow Food / Feed Deduction</span>
                {selectedSlip.status !== 'Paid' ? (
                  <input
                    type="number"
                    min="0"
                    value={editedFeedDeduction}
                    onChange={(e) => setEditedFeedDeduction(Number(e.target.value || 0))}
                    className="w-28 px-2.5 py-1 text-right rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] font-semibold text-amber-700 dark:text-amber-300"
                  />
                ) : (
                  <span className="text-amber-700 dark:text-amber-300">-{formatCurrency(selectedSlip.feedDeduction)}</span>
                )}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">Cattle Loan EMI</span>
                {selectedSlip.status !== 'Paid' ? (
                  <input
                    type="number"
                    min="0"
                    value={editedLoanDeduction}
                    onChange={(e) => setEditedLoanDeduction(Number(e.target.value || 0))}
                    className="w-28 px-2.5 py-1 text-right rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] font-semibold text-amber-700 dark:text-amber-300"
                  />
                ) : (
                  <span className="text-amber-700 dark:text-amber-300">-{formatCurrency(selectedSlip.loanDeduction)}</span>
                )}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">Cash Advance Recovery</span>
                {selectedSlip.status !== 'Paid' ? (
                  <input
                    type="number"
                    min="0"
                    value={editedAdvanceDeduction}
                    onChange={(e) => setEditedAdvanceDeduction(Number(e.target.value || 0))}
                    className="w-28 px-2.5 py-1 text-right rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] font-semibold text-amber-700 dark:text-amber-300"
                  />
                ) : (
                  <span className="text-amber-700 dark:text-amber-300">-{formatCurrency(selectedSlip.advanceDeduction)}</span>
                )}
              </div>
            </div>

            {selectedSlip.status === 'Paid' ? (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs space-y-1.5">
                <div className="font-semibold text-emerald-700 dark:text-emerald-300">Settled &amp; Disbursed</div>
                <div>Paid Date: {selectedSlip.paidAt}</div>
                <div>Bank UTR: <code>{selectedSlip.utrNumber}</code></div>
                {Array.isArray(selectedSlip.settledPendingItems) &&
                  selectedSlip.settledPendingItems.length > 0 && (
                    <div className="pt-1 border-t border-emerald-500/20">
                      <div className="font-semibold">Included Previous Pending Cycles:</div>
                      {selectedSlip.settledPendingItems.map((item) => (
                        <div key={item.id}>
                          • {item.monthLabel || item.cycleLabel} ({item.cycleLabel}) — {formatCurrency(item.netPayable)}
                        </div>
                      ))}
                    </div>
                  )}
              </div>
            ) : (
              canApprove && (
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    Bank Transfer UTR / Reference (optional)
                  </label>
                  <input
                    type="text"
                    value={utrInput}
                    onChange={(e) => setUtrInput(e.target.value)}
                    placeholder="e.g. HDFC61216904488"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
                  />
                </div>
              )
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}

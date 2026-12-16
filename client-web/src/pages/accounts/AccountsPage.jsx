import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Coins,
  Download,
  Plus,
  RotateCcw,
  Search,
  Store,
} from 'lucide-react';
import { accountService, settingsService, userService } from '../../api';
import {
  KpiCashArt,
  KpiFeedSackArt,
  KpiInflowArt,
  KpiOutflowArt,
} from '../../assets/PastureArt';
import { Button, Modal, SortableTh } from '../../components/ui';
import { useToast } from '../../context';
import { usePermission, usePersistedState, useTableSort } from '../../hooks';
import { exportToExcel, formatCompactCurrency, formatCurrency, formatDateShort } from '../../utils';
import {
  LoansAndFeedRecoveryView,
  MilkIncomeAndPnLView,
  StaffSalaryCollectionView,
} from './AccountsSubViews';

export function AccountsPage() {
  const { canCreate, canEdit } = usePermission('accounts');
  const toast = useToast();
  const [ledger, setLedger] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [clientsList, setClientsList] = useState([]);
  const [recentDisbursed, setRecentDisbursed] = useState([]);
  const [staffPayroll, setStaffPayroll] = useState([]);
  const [loanFeedAccounts, setLoanFeedAccounts] = useState([]);

  const [entryModal, setEntryModal] = useState(false);
  const [cowFoodModalOpen, setCowFoodModalOpen] = useState(false);

  // Persisted Workspace Tab & Date / Month / Year / Overall Filters (reset only via Reset button)
  const [workspaceTab, setWorkspaceTab] = usePersistedState('mtcrm_acc_workspace_tab', 'cashbook');
  const [periodMode, setPeriodMode, resetPeriodMode] = usePersistedState('mtcrm_acc_period_mode', 'MONTH');
  const [fromDate, setFromDate, resetFromDate] = usePersistedState('mtcrm_acc_from_date', '2026-12-01');
  const [toDate, setToDate, resetToDate] = usePersistedState('mtcrm_acc_to_date', '2026-12-31');
  const [selectedMonth, setSelectedMonth, resetSelectedMonth] = usePersistedState('mtcrm_acc_month', '2026-12');
  const [selectedYear, setSelectedYear, resetSelectedYear] = usePersistedState('mtcrm_acc_year', '2026');
  const [paymentModeFilter, setPaymentModeFilter, resetPaymentModeFilter] = usePersistedState('mtcrm_acc_pay_mode', 'ALL');
  const [typeFilter, setTypeFilter, resetTypeFilter] = usePersistedState('mtcrm_acc_type', 'ALL');
  const [searchQuery, setSearchQuery, resetSearchQuery] = usePersistedState('mtcrm_acc_query', '');

  const { sortConfig, requestSort, sortRows, resetSort } = useTableSort(
    'date',
    'desc',
    'mtcrm_acc_ledger_sort'
  );

  const [entryForm, setEntryForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    account: 'HDFC Operating A/c',
    paymentMode: 'Bank / UPI',
    category: 'Factory Revenue',
    description: '',
    type: 'CREDIT',
    amount: '',
  });

  const [cowFoodForm, setCowFoodForm] = useState({
    clientName: '',
    dealerId: '',
    foodId: '',
    packetCount: '5',
    unitPrice: '460',
    cycleDeductionAmount: '1150',
    paymentMode: 'Cycle Deduction',
  });

  const refreshAccountsData = async () => {
    const [ledgerData, disbursedData, payrollData, loanData, settingsData, usersData] = await Promise.all([
      accountService.getLedger(),
      accountService.getRecentFeedDisbursed(),
      accountService.getStaffPayroll(),
      accountService.getLoanFeedAccounts(),
      settingsService.getSettings(),
      userService.listByGroup(),
    ]);
    setLedger(ledgerData || []);
    setRecentDisbursed(disbursedData || []);
    setStaffPayroll(payrollData || []);
    setLoanFeedAccounts(loanData || []);
    setDealers(settingsData?.thirdPartyCowFoodDealers || []);
    setClientsList(usersData?.clients || []);
  };

  useEffect(() => {
    refreshAccountsData();
  }, []);

  const openCowFoodBuyModal = () => {
    const firstDealer = dealers[0];
    const firstFood = firstDealer?.foods?.[0];
    const unitPrice = firstFood?.ratePerBag || 460;
    const total = 5 * unitPrice;
    setCowFoodForm({
      clientName: clientsList[0]?.name || 'Ramasamy Dairy Farm',
      dealerId: firstDealer?.id || '',
      foodId: firstFood?.id || '',
      packetCount: '5',
      unitPrice: String(unitPrice),
      cycleDeductionAmount: String(Math.round(total / 2)),
      paymentMode: 'Cycle Deduction',
    });
    setCowFoodModalOpen(true);
  };

  const selectedCowFoodDealer = useMemo(
    () => dealers.find((d) => d.id === cowFoodForm.dealerId) || dealers[0],
    [dealers, cowFoodForm.dealerId]
  );

  const availableYears = useMemo(() => {
    const years = new Set(['2026', '2025']);
    ledger.forEach((t) => {
      if (t.date?.length >= 4) years.add(t.date.slice(0, 4));
    });
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [ledger]);

  const periodFilteredLedger = useMemo(() => {
    return ledger.filter((row) => {
      const d = row.date || '';
      if (periodMode === 'DATE') {
        if (fromDate && d < fromDate) return false;
        if (toDate && d > toDate) return false;
      } else if (periodMode === 'MONTH') {
        if (selectedMonth && !d.startsWith(selectedMonth)) return false;
      } else if (periodMode === 'YEAR') {
        if (selectedYear && !d.startsWith(selectedYear)) return false;
      }
      if (paymentModeFilter !== 'ALL' && (row.paymentMode || 'Bank / UPI') !== paymentModeFilter) {
        return false;
      }
      return true;
    });
  }, [ledger, periodMode, fromDate, toDate, selectedMonth, selectedYear, paymentModeFilter]);

  const kpiTotals = useMemo(() => {
    const inflow = periodFilteredLedger
      .filter((t) => t.type === 'CREDIT')
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);
    const outflow = periodFilteredLedger
      .filter((t) => t.type === 'DEBIT')
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);

    const factoryInflow = periodFilteredLedger
      .filter((t) => t.type === 'CREDIT' && t.category.toLowerCase().includes('factory'))
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const customerInflow = periodFilteredLedger
      .filter((t) => t.type === 'CREDIT' && t.category.toLowerCase().includes('customer'))
      .reduce((s, t) => s + Number(t.amount || 0), 0);

    const clientOutflow = periodFilteredLedger
      .filter((t) => t.type === 'DEBIT' && t.category.toLowerCase().includes('client'))
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const otherOutflow = outflow - clientOutflow;

    const handCashNet = periodFilteredLedger
      .filter((t) => t.paymentMode === 'Hand Cash')
      .reduce((s, t) => s + (t.type === 'CREDIT' ? Number(t.amount || 0) : -Number(t.amount || 0)), 0);

    const netBalance = inflow - outflow;
    const bankNet = netBalance - handCashNet;

    const totalCowFoodBags = recentDisbursed.reduce((sum, d) => sum + Number(d.bags || 0), 0);
    const totalCowFoodAmt = recentDisbursed.reduce((sum, d) => sum + Number(d.totalAmount || 0), 0);

    return {
      inflow,
      outflow,
      netBalance,
      factoryInflow,
      customerInflow,
      clientOutflow,
      otherOutflow,
      handCashNet,
      bankNet,
      totalCowFoodBags,
      totalCowFoodAmt,
    };
  }, [periodFilteredLedger, recentDisbursed]);

  const dealerPurchaseSummary = useMemo(() => {
    return dealers.map((d) => {
      const matched = recentDisbursed.filter((item) => item.dealerName === d.dealerName);
      const bags = matched.reduce((s, i) => s + Number(i.bags || 0), 0);
      const amount = matched.reduce((s, i) => s + Number(i.totalAmount || 0), 0);
      return { ...d, bagsBought: bags, totalAmountBought: amount };
    });
  }, [dealers, recentDisbursed]);

  const filteredLedgerTable = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return periodFilteredLedger.filter((row) => {
      if (typeFilter !== 'ALL' && row.type !== typeFilter) return false;
      if (q) {
        const hay = `${row.id} ${row.description} ${row.category} ${row.account} ${row.paymentMode || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [periodFilteredLedger, typeFilter, searchQuery]);

  const sortedLedger = useMemo(
    () => sortRows(filteredLedgerTable),
    [filteredLedgerTable, sortRows]
  );

  const hasActiveFilters =
    periodMode !== 'MONTH' ||
    selectedMonth !== '2026-12' ||
    paymentModeFilter !== 'ALL' ||
    typeFilter !== 'ALL' ||
    Boolean(searchQuery.trim()) ||
    sortConfig.key !== 'date' ||
    sortConfig.direction !== 'desc';

  const handleResetFilters = () => {
    resetPeriodMode();
    resetFromDate();
    resetToDate();
    resetSelectedMonth();
    resetSelectedYear();
    resetPaymentModeFilter();
    resetTypeFilter();
    resetSearchQuery();
    resetSort();
  };

  const handlePaySalary = async (id, mode, customLoanDeduct, customAdvDeduct) => {
    await accountService.payStaffSalary(id, mode, customLoanDeduct, customAdvDeduct);
    refreshAccountsData();
    toast.success('Staff monthly salary marked as Paid.');
  };

  const handleGenerateStaffPayroll = async (monthKey) => {
    const res = await accountService.generateStaffPayroll({ monthKey });
    refreshAccountsData();
    toast.success(`Monthly payroll generated for ${res?.monthKey || monthKey} (${res?.generatedCount ?? 0} staff).`);
  };

  const handleRecordRecovery = async (id, amount, mode) => {
    await accountService.recordRecovery(id, amount, mode);
    refreshAccountsData();
    toast.success(`Recovery of ${formatCurrency(amount)} posted to Cashbook.`);
  };

  const handleUpdateCycleDeduction = async (id, amount) => {
    await accountService.updateCycleDeduction(id, amount);
    refreshAccountsData();
    toast.success('Scheduled deduction amount updated.');
  };

  const handleSaveThirdPartyCowFoodBuy = async (e) => {
    e.preventDefault();
    const selectedFood = (selectedCowFoodDealer?.foods || []).find((f) => f.id === cowFoodForm.foodId);
    await accountService.recordThirdPartyCowFoodPurchase({
      clientName: cowFoodForm.clientName,
      dealerName: selectedCowFoodDealer?.dealerName || 'AVS Cow Store',
      feedName: selectedFood?.name || 'Cattle Feed',
      packetCount: Number(cowFoodForm.packetCount || 1),
      unitPrice: Number(cowFoodForm.unitPrice || 0),
      cycleDeductionAmount: Number(cowFoodForm.cycleDeductionAmount || 0),
      paymentMode: cowFoodForm.paymentMode,
    });
    await refreshAccountsData();
    toast.success('Third-party cow food purchase recorded.');
    setCowFoodModalOpen(false);
  };

  const handleAddEntry = async (e) => {
    e.preventDefault();
    await accountService.addLedgerEntry({
      date: entryForm.date,
      account: entryForm.paymentMode === 'Hand Cash' ? 'Petty Cashbook' : entryForm.account,
      paymentMode: entryForm.paymentMode,
      category: entryForm.category,
      description: entryForm.description,
      type: entryForm.type,
      amount: Number(entryForm.amount || 0),
      status: 'Cleared',
    });
    refreshAccountsData();
    toast.success('Ledger transaction posted.');
    setEntryModal(false);
    setEntryForm({
      date: new Date().toISOString().slice(0, 10),
      account: 'HDFC Operating A/c',
      paymentMode: 'Bank / UPI',
      category: 'Factory Revenue',
      description: '',
      type: 'CREDIT',
      amount: '',
    });
  };

  const handleExportLedger = () => {
    const rows = sortedLedger.map((r) => ({
      Date: formatDateShort(r.date),
      Reference: r.id,
      Description: r.description,
      Category: r.category,
      'Payment Mode': r.paymentMode || 'Bank / UPI',
      Account: r.account,
      Type: r.type === 'CREDIT' ? 'Credit' : 'Debit',
      'Amount (INR)': r.amount,
      Status: r.status || 'Cleared',
    }));
    exportToExcel(rows, 'cashbook-double-entry-ledger', 'Ledger');
  };

  const periodLabel =
    periodMode === 'ALL'
      ? 'Overall (All Time)'
      : periodMode === 'YEAR'
        ? `Year ${selectedYear}`
        : periodMode === 'MONTH'
          ? selectedMonth
          : `${fromDate || 'Start'} to ${toDate || 'End'}`;

  return (
    <div className="space-y-4">
      {/* Global Period Filter Bar: Date, Month, Year, Overall + Payment Mode + Reset */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-0.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs">
            {[
              { key: 'DATE', label: 'Date Range' },
              { key: 'MONTH', label: 'Month' },
              { key: 'YEAR', label: 'Year' },
              { key: 'ALL', label: 'Overall' },
            ].map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setPeriodMode(m.key)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                  periodMode === m.key
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] font-semibold shadow-2xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {periodMode === 'DATE' && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]">
                <CalendarDays className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="bg-transparent font-medium focus:outline-none"
                />
              </div>
              <span className="text-[var(--text-muted)]">to</span>
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]">
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="bg-transparent font-medium focus:outline-none"
                />
              </div>
            </div>
          )}

          {periodMode === 'MONTH' && (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Filter by month"
              className="px-2.5 py-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs font-medium"
            />
          )}

          {periodMode === 'YEAR' && (
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              aria-label="Filter by year"
              className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs font-medium cursor-pointer"
            >
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          )}

          <select
            value={paymentModeFilter}
            onChange={(e) => setPaymentModeFilter(e.target.value)}
            aria-label="Filter by payment mode"
            className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs font-medium cursor-pointer"
          >
            <option value="ALL">All Payment Modes</option>
            <option value="Bank / UPI">Bank / UPI</option>
            <option value="Hand Cash">Hand Cash</option>
            <option value="Cycle Deduction">Cycle Deduction</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetFilters}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
              hasActiveFilters
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]'
            }`}
            title="Reset all filters & sorting"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          {canCreate && (
            <Button size="sm" onClick={() => setEntryModal(true)}>
              <Plus className="w-3.5 h-3.5" />
              Add Transaction
            </Button>
          )}
        </div>
      </section>

      {/* Row 1: 4 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="relative overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="absolute right-0 top-1 pointer-events-none">
            <KpiInflowArt className="w-20 h-20 opacity-90" />
          </div>
          <div className="relative z-10">
            <div className="w-8 h-8 rounded-xl bg-[#e6f4ec] dark:bg-[#1e3d2f] text-[#2D6A4F] dark:text-[#52B788] flex items-center justify-center mb-2.5">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
            <div className="text-xs font-semibold text-[var(--text-secondary)]">Total Cash Inflow</div>
            <div className="text-2xl font-extrabold text-[var(--text-primary)] tracking-tight mt-0.5">
              {formatCurrency(kpiTotals.inflow)}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1">
              Factory: {formatCompactCurrency(kpiTotals.factoryInflow)} • Customers:{' '}
              {formatCompactCurrency(kpiTotals.customerInflow)}
            </div>
          </div>
          <div className="mt-3">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#e6f4ec] text-[#2D6A4F] dark:bg-[#1e3d2f] dark:text-[#52B788]">
              {periodLabel}
            </span>
          </div>
        </div>

        <div className="relative overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="absolute right-0 top-1 pointer-events-none">
            <KpiOutflowArt className="w-20 h-20 opacity-90" />
          </div>
          <div className="relative z-10">
            <div className="w-8 h-8 rounded-xl bg-amber-100/80 dark:bg-amber-500/15 text-[#D97736] flex items-center justify-center mb-2.5">
              <ArrowUpRight className="w-4 h-4" />
            </div>
            <div className="text-xs font-semibold text-[var(--text-secondary)]">Total Payout Outflow</div>
            <div className="text-2xl font-extrabold text-[var(--text-primary)] tracking-tight mt-0.5">
              {formatCurrency(kpiTotals.outflow)}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1">
              Client Milk: {formatCompactCurrency(kpiTotals.clientOutflow)} • Staff, Loans &amp; Ops:{' '}
              {formatCompactCurrency(kpiTotals.otherOutflow)}
            </div>
          </div>
          <div className="mt-3">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]">
              Linked Double-Entry
            </span>
          </div>
        </div>

        <div className="relative overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="absolute right-0 top-1 pointer-events-none">
            <KpiCashArt className="w-20 h-20 opacity-90" />
          </div>
          <div className="relative z-10">
            <div className="w-8 h-8 rounded-xl bg-[#e6f4ec] dark:bg-[#1e3d2f] text-[#2D6A4F] dark:text-[#52B788] flex items-center justify-center mb-2.5">
              <Coins className="w-4 h-4" />
            </div>
            <div className="text-xs font-semibold text-[var(--text-secondary)]">Net Cash / P&amp;L</div>
            <div className="text-2xl font-extrabold text-[var(--text-primary)] tracking-tight mt-0.5">
              {formatCurrency(kpiTotals.netBalance)}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1">
              Hand Cash: <strong>{formatCompactCurrency(kpiTotals.handCashNet)}</strong> • Bank:{' '}
              <strong>{formatCompactCurrency(kpiTotals.bankNet)}</strong>
            </div>
          </div>
          <div className="mt-3">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                kpiTotals.netBalance >= 0
                  ? 'bg-[#e6f4ec] text-[#2D6A4F] dark:bg-[#1e3d2f] dark:text-[#52B788]'
                  : 'bg-rose-100 text-rose-700'
              }`}
            >
              {kpiTotals.netBalance >= 0 ? 'Profit / Healthy' : 'Net Loss'}
            </span>
          </div>
        </div>

        {/* Card 4: Third-Party Cow Food Purchases (No Own Warehouse) */}
        <div className="relative overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="absolute right-0 top-1 pointer-events-none">
            <KpiFeedSackArt className="w-20 h-20 opacity-95" />
          </div>
          <div className="relative z-10">
            <div className="w-8 h-8 rounded-xl bg-amber-100/80 dark:bg-amber-500/15 text-[#D97736] flex items-center justify-center mb-2.5">
              <Store className="w-4 h-4" />
            </div>
            <div className="text-xs font-semibold text-[var(--text-secondary)]">
              Third-Party Cow Food Buyed
            </div>
            <div className="text-2xl font-extrabold text-[var(--text-primary)] tracking-tight mt-0.5">
              {kpiTotals.totalCowFoodBags} Bags
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1 truncate">
              Total: {formatCurrency(kpiTotals.totalCowFoodAmt)} • {dealers.length} Linked Stores
            </div>
          </div>
          <div className="mt-3">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100/80 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
              Third-Party Dealers
            </span>
          </div>
        </div>
      </section>

      {/* Workspace Section Tabs */}
      <div className="inline-flex flex-wrap p-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] gap-1">
        {[
          { key: 'cashbook', label: `Cashbook & Cow Food Dealers (${sortedLedger.length})` },
          { key: 'pnl', label: 'Factory vs Customer & P&L' },
          { key: 'staff', label: `Staff Salary & Collection (${staffPayroll.length})` },
          { key: 'loans', label: `Loans, Advances & Cow Food (${loanFeedAccounts.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setWorkspaceTab(t.key)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              workspaceTab === t.key
                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Figma Split View — Cashbook Ledger (8 cols) + Third-Party Cow Food Dealers (4 cols) */}
      {workspaceTab === 'cashbook' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-8 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl shadow-2xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Cashbook &amp; Double-Entry Ledger
              </h2>
              <button
                type="button"
                onClick={handleExportLedger}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[#2D6A4F] text-xs font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Ledger</span>
              </button>
            </div>

            <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-app)]/40 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center p-0.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs">
                {[
                  { key: 'ALL', label: 'All' },
                  { key: 'CREDIT', label: 'Income / Credit' },
                  { key: 'DEBIT', label: 'Expense / Debit' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setTypeFilter(opt.key)}
                    className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                      typeFilter === opt.key
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="relative w-48 sm:w-56">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search narration, mode..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/25"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 text-[11px] font-semibold text-[var(--text-secondary)] whitespace-nowrap">
                    <SortableTh label="Date" sortKey="date" sortConfig={sortConfig} onSort={requestSort} className="px-4 py-2.5" />
                    <SortableTh label="Reference" sortKey="id" sortConfig={sortConfig} onSort={requestSort} className="px-3 py-2.5" />
                    <SortableTh label="Description" sortKey="description" sortConfig={sortConfig} onSort={requestSort} className="px-3 py-2.5" />
                    <SortableTh label="Category" sortKey="category" sortConfig={sortConfig} onSort={requestSort} className="px-3 py-2.5" />
                    <SortableTh label="Mode" sortKey="paymentMode" sortConfig={sortConfig} onSort={requestSort} className="px-3 py-2.5" />
                    <SortableTh label="Type" sortKey="type" sortConfig={sortConfig} onSort={requestSort} className="px-3 py-2.5" />
                    <SortableTh label="Amount (₹)" sortKey="amount" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                  {sortedLedger.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-[var(--text-muted)]">
                        No transactions match your active period or payment mode filters.
                      </td>
                    </tr>
                  ) : (
                    sortedLedger.map((row) => {
                      const isCredit = row.type === 'CREDIT';
                      return (
                        <tr key={row.id} className="hover:bg-[var(--bg-surface-muted)]/35 transition-colors">
                          <td className="px-4 py-3 whitespace-nowrap text-[var(--text-secondary)]">
                            {formatDateShort(row.date)}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap font-semibold text-[var(--text-primary)]">
                            {row.id}
                          </td>
                          <td className="px-3 py-3 font-medium text-[var(--text-primary)] min-w-[180px]">
                            {row.description}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap text-[var(--text-secondary)]">
                            {row.category}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                row.paymentMode === 'Hand Cash'
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                                  : 'bg-sky-500/12 text-sky-700 dark:text-sky-300'
                              }`}
                            >
                              {row.paymentMode || 'Bank / UPI'}
                            </span>
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                isCredit
                                  ? 'bg-[#e6f4ec] text-[#2D6A4F] dark:bg-[#1e3d2f] dark:text-[#52B788]'
                                  : 'bg-amber-100/80 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                              }`}
                            >
                              {isCredit ? 'Credit' : 'Debit'}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-right font-semibold text-[var(--text-primary)]">
                            {formatCurrency(row.amount)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Third-Party Cow Food Dealers & Client Purchases */}
          <div className="lg:col-span-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 shadow-2xs space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  Third-Party Cow Food Purchases
                </h2>
                <p className="text-[11px] text-[var(--text-muted)]">
                  No own warehouse · Linked Settings Stores
                </p>
              </div>
              {canEdit && (
                <Button size="sm" variant="secondary" onClick={openCowFoodBuyModal}>
                  <Plus className="w-3.5 h-3.5" />
                  Buy
                </Button>
              )}
            </div>

            <div className="space-y-2.5">
              {dealerPurchaseSummary.map((dealer) => (
                <div
                  key={dealer.id}
                  className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)]/50 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#f3ead8] dark:bg-amber-900/30 border border-[#e3d3b6] dark:border-amber-700/40 flex items-center justify-center shrink-0 text-[#9c6b2f] dark:text-amber-300">
                        <Store className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {dealer.dealerName}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] truncate">
                          {dealer.location} · {(dealer.foods || []).length} Food Types
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold text-[#2D6A4F] dark:text-[#52B788]">
                        {formatCurrency(dealer.totalAmountBought)}
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)]">{dealer.bagsBought} Bags</div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(dealer.foods || []).map((f) => (
                      <span
                        key={f.id}
                        className="px-2 py-0.5 rounded-full text-[10px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                      >
                        {f.name} · ₹{f.ratePerBag}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
              <div className="text-xs font-bold text-[var(--text-primary)]">
                Recent Client Third-Party Purchases
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {recentDisbursed.map((entry) => (
                  <div key={entry.id} className="text-xs p-2 rounded-lg bg-[var(--bg-surface-muted)]/50">
                    <div className="font-semibold text-[var(--text-primary)]">
                      {entry.clientName} bought {entry.bags} × {entry.feedName}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                      Store: <strong>{entry.dealerName || 'AVS Cow Store'}</strong> •{' '}
                      <strong>{formatCurrency(entry.totalAmount)}</strong>
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">
                      {formatDateShort(entry.date)} • {entry.note}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: Factory vs Customer Milk & Profit & Loss */}
      {workspaceTab === 'pnl' && (
        <MilkIncomeAndPnLView filteredLedger={periodFilteredLedger} periodLabel={periodLabel} />
      )}

      {/* TAB 3: Staff Salary & Collection */}
      {workspaceTab === 'staff' && (
        <StaffSalaryCollectionView
          staffPayroll={staffPayroll}
          onPaySalary={handlePaySalary}
          onGeneratePayroll={handleGenerateStaffPayroll}
          canEdit={canEdit}
        />
      )}

      {/* TAB 4: Loans, Advances & Third-Party Cow Food Recovery */}
      {workspaceTab === 'loans' && (
        <LoansAndFeedRecoveryView
          loanFeedAccounts={loanFeedAccounts}
          onRecordRecovery={handleRecordRecovery}
          onUpdateCycleDeduction={handleUpdateCycleDeduction}
          onOpenCowFoodBuyModal={openCowFoodBuyModal}
          canEdit={canEdit}
        />
      )}

      {/* Record Client Third-Party Cow Food Buy Modal */}
      <Modal
        open={cowFoodModalOpen}
        onClose={() => setCowFoodModalOpen(false)}
        title="Record Client Cow Food Purchase (Third-Party Store)"
        subtitle="Select client, third-party store, food type, and editable cycle deduction amount."
      >
        <form onSubmit={handleSaveThirdPartyCowFoodBuy} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Client / Farmer *</label>
            <input
              type="text"
              required
              list="mtcrm-clients-datalist"
              value={cowFoodForm.clientName}
              onChange={(e) => setCowFoodForm({ ...cowFoodForm, clientName: e.target.value })}
              placeholder="e.g. Ramasamy Dairy Farm"
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            />
            <datalist id="mtcrm-clients-datalist">
              {clientsList.map((c) => (
                <option key={c.id} value={c.name} />
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Third-Party Store *
              </label>
              <select
                value={cowFoodForm.dealerId}
                onChange={(e) => {
                  const nextDealer = dealers.find((d) => d.id === e.target.value);
                  const firstFood = nextDealer?.foods?.[0];
                  const nextRate = firstFood?.ratePerBag || cowFoodForm.unitPrice;
                  setCowFoodForm((p) => ({
                    ...p,
                    dealerId: e.target.value,
                    foodId: firstFood?.id || '',
                    unitPrice: String(nextRate),
                  }));
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              >
                {dealers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.dealerName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Food Type *</label>
              <select
                value={cowFoodForm.foodId}
                onChange={(e) => {
                  const f = (selectedCowFoodDealer?.foods || []).find((item) => item.id === e.target.value);
                  setCowFoodForm((p) => ({
                    ...p,
                    foodId: e.target.value,
                    unitPrice: String(f?.ratePerBag || p.unitPrice),
                  }));
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              >
                {(selectedCowFoodDealer?.foods || []).map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} (₹{f.ratePerBag}/Bag)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Packet / Bag Count *</label>
              <input
                type="number"
                min="1"
                required
                value={cowFoodForm.packetCount}
                onChange={(e) => setCowFoodForm({ ...cowFoodForm, packetCount: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Rate Per Bag (₹) *</label>
              <input
                type="number"
                min="1"
                required
                value={cowFoodForm.unitPrice}
                onChange={(e) => setCowFoodForm({ ...cowFoodForm, unitPrice: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm font-semibold"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[var(--color-pasture-50)] dark:bg-[var(--color-pasture-900)]/40 border border-[var(--color-pasture-200)] dark:border-[var(--color-pasture-700)] flex items-center justify-between text-xs">
            <span>
              Total Buyed ({cowFoodForm.packetCount || 0} Bags from {selectedCowFoodDealer?.dealerName})
            </span>
            <strong className="text-base text-[var(--accent-primary)]">
              {formatCurrency(Number(cowFoodForm.packetCount || 0) * Number(cowFoodForm.unitPrice || 0))}
            </strong>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Settlement Mode</label>
              <select
                value={cowFoodForm.paymentMode}
                onChange={(e) => setCowFoodForm({ ...cowFoodForm, paymentMode: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              >
                <option value="Cycle Deduction">Deduct from Payout Cycle</option>
                <option value="Hand Cash">Paid by Hand Cash</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Cycle Deduction Amount (Editable ₹)
              </label>
              <input
                type="number"
                min="0"
                value={cowFoodForm.cycleDeductionAmount}
                onChange={(e) => setCowFoodForm({ ...cowFoodForm, cycleDeductionAmount: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm font-semibold"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCowFoodModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save &amp; Link to Accounts</Button>
          </div>
        </form>
      </Modal>

      {/* Add Transaction Modal (supports Bank / UPI & Hand Cash) */}
      <Modal
        open={entryModal}
        onClose={() => setEntryModal(false)}
        title="Add Cashbook Transaction"
        subtitle="Record Factory receipts, Customer Hand Cash payments, Client payouts, Staff salary, or Route expenses."
      >
        <form onSubmit={handleAddEntry} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Date</label>
              <input
                type="date"
                required
                value={entryForm.date}
                onChange={(e) => setEntryForm({ ...entryForm, date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Entry Type</label>
              <select
                value={entryForm.type}
                onChange={(e) => setEntryForm({ ...entryForm, type: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              >
                <option value="CREDIT">Credit (Income / Cash Received)</option>
                <option value="DEBIT">Debit (Expense / Payout)</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Payment Mode</label>
              <select
                value={entryForm.paymentMode}
                onChange={(e) => setEntryForm({ ...entryForm, paymentMode: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              >
                <option value="Bank / UPI">Bank / UPI</option>
                <option value="Hand Cash">Hand Cash</option>
                <option value="Cycle Deduction">Cycle Deduction</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Category</label>
              <select
                value={entryForm.category}
                onChange={(e) => setEntryForm({ ...entryForm, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              >
                <option value="Factory Revenue">Factory Revenue</option>
                <option value="Customer Sales">Customer Sales (Hand Cash / Bank)</option>
                <option value="Client Payout">Client Payout</option>
                <option value="Staff Salary">Staff Salary</option>
                <option value="Cow Food Credit Issue">Third-Party Cow Food Settlement</option>
                <option value="Loan Advance">Loan Advance</option>
                <option value="Operating Cost">Operating Cost (Diesel / Maint.)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Amount (₹)</label>
            <input
              type="number"
              required
              value={entryForm.amount}
              onChange={(e) => setEntryForm({ ...entryForm, amount: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Description</label>
            <input
              type="text"
              required
              value={entryForm.description}
              onChange={(e) => setEntryForm({ ...entryForm, description: e.target.value })}
              placeholder="e.g. Annapoorna Sweet House — Hand Cash Paid"
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setEntryModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Post Entry</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

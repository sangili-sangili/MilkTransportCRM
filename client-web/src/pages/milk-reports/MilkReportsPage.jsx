import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  ChevronDown,
  FileSpreadsheet,
  FileText,
  Filter,
  Leaf,
  Milk,
  Moon,
  Plus,
  RotateCcw,
  Scale,
  Sun,
} from 'lucide-react';
import { milkReportService, ROUTE_OPTIONS, settingsService, userService } from '../../api';
import { Button, Modal, SortableTh } from '../../components/ui';
import { useToast } from '../../context';
import { usePermission, usePersistedState, useTableSort } from '../../hooks';
import { exportToExcel, formatCurrency, formatDateShort, formatLiters, getTodayISODate } from '../../utils';

const TABS = [
  {
    key: 'procurement',
    title: '1. Client Side Procurement',
    subtitle: 'Morning & evening farmer intake logs',
    icon: Leaf,
    iconBg: 'bg-[#e6f4ec] text-[#2D6A4F] dark:bg-[#1e3d2f] dark:text-[#52B788]',
  },
  {
    key: 'sales',
    title: '2. Customer Sales & Factory Dispatch',
    subtitle: 'Chilling plants & retail delivery logs',
    icon: Milk,
    iconBg: 'bg-[#fdf1dc] text-[#b8732a] dark:bg-amber-500/15 dark:text-amber-300',
  },
  {
    key: 'shrinkage',
    title: '3. Shrinkage Reconciliation',
    subtitle: 'Procured vs dispatched transit variance',
    icon: Scale,
    iconBg: 'bg-[#fcefdc] text-[#D97736] dark:bg-amber-500/15 dark:text-amber-300',
  },
];

function getWeekdayShort(dateStr) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { weekday: 'short' });
}

export function MilkReportsPage() {
  const { canCreate } = usePermission('milk_reports');
  const toast = useToast();
  const [activeTab, setActiveTab] = usePersistedState('mtcrm_mr_tab', 'procurement');
  const [procurementLogs, setProcurementLogs] = useState([]);
  const [salesLogs, setSalesLogs] = useState([]);
  const [shrinkageLogs, setShrinkageLogs] = useState([]);
  const [clientsList, setClientsList] = useState([]);
  const [customersList, setCustomersList] = useState([]);
  const [routeOptions, setRouteOptions] = useState(ROUTE_OPTIONS);
  const [dispatchBalance, setDispatchBalance] = useState(null);
  const [dispatchingMain, setDispatchingMain] = useState(false);
  const [clientInhouseRate, setClientInhouseRate] = useState(42.5);

  const todayISO = useMemo(() => getTodayISODate(), []);

  // Persisted filter states (survive browser refresh; reset only via Reset button)
  const [fromDate, setFromDate, resetFromDate] = usePersistedState('mtcrm_mr_from_date', todayISO);
  const [toDate, setToDate, resetToDate] = usePersistedState('mtcrm_mr_to_date', todayISO);
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [shiftFilter, setShiftFilter, resetShiftFilter] = usePersistedState('mtcrm_mr_shift', 'ALL');
  const [channelFilter, setChannelFilter, resetChannelFilter] = usePersistedState('mtcrm_mr_channel', 'ALL');
  const [routeFilter, setRouteFilter, resetRouteFilter] = usePersistedState('mtcrm_mr_route', 'ALL');
  const [clientNameFilter, setClientNameFilter, resetClientNameFilter] = usePersistedState('mtcrm_mr_client', 'ALL');
  const [buyerNameFilter, setBuyerNameFilter, resetBuyerNameFilter] = usePersistedState('mtcrm_mr_buyer', 'ALL');
  const [statusFilter, setStatusFilter, resetStatusFilter] = usePersistedState('mtcrm_mr_status', 'ALL');
  const [showMoreFilter, setShowMoreFilter] = useState(false);
  const datePopoverRef = useRef(null);
  const filterPopoverRef = useRef(null);
  const { sortConfig, requestSort, sortRows, resetSort } = useTableSort(null, 'asc', 'mtcrm_mr_sort');

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (datePopoverRef.current && !datePopoverRef.current.contains(e.target)) {
        setDateMenuOpen(false);
      }
      if (filterPopoverRef.current && !filterPopoverRef.current.contains(e.target)) {
        setShowMoreFilter(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Add entry modal
  const [modalOpen, setModalOpen] = useState(false);
  const [formState, setFormState] = useState({
    date: todayISO,
    partyName: '',
    routeOrTanker: 'North Meadow Van-01',
    morningLiters: '45',
    morningFat: '4.3',
    morningSnf: '8.6',
    eveningLiters: '40',
    eveningFat: '4.2',
    eveningSnf: '8.5',
    ratePerLiter: '44.5',
    buyerType: 'Factory',
  });

  const loadDispatchBalance = (targetDate) => {
    milkReportService
      .getDispatchBalance(targetDate || undefined)
      .then(setDispatchBalance)
      .catch(() => {});
  };

  useEffect(() => {
    loadDispatchBalance(fromDate);
  }, [fromDate]);

  useEffect(() => {
    milkReportService.getProcurementLogs().then(setProcurementLogs);
    milkReportService.getSalesLogs().then(setSalesLogs);
    milkReportService.getShrinkageLogs().then(setShrinkageLogs);
    loadDispatchBalance(fromDate);
    userService.listByGroup().then((u) => {
      const cls = u?.clients || [];
      const custs = u?.customers || [];
      setClientsList(cls);
      setCustomersList(custs);
      if (Array.isArray(u?.routes) && u.routes.length > 0) {
        setRouteOptions(u.routes);
      }
      setFormState((p) => ({
        ...p,
        partyName: p.partyName || cls[0]?.name || '',
      }));
    });
    settingsService.getSettings().then((s) => {
      if (s?.cycleRules?.clientInhouseRatePerLiter != null) {
        setClientInhouseRate(Number(s.cycleRules.clientInhouseRatePerLiter));
      }
    });
  }, []);

  const clientNameOptions = useMemo(() => {
    return Array.from(new Set(procurementLogs.map((r) => r.clientName).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b)
    );
  }, [procurementLogs]);

  // Filtered & shift-computed procurement rows (using standard client rate from Settings)
  const filteredProcurement = useMemo(() => {
    return procurementLogs
      .filter((row) => {
        if (fromDate && row.date < fromDate) return false;
        if (toDate && row.date > toDate) return false;
        if (routeFilter !== 'ALL' && row.route !== routeFilter) return false;
        if (clientNameFilter !== 'ALL' && row.clientName !== clientNameFilter) return false;
        if (statusFilter !== 'ALL' && row.status !== statusFilter) return false;
        return true;
      })
      .map((row) => {
        const morningL = shiftFilter === 'EVENING' ? 0 : Number(row.morningLiters || 0);
        const eveningL = shiftFilter === 'MORNING' ? 0 : Number(row.eveningLiters || 0);
        const totalLiters = morningL + eveningL;
        const ratePerLiter = clientInhouseRate;
        const totalAmount = totalLiters * ratePerLiter;
        return {
          ...row,
          ratePerLiter,
          displayMorningL: morningL,
          displayEveningL: eveningL,
          totalLiters,
          totalAmount,
        };
      });
  }, [procurementLogs, fromDate, toDate, routeFilter, clientNameFilter, statusFilter, shiftFilter, clientInhouseRate]);

  const procurementTotals = useMemo(() => {
    const count = filteredProcurement.length;
    if (count === 0) {
      return {
        count: 0,
        morningLiters: 0,
        eveningLiters: 0,
        totalLiters: 0,
        totalAmount: 0,
        clientRate: clientInhouseRate,
      };
    }

    const sums = filteredProcurement.reduce(
      (acc, r) => {
        acc.morningLiters += r.displayMorningL;
        acc.eveningLiters += r.displayEveningL;
        acc.totalLiters += r.totalLiters;
        acc.totalAmount += r.totalAmount;
        return acc;
      },
      { morningLiters: 0, eveningLiters: 0, totalLiters: 0, totalAmount: 0 }
    );

    return {
      count,
      morningLiters: sums.morningLiters,
      eveningLiters: sums.eveningLiters,
      totalLiters: sums.totalLiters,
      totalAmount: sums.totalAmount,
      clientRate: clientInhouseRate,
    };
  }, [filteredProcurement, clientInhouseRate]);

  const buyerNameOptions = useMemo(() => {
    return Array.from(new Set(salesLogs.map((r) => r.buyerName).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b)
    );
  }, [salesLogs]);

  const filteredSales = useMemo(() => {
    return salesLogs.filter((row) => {
      if (fromDate && row.date < fromDate) return false;
      if (toDate && row.date > toDate) return false;
      if (channelFilter !== 'ALL' && row.buyerType !== channelFilter) return false;
      if (buyerNameFilter !== 'ALL' && row.buyerName !== buyerNameFilter) return false;
      if (statusFilter !== 'ALL' && row.status !== statusFilter) return false;
      return true;
    });
  }, [salesLogs, fromDate, toDate, channelFilter, buyerNameFilter, statusFilter]);

  const salesTotals = useMemo(() => {
    return filteredSales.reduce(
      (acc, r) => {
        acc.dispatched += Number(r.dispatchedLiters || 0);
        acc.accepted += Number(r.acceptedLiters || 0);
        acc.amount += Number(r.invoiceAmount || 0);
        return acc;
      },
      { dispatched: 0, accepted: 0, amount: 0 }
    );
  }, [filteredSales]);

  const filteredShrinkage = useMemo(() => {
    return shrinkageLogs
      .filter((row) => {
        if (fromDate && row.date < fromDate) return false;
        if (toDate && row.date > toDate) return false;
        if (routeFilter !== 'ALL' && row.route !== routeFilter) return false;
        return true;
      })
      .map((row) => {
        const varianceL = Number(row.procuredLiters) - Number(row.acceptedLiters);
        const variancePct = row.procuredLiters > 0 ? (varianceL / row.procuredLiters) * 100 : 0;
        const lossValue = varianceL * Number(row.avgRate || 45);
        return { ...row, varianceL, variancePct, lossValue };
      });
  }, [shrinkageLogs, fromDate, toDate, routeFilter]);

  const shrinkageTotals = useMemo(() => {
    return filteredShrinkage.reduce(
      (acc, r) => {
        acc.procured += r.procuredLiters;
        acc.accepted += r.acceptedLiters;
        acc.variance += r.varianceL;
        acc.loss += r.lossValue;
        return acc;
      },
      { procured: 0, accepted: 0, variance: 0, loss: 0 }
    );
  }, [filteredShrinkage]);

  const sortedProcurement = useMemo(
    () => sortRows(filteredProcurement),
    [filteredProcurement, sortRows]
  );

  const sortedSales = useMemo(
    () => sortRows(filteredSales),
    [filteredSales, sortRows]
  );

  const sortedShrinkage = useMemo(
    () => sortRows(filteredShrinkage),
    [filteredShrinkage, sortRows]
  );

  const handleExportExcel = () => {
    if (activeTab === 'procurement') {
      const rows = filteredProcurement.map((r) => ({
        Date: formatDateShort(r.date),
        Day: r.day,
        'Client Name (Farmer)': r.clientName,
        Route: r.route,
        'Morning Liters': r.displayMorningL,
        'Evening Liters': r.displayEveningL,
        'Total Liters': r.totalLiters,
        'Rate/L (Settings)': r.ratePerLiter,
        'Total Amount': Number(r.totalAmount.toFixed(2)),
        Status: r.status,
      }));
      exportToExcel(rows, 'client-side-procurement-report', 'Procurement');
    } else if (activeTab === 'sales') {
      exportToExcel(filteredSales, 'customer-factory-sales-report', 'Sales');
    } else {
      exportToExcel(filteredShrinkage, 'shrinkage-reconciliation-report', 'Shrinkage');
    }
  };

  const handleExportPdf = () => {
    window.print();
  };

  const handleAddRecord = async (e) => {
    e.preventDefault();
    const rate = Number(formState.ratePerLiter || 0);
    if (activeTab === 'procurement') {
      const mL = Number(formState.morningLiters || 0);
      const eL = Number(formState.eveningLiters || 0);
      const matchedClient = clientsList.find((c) => c.name === formState.partyName);
      const created = await milkReportService.createProcurementLog({
        date: formState.date,
        day: getWeekdayShort(formState.date),
        clientCode: matchedClient?.id,
        clientName: formState.partyName,
        route: formState.routeOrTanker,
        morningLiters: mL,
        eveningLiters: eL,
        ratePerLiter: clientInhouseRate,
        status: 'Verified',
      });
      setProcurementLogs((prev) => [created, ...prev]);
      loadDispatchBalance(formState.date);
      toast.success('Milk procurement entry logged.');
    } else {
      const liters = Number(formState.morningLiters || 0);
      const matchedCust = customersList.find((c) => c.name === formState.partyName);
      const created = await milkReportService.createSalesLog({
        date: formState.date,
        buyerType: formState.buyerType,
        customerCode: matchedCust?.id,
        buyerName: formState.partyName,
        tankerNo: formState.routeOrTanker,
        dispatchedLiters: liters,
        acceptedLiters: liters,
        fat: Number(formState.morningFat),
        snf: Number(formState.morningSnf),
        ratePerLiter: rate,
        invoiceAmount: liters * rate,
        status: 'Verified',
      });
      setSalesLogs((prev) => [created, ...prev]);
      loadDispatchBalance(formState.date);
      toast.success('Milk sale / dispatch logged.');
    }
    setModalOpen(false);
    setFormState((p) => ({ ...p, partyName: '' }));
  };

  const dateRangeLabel =
    fromDate && toDate && fromDate === toDate
      ? formatDateShort(fromDate)
      : fromDate || toDate
        ? `${fromDate ? formatDateShort(fromDate) : 'Start'} – ${toDate ? formatDateShort(toDate) : 'End'}`
        : 'All Dates';

  const activeDropdownFilterCount =
    (activeTab === 'procurement' && clientNameFilter !== 'ALL' ? 1 : 0) +
    (activeTab === 'sales' && buyerNameFilter !== 'ALL' ? 1 : 0) +
    (activeTab !== 'sales' && routeFilter !== 'ALL' ? 1 : 0) +
    (statusFilter !== 'ALL' ? 1 : 0);

  const hasActiveMilkFilters =
    fromDate !== todayISO ||
    toDate !== todayISO ||
    shiftFilter !== 'ALL' ||
    channelFilter !== 'ALL' ||
    routeFilter !== 'ALL' ||
    clientNameFilter !== 'ALL' ||
    buyerNameFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    Boolean(sortConfig.key);

  const handleResetAllFilters = () => {
    resetFromDate();
    resetToDate();
    resetShiftFilter();
    resetChannelFilter();
    resetRouteFilter();
    resetClientNameFilter();
    resetBuyerNameFilter();
    resetStatusFilter();
    resetSort();
    setDateMenuOpen(false);
    setShowMoreFilter(false);
  };

  return (
    <div className="space-y-4">
      {/* Main Unified Report Card (matching Figma layout) */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl shadow-2xs overflow-hidden">
        {/* 3 Top Report Tabs */}
        <div className="grid grid-cols-1 md:grid-cols-3 border-b border-[var(--border-subtle)] bg-[var(--bg-app)]/45">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  resetSort();
                }}
                className={`relative flex items-center gap-3 px-5 py-3.5 text-left transition-colors cursor-pointer border-b-2 ${
                  isActive
                    ? 'bg-[var(--bg-surface)] border-[#2D6A4F]'
                    : 'border-transparent hover:bg-[var(--bg-surface)]/60'
                }`}
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${tab.iconBg}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-sm font-bold truncate ${
                      isActive ? 'text-[#2D6A4F] dark:text-[#52B788]' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {tab.title}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] truncate">{tab.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Filter & Export Controls Bar */}
        <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2.5 bg-[var(--bg-surface)]">
          <div className="flex flex-wrap items-center gap-2">
            {/* Date Range Picker Pill */}
            <div ref={datePopoverRef} className="relative">
              <button
                type="button"
                onClick={() => setDateMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
              >
                <CalendarDays className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                <span>{dateRangeLabel}</span>
              </button>

              {dateMenuOpen && (
                <div className="absolute left-0 mt-1.5 z-30 p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xl w-64 space-y-2.5 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">From Date</label>
                    <input
                      type="date"
                      value={fromDate}
                      onChange={(e) => setFromDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">To Date</label>
                    <input
                      type="date"
                      value={toDate}
                      onChange={(e) => setToDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setFromDate(todayISO);
                          setToDate(todayISO);
                          setDateMenuOpen(false);
                        }}
                        className="text-[var(--accent-primary)] font-semibold hover:underline cursor-pointer"
                      >
                        Today
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFromDate('');
                          setToDate('');
                          setDateMenuOpen(false);
                        }}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        All Dates
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDateMenuOpen(false)}
                      className="px-2.5 py-1 rounded-lg bg-[#2D6A4F] text-white font-semibold cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Shift Segmented Pill */}
            {activeTab === 'procurement' && (
              <div className="inline-flex items-center p-0.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs">
                {[
                  { key: 'ALL', label: 'All Shifts' },
                  { key: 'MORNING', label: 'Morning', icon: Sun },
                  { key: 'EVENING', label: 'Evening', icon: Moon },
                ].map((s) => {
                  const Icon = s.icon;
                  const active = shiftFilter === s.key;
                  return (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => setShiftFilter(s.key)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {s.label}
                      {Icon && <Icon className="w-3 h-3 text-amber-500" />}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Channel Segmented Pill (Section 2: Customer Sales & Factory Dispatch) */}
            {activeTab === 'sales' && (
              <div className="inline-flex items-center p-0.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs">
                {[
                  { key: 'ALL', label: 'All Channels' },
                  { key: 'Factory', label: 'Factory' },
                  { key: 'Retail Customer', label: 'Retail Customer' },
                ].map((ch) => {
                  const active = channelFilter === ch.key;
                  return (
                    <button
                      key={ch.key}
                      type="button"
                      onClick={() => setChannelFilter(ch.key)}
                      className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {ch.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Route Dropdown */}
            {activeTab !== 'sales' && (
              <div className="relative">
                <select
                  value={routeFilter}
                  onChange={(e) => setRouteFilter(e.target.value)}
                  aria-label="Filter by route"
                  className="appearance-none pl-3 pr-7 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  <option value="ALL">All Routes (North Meadow, Kaveri Valley, Green Ridge...)</option>
                  {routeOptions.filter((r) => r !== 'Head Office').map((rt) => (
                    <option key={rt} value={rt}>
                      {rt}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            )}

            {/* Unified Filter Dropdown (Client Name / Buyer Name, Route, Status) */}
            <div ref={filterPopoverRef} className="relative">
              <button
                type="button"
                onClick={() => setShowMoreFilter((p) => !p)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                  activeDropdownFilterCount > 0
                    ? 'bg-[#e6f4ec] dark:bg-[#1e3d2f] border-[#2D6A4F]/40 text-[#2D6A4F] dark:text-[#52B788]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>Filter</span>
                {activeDropdownFilterCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#2D6A4F] text-white">
                    {activeDropdownFilterCount}
                  </span>
                )}
                <ChevronDown className="w-3 h-3 opacity-70" />
              </button>
              {showMoreFilter && (
                <div className="absolute left-0 mt-1.5 z-30 p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xl w-64 text-xs space-y-3">
                  {activeTab === 'procurement' && (
                    <div>
                      <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                        Client Name (Farmer)
                      </label>
                      <select
                        value={clientNameFilter}
                        onChange={(e) => setClientNameFilter(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] cursor-pointer"
                      >
                        <option value="ALL">All Clients</option>
                        {clientNameOptions.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {activeTab === 'sales' && (
                    <div>
                      <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                        Factory / Customer Name
                      </label>
                      <select
                        value={buyerNameFilter}
                        onChange={(e) => setBuyerNameFilter(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] cursor-pointer"
                      >
                        <option value="ALL">All Buyers</option>
                        {buyerNameOptions.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {activeTab !== 'sales' && (
                    <div>
                      <label className="block font-semibold text-[var(--text-secondary)] mb-1">Route</label>
                      <select
                        value={routeFilter}
                        onChange={(e) => setRouteFilter(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] cursor-pointer"
                      >
                        <option value="ALL">All Routes</option>
                        {routeOptions.filter((r) => r !== 'Head Office').map((rt) => (
                          <option key={rt} value={rt}>
                            {rt}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Status</label>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] cursor-pointer"
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="Verified">Verified</option>
                      <option value="Settled">Settled</option>
                      <option value="Delivered">Delivered</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
                    <button
                      type="button"
                      onClick={() => {
                        setClientNameFilter('ALL');
                        setBuyerNameFilter('ALL');
                        setRouteFilter('ALL');
                        setStatusFilter('ALL');
                      }}
                      className="text-[var(--text-muted)] hover:text-rose-600 cursor-pointer"
                    >
                      Reset Filters
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowMoreFilter(false)}
                      className="px-2.5 py-1 rounded-lg bg-[#2D6A4F] text-white font-semibold cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Table Reset Button (only way to reset persisted filters & sort) */}
            <button
              type="button"
              onClick={handleResetAllFilters}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                hasActiveMilkFilters
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]'
              }`}
              title="Reset all filters & sorting"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {/* Export Excel / Export PDF / Add Entry */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[#2D6A4F] text-xs font-semibold text-[#2D6A4F] dark:text-[#52B788] transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export Excel</span>
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-rose-400 text-xs font-semibold text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Export PDF</span>
            </button>
            {canCreate && activeTab !== 'shrinkage' && (
              <Button size="sm" onClick={() => setModalOpen(true)}>
                <Plus className="w-3.5 h-3.5" />
                {activeTab === 'procurement' ? 'Log Intake' : 'Log Sale'}
              </Button>
            )}
            {canCreate && activeTab === 'shrinkage' && (
              <Button
                size="sm"
                onClick={async () => {
                  await milkReportService.reconcileShrinkage(fromDate);
                  const fresh = await milkReportService.getShrinkageLogs();
                  setShrinkageLogs(fresh || []);
                  toast.success('Shrinkage reconciliation updated.');
                }}
              >
                <Scale className="w-3.5 h-3.5" />
                Reconcile Shrinkage
              </Button>
            )}
          </div>
        </div>

        {/* TAB 1: Client Side Procurement Table (FAT/SNF hidden; uses uniform client rate from Settings) */}
        {activeTab === 'procurement' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 text-[11px] font-semibold text-[var(--text-secondary)] whitespace-nowrap">
                  <SortableTh label="Date" sortKey="date" sortConfig={sortConfig} onSort={requestSort} className="px-4 py-3" />
                  <SortableTh label="Day" sortKey="day" sortConfig={sortConfig} onSort={requestSort} className="px-3 py-3" />
                  <SortableTh label="Client Name (Farmer)" sortKey="clientName" sortConfig={sortConfig} onSort={requestSort} className="px-4 py-3" />
                  <SortableTh sortKey="displayMorningL" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-3 py-3">
                    <span className="inline-flex items-center gap-1">
                      Morning Liters <Sun className="w-3 h-3 text-amber-500" />
                    </span>
                  </SortableTh>
                  <SortableTh sortKey="displayEveningL" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-3 py-3">
                    <span className="inline-flex items-center gap-1">
                      Evening Liters <Moon className="w-3 h-3 text-amber-400" />
                    </span>
                  </SortableTh>
                  <SortableTh label="Total Liters" sortKey="totalLiters" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-3 py-3" />
                  <SortableTh label="Rate/L" sortKey="ratePerLiter" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-3 py-3" />
                  <SortableTh label="Total Amount" sortKey="totalAmount" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-4 py-3" />
                  <SortableTh label="Status" sortKey="status" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                {sortedProcurement.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-[var(--text-muted)]">
                      No procurement records match the selected date or route filters.
                    </td>
                  </tr>
                ) : (
                  sortedProcurement.map((row) => (
                    <tr key={row.id} className="hover:bg-[var(--bg-surface-muted)]/35 transition-colors whitespace-nowrap">
                      <td className="px-4 py-3 text-[var(--text-primary)]">{formatDateShort(row.date)}</td>
                      <td className="px-3 py-3 text-[var(--text-secondary)]">{row.day || getWeekdayShort(row.date)}</td>
                      <td className="px-4 py-3 font-medium text-[var(--text-primary)]">{row.clientName}</td>
                      <td className="px-3 py-3 text-right font-medium">{row.displayMorningL.toFixed(1)} L</td>
                      <td className="px-3 py-3 text-right font-medium">{row.displayEveningL.toFixed(1)} L</td>
                      <td className="px-3 py-3 text-right font-bold text-[var(--text-primary)]">
                        {row.totalLiters.toFixed(1)} L
                      </td>
                      <td className="px-3 py-3 text-right text-[var(--text-secondary)]">
                        {formatCurrency(row.ratePerLiter)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-[var(--text-primary)]">
                        {formatCurrency(row.totalAmount)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#e6f4ec] text-[#2D6A4F] dark:bg-[#1e3d2f] dark:text-[#52B788]">
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/75 text-xs font-bold text-[var(--text-primary)] whitespace-nowrap">
                  <td className="px-4 py-3">Total ({procurementTotals.count} Clients)</td>
                  <td className="px-3 py-3 text-[var(--text-muted)]">—</td>
                  <td className="px-4 py-3 text-[var(--text-muted)]">—</td>
                  <td className="px-3 py-3 text-right">{procurementTotals.morningLiters.toFixed(1)} L</td>
                  <td className="px-3 py-3 text-right">{procurementTotals.eveningLiters.toFixed(1)} L</td>
                  <td className="px-3 py-3 text-right">{procurementTotals.totalLiters.toFixed(1)} L</td>
                  <td className="px-3 py-3 text-right font-semibold">
                    {formatCurrency(procurementTotals.clientRate)} (Settings)
                  </td>
                  <td className="px-4 py-3 text-right text-[#2D6A4F] dark:text-[#52B788]">
                    {formatCurrency(procurementTotals.totalAmount)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-[#2D6A4F] dark:text-[#52B788]">
                    All Verified
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {/* TAB 2: Customer Sales & Factory Dispatch Table */}
        {activeTab === 'sales' && (
          <div className="space-y-4">
            {dispatchBalance && (
              <div className="mx-4 mt-4 p-4 rounded-2xl bg-[var(--color-pasture-50)] dark:bg-[var(--color-pasture-900)]/30 border border-[var(--color-pasture-200)] dark:border-[var(--color-pasture-700)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">Collected ({formatDateShort(dispatchBalance.date)})</div>
                    <div className="text-sm font-extrabold text-[var(--text-primary)]">{dispatchBalance.totalCollectedLiters.toFixed(1)} L</div>
                  </div>
                  <span className="font-bold text-[var(--text-muted)]">−</span>
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">Retail Customers</div>
                    <div className="text-sm font-bold text-amber-700 dark:text-amber-300">{dispatchBalance.retailCustomerLiters.toFixed(1)} L</div>
                  </div>
                  <span className="font-bold text-[var(--text-muted)]">−</span>
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">Other Factories</div>
                    <div className="text-sm font-bold text-sky-700 dark:text-sky-300">{dispatchBalance.otherFactoryLiters.toFixed(1)} L</div>
                  </div>
                  <span className="font-bold text-[var(--text-muted)]">=</span>
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      Balance → {dispatchBalance.mainFactory ? dispatchBalance.mainFactory.name : 'Main Factory'}
                    </div>
                    <div className="text-base font-extrabold text-[#2D6A4F] dark:text-[#52B788]">
                      {dispatchBalance.balanceForMainFactoryLiters.toFixed(1)} L
                    </div>
                  </div>
                </div>

                {canCreate && dispatchBalance.mainFactory && (
                  <Button
                    size="sm"
                    loading={dispatchingMain}
                    disabled={dispatchBalance.balanceForMainFactoryLiters <= 0}
                    onClick={async () => {
                      setDispatchingMain(true);
                      try {
                        const res = await milkReportService.dispatchMainFactory({ date: dispatchBalance.date });
                        setDispatchBalance(res.allocation);
                        const freshSales = await milkReportService.getSalesLogs();
                        setSalesLogs(freshSales || []);
                        toast.success(
                          `Sent remaining ${res.sale.acceptedLiters} L to Main Factory (${dispatchBalance.mainFactory.name}).`
                        );
                      } finally {
                        setDispatchingMain(false);
                      }
                    }}
                  >
                    Send Balance ({dispatchBalance.balanceForMainFactoryLiters.toFixed(1)} L) to Main Factory
                  </Button>
                )}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 text-[11px] font-semibold text-[var(--text-secondary)] whitespace-nowrap">
                  <SortableTh label="Dispatch ID" sortKey="id" sortConfig={sortConfig} onSort={requestSort} className="px-4 py-3" />
                  <SortableTh label="Date" sortKey="date" sortConfig={sortConfig} onSort={requestSort} className="px-3 py-3" />
                  <SortableTh label="Customer / Factory Name" sortKey="buyerName" sortConfig={sortConfig} onSort={requestSort} className="px-4 py-3" />
                  <SortableTh label="Channel" sortKey="buyerType" sortConfig={sortConfig} onSort={requestSort} className="px-3 py-3" />
                  <SortableTh label="Tanker / Van" sortKey="tankerNo" sortConfig={sortConfig} onSort={requestSort} className="px-3 py-3" />
                  <SortableTh label="Dispatched" sortKey="dispatchedLiters" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-3 py-3" />
                  <SortableTh label="Accepted" sortKey="acceptedLiters" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-3 py-3" />
                  <SortableTh label="Rate/L" sortKey="ratePerLiter" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-3 py-3" />
                  <SortableTh label="Invoice Amount" sortKey="invoiceAmount" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-4 py-3" />
                  <SortableTh label="Status" sortKey="status" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                {sortedSales.map((row) => (
                  <tr key={row.id} className="hover:bg-[var(--bg-surface-muted)]/35 whitespace-nowrap">
                    <td className="px-4 py-3 font-medium">{row.id}</td>
                    <td className="px-3 py-3">{formatDateShort(row.date)}</td>
                    <td className="px-4 py-3 font-semibold text-[var(--text-primary)]">{row.buyerName}</td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          row.buyerType === 'Factory'
                            ? 'bg-[#e6f4ec] text-[#2D6A4F]'
                            : 'bg-sky-500/12 text-sky-700 dark:text-sky-300'
                        }`}
                      >
                        {row.buyerType}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-[var(--text-secondary)]">{row.tankerNo}</td>
                    <td className="px-3 py-3 text-right">{formatLiters(row.dispatchedLiters)}</td>
                    <td className="px-3 py-3 text-right font-semibold">{formatLiters(row.acceptedLiters)}</td>
                    <td className="px-3 py-3 text-right">{formatCurrency(row.ratePerLiter)}</td>
                    <td className="px-4 py-3 text-right font-semibold">{formatCurrency(row.invoiceAmount)}</td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#e6f4ec] text-[#2D6A4F]">
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/75 text-xs font-bold whitespace-nowrap">
                  <td colSpan={5} className="px-4 py-3">Total ({filteredSales.length} Dispatches)</td>
                  <td className="px-3 py-3 text-right">{formatLiters(salesTotals.dispatched)}</td>
                  <td className="px-3 py-3 text-right">{formatLiters(salesTotals.accepted)}</td>
                  <td className="px-3 py-3" />
                  <td className="px-4 py-3 text-right text-[#2D6A4F] dark:text-[#52B788]">
                    {formatCurrency(salesTotals.amount)}
                  </td>
                  <td className="px-4 py-3 text-right">—</td>
                </tr>
              </tfoot>
            </table>
            </div>
          </div>
        )}

        {/* TAB 3: Shrinkage Reconciliation Table */}
        {activeTab === 'shrinkage' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 text-[11px] font-semibold text-[var(--text-secondary)] whitespace-nowrap">
                  <SortableTh label="Date" sortKey="date" sortConfig={sortConfig} onSort={requestSort} className="px-4 py-3" />
                  <SortableTh label="Collection Van Route" sortKey="route" sortConfig={sortConfig} onSort={requestSort} className="px-4 py-3" />
                  <SortableTh label="Procured (Farmers)" sortKey="procuredLiters" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-3 py-3" />
                  <SortableTh label="Dispatched" sortKey="dispatchedLiters" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-3 py-3" />
                  <SortableTh label="Factory Accepted" sortKey="acceptedLiters" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-3 py-3" />
                  <SortableTh label="Shrinkage Loss (L)" sortKey="varianceL" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-3 py-3" />
                  <SortableTh label="Shrinkage %" sortKey="variancePct" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-3 py-3" />
                  <SortableTh label="Est. Loss Value" sortKey="lossValue" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-4 py-3" />
                  <SortableTh label="Status" sortKey="status" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                {sortedShrinkage.map((row) => (
                  <tr key={row.id} className="hover:bg-[var(--bg-surface-muted)]/35 whitespace-nowrap">
                    <td className="px-4 py-3">{formatDateShort(row.date)}</td>
                    <td className="px-4 py-3 font-semibold text-[var(--text-primary)]">{row.route}</td>
                    <td className="px-3 py-3 text-right">{formatLiters(row.procuredLiters)}</td>
                    <td className="px-3 py-3 text-right">{formatLiters(row.dispatchedLiters)}</td>
                    <td className="px-3 py-3 text-right font-medium">{formatLiters(row.acceptedLiters)}</td>
                    <td className="px-3 py-3 text-right font-semibold text-amber-700 dark:text-amber-300">
                      {formatLiters(row.varianceL)}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold">{row.variancePct.toFixed(2)}%</td>
                    <td className="px-4 py-3 text-right font-semibold text-rose-600 dark:text-rose-400">
                      {formatCurrency(row.lossValue)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          row.variancePct > 1.8
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-[#e6f4ec] text-[#2D6A4F]'
                        }`}
                      >
                        {row.variancePct > 1.8 ? 'Alert (>1.8%)' : 'Normal'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/75 text-xs font-bold whitespace-nowrap">
                  <td colSpan={2} className="px-4 py-3">Total ({filteredShrinkage.length} Routes)</td>
                  <td className="px-3 py-3 text-right">{formatLiters(shrinkageTotals.procured)}</td>
                  <td className="px-3 py-3" />
                  <td className="px-3 py-3 text-right">{formatLiters(shrinkageTotals.accepted)}</td>
                  <td className="px-3 py-3 text-right text-amber-700 dark:text-amber-300">
                    {formatLiters(shrinkageTotals.variance)}
                  </td>
                  <td className="px-3 py-3 text-right">
                    {shrinkageTotals.procured > 0
                      ? `${((shrinkageTotals.variance / shrinkageTotals.procured) * 100).toFixed(2)}%`
                      : '0.00%'}
                  </td>
                  <td className="px-4 py-3 text-right text-rose-600 dark:text-rose-400">
                    {formatCurrency(shrinkageTotals.loss)}
                  </td>
                  <td className="px-4 py-3 text-right">—</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      {/* Log Intake / Sale Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={activeTab === 'procurement' ? 'Log Client Milk Collection' : 'Log Customer / Factory Sale'}
        subtitle="Adds a verified entry directly into the report ledger."
      >
        <form onSubmit={handleAddRecord} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Date</label>
              <input
                type="date"
                required
                value={formState.date}
                onChange={(e) => setFormState({ ...formState, date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                {activeTab === 'procurement' ? 'Route' : 'Buyer Channel'}
              </label>
              {activeTab === 'procurement' ? (
                <select
                  value={formState.routeOrTanker}
                  onChange={(e) => setFormState({ ...formState, routeOrTanker: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
                >
                  {routeOptions.filter((r) => r !== 'Head Office').map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={formState.buyerType}
                  onChange={(e) => setFormState({ ...formState, buyerType: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
                >
                  <option value="Factory">Factory</option>
                  <option value="Retail Customer">Retail Customer</option>
                </select>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {activeTab === 'procurement' ? 'Client / Farmer Name' : 'Factory / Customer Name'}
            </label>
            {activeTab === 'procurement' && clientsList.length > 0 ? (
              <select
                required
                value={formState.partyName}
                onChange={(e) => {
                  const cl = clientsList.find((c) => c.name === e.target.value);
                  setFormState({
                    ...formState,
                    partyName: e.target.value,
                    routeOrTanker: cl?.route || formState.routeOrTanker,
                  });
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              >
                <option value="">Select Farmer / Client</option>
                {clientsList.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name} ({c.id})
                  </option>
                ))}
              </select>
            ) : activeTab !== 'procurement' && customersList.length > 0 ? (
              <select
                required
                value={formState.partyName}
                onChange={(e) => {
                  const cust = customersList.find((c) => c.name === e.target.value);
                  setFormState({
                    ...formState,
                    partyName: e.target.value,
                    buyerType: cust?.type || formState.buyerType,
                    ratePerLiter: cust?.factoryRatePerLiter != null ? String(cust.factoryRatePerLiter) : formState.ratePerLiter,
                  });
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              >
                <option value="">Select Factory / Customer</option>
                {customersList.map((cu) => (
                  <option key={cu.id} value={cu.name}>
                    {cu.name} ({cu.type})
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                required
                value={formState.partyName}
                onChange={(e) => setFormState({ ...formState, partyName: e.target.value })}
                placeholder={activeTab === 'procurement' ? 'e.g. Ramasamy Dairy Farm' : 'e.g. Aavin Regional Chilling Plant'}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                {activeTab === 'procurement' ? 'Morning Liters' : 'Dispatched Liters'}
              </label>
              <input
                type="number"
                step="0.1"
                required
                value={formState.morningLiters}
                onChange={(e) => setFormState({ ...formState, morningLiters: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            {activeTab === 'procurement' && (
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Evening Liters</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={formState.eveningLiters}
                  onChange={(e) => setFormState({ ...formState, eveningLiters: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
                />
              </div>
            )}
            {activeTab === 'procurement' ? (
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Client Rate (Settings)
                </label>
                <div className="px-3 py-2 rounded-xl bg-[var(--color-pasture-50)] dark:bg-[var(--color-pasture-900)]/40 border border-[var(--color-pasture-200)] dark:border-[var(--color-pasture-700)] text-sm font-bold text-[var(--accent-primary)]">
                  {formatCurrency(clientInhouseRate)}/L
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Rate (₹/L)</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={formState.ratePerLiter}
                  onChange={(e) => setFormState({ ...formState, ratePerLiter: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Entry</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

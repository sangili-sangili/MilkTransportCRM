import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  ChevronDown,
  ClipboardList,
  Coffee,
  Factory,
  Filter,
  Moon,
  ReceiptIndianRupee,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { dashboardService, enquiryService } from '../../api';
import { useToast } from '../../context';
import {
  KpiCowArt,
  KpiFeedWedgeArt,
  KpiLeafArt,
  KpiMilkCanArt,
} from '../../assets/PastureArt';
import { formatCurrency } from '../../utils';
import { SortableTh } from '../../components/ui';
import { usePersistedState, useTableSort } from '../../hooks';

function CustomTrendTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl px-3.5 py-2.5 shadow-lg text-xs space-y-1">
      <div className="font-semibold text-[var(--text-muted)] mb-1">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center gap-2 text-[var(--text-primary)]">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-[var(--text-secondary)]">{entry.name}:</span>
          <span className="font-bold">{Number(entry.value).toLocaleString('en-IN')} L</span>
        </div>
      ))}
    </div>
  );
}

export function DashboardPage() {
  const toast = useToast();
  const [overview, setOverview] = useState(null);
  const [shiftFilter, setShiftFilter] = usePersistedState('mtcrm_dash_shift', 'ALL');
  const [approvals, setApprovals] = useState([]);
  const { sortConfig, requestSort, sortRows, resetSort } = useTableSort(null, 'asc', 'mtcrm_dash_ledger_sort');

  const loadOverview = async () => {
    const data = await dashboardService.getOverview();
    setOverview(data);
    setApprovals(data?.pendingApprovals || []);
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const filteredTrend = useMemo(() => {
    if (!overview?.weeklyTrend) return [];
    return overview.weeklyTrend;
  }, [overview]);

  if (!overview) {
    return (
      <div className="py-16 text-center text-sm text-[var(--text-muted)]">
        Loading morning pasture overview...
      </div>
    );
  }

  const { kpis, recentLedger } = overview;
  const sortedLedger = sortRows(recentLedger);

  const handleApprovalAction = async (id, decision) => {
    await enquiryService.decide(id, decision, `${decision} from Dashboard`);
    setApprovals((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, badge: decision, resolved: true }
          : item
      )
    );
    toast.success(`Request ${id} ${decision.toLowerCase()}.`);
    loadOverview();
  };

  return (
    <div className="space-y-4">
      {/* Row 1: 4 Figma KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Today's Total Collected */}
        <div className="relative overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="absolute -right-1 top-1 pointer-events-none">
            <KpiLeafArt className="w-20 h-20 opacity-90" />
          </div>
          <div className="relative z-10">
            <div className="w-8 h-8 rounded-xl bg-[#e6f4ec] dark:bg-[#1e3d2f] text-[#2D6A4F] dark:text-[#52B788] flex items-center justify-center mb-2.5">
              <Coffee className="w-4 h-4" />
            </div>
            <div className="text-xs font-semibold text-[var(--text-secondary)]">
              Today&apos;s Total Collected
            </div>
            <div className="text-2xl font-extrabold text-[var(--text-primary)] tracking-tight mt-0.5">
              {kpis.totalProcuredLiters.toLocaleString('en-IN')} Liters
            </div>
            <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] mt-1">
              <span className="inline-flex items-center gap-1">
                <Sun className="w-3 h-3 text-amber-500" />
                Morning: {kpis.morningCollectionLiters.toLocaleString('en-IN')} L
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Moon className="w-3 h-3 text-amber-400" />
                Evening: {kpis.eveningCollectionLiters} L
              </span>
            </div>
          </div>
          <div className="mt-3">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#e6f4ec] text-[#2D6A4F] dark:bg-[#1e3d2f] dark:text-[#52B788]">
              +{kpis.growthPercent}%
            </span>
          </div>
        </div>

        {/* Card 2: Distribution Summary */}
        <div className="relative overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="absolute -right-1 top-1 pointer-events-none">
            <KpiMilkCanArt className="w-20 h-20 opacity-90" />
          </div>
          <div className="relative z-10">
            <div className="w-8 h-8 rounded-xl bg-[#e6f4ec] dark:bg-[#1e3d2f] text-[#2D6A4F] dark:text-[#52B788] flex items-center justify-center mb-2.5">
              <Factory className="w-4 h-4" />
            </div>
            <div className="text-xs font-semibold text-[var(--text-secondary)]">
              Distribution Summary
            </div>
            <div className="flex items-baseline gap-5 mt-1">
              <div>
                <div className="text-xl font-extrabold text-[var(--text-primary)]">
                  {kpis.factoryDispatchedLiters.toLocaleString('en-IN')} L
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">Factory</div>
              </div>
              <div>
                <div className="text-xl font-extrabold text-[var(--text-primary)]">
                  {kpis.customerDispatchedLiters} L
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">Customers</div>
              </div>
            </div>
          </div>
          <div className="mt-3">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100/80 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
              {kpis.varianceLiters} L Variance
            </span>
          </div>
        </div>

        {/* Card 3: Pending Client Requests */}
        <div className="relative overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="absolute -right-1 top-1 pointer-events-none">
            <KpiFeedWedgeArt className="w-20 h-20 opacity-95" />
          </div>
          <div className="relative z-10">
            <div className="w-8 h-8 rounded-xl bg-amber-100/80 dark:bg-amber-500/15 text-[#D97736] flex items-center justify-center mb-2.5">
              <ClipboardList className="w-4 h-4" />
            </div>
            <div className="text-xs font-semibold text-[var(--text-secondary)]">
              Pending Client Requests
            </div>
            <div className="text-2xl font-extrabold text-[var(--text-primary)] tracking-tight mt-0.5">
              {kpis.pendingEnquiriesCount} Requests
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1 truncate">
              {kpis.pendingBreakdown}
            </div>
          </div>
          <div className="mt-3">
            <Link
              to="/enquiries"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D6A4F] dark:text-[#52B788] hover:underline"
            >
              Review Queue <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Card 4: Settlement Ledger */}
        <div className="relative overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="absolute -right-1 top-1 pointer-events-none">
            <KpiCowArt className="w-20 h-20 opacity-90" />
          </div>
          <div className="relative z-10">
            <div className="w-8 h-8 rounded-xl bg-[#e6f4ec] dark:bg-[#1e3d2f] text-[#2D6A4F] dark:text-[#52B788] flex items-center justify-center mb-2.5">
              <ReceiptIndianRupee className="w-4 h-4" />
            </div>
            <div className="text-xs font-semibold text-[var(--text-secondary)]">
              Settlement Ledger
            </div>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-2xl font-extrabold text-[var(--text-primary)] tracking-tight">
                {formatCurrency(kpis.currentCyclePayable, { decimals: 0 })}
              </span>
              <span className="text-[11px] font-medium text-[var(--text-muted)]">Net Payout</span>
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1">
              Client Payout: <strong className="text-[var(--text-secondary)]">{kpis.clientPayoutLabel}</strong>{' '}
              | Customer Dues: <strong className="text-[var(--text-secondary)]">{kpis.customerDuesLabel}</strong>
            </div>
          </div>
          <div className="mt-3">
            <Link
              to="/payments"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D6A4F] dark:text-[#52B788] hover:underline"
            >
              Open Settlements <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Row 2: Milk Collection & Procurement Trends + Pending Requests & Approvals */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Chart Card */}
        <div className="lg:col-span-8 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 shadow-2xs flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Milk Collection &amp; Procurement Trends
            </h2>

            <div className="flex items-center gap-2">
              <div className="inline-flex items-center p-0.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs">
                {[
                  { key: 'ALL', label: 'All' },
                  { key: 'MORNING', label: 'Morning', icon: Sun, iconClass: 'text-amber-500' },
                  { key: 'EVENING', label: 'Evening', icon: Moon, iconClass: 'text-amber-400' },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = shiftFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setShiftFilter(tab.key)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {tab.label}
                      {Icon && <Icon className={`w-3 h-3 ${tab.iconClass}`} />}
                    </button>
                  );
                })}
              </div>

              <Link
                to="/milk-reports"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <Filter className="w-3 h-3" />
                <span>Filters</span>
                <ChevronDown className="w-3 h-3" />
              </Link>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={filteredTrend} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="morningArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#52B788" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#52B788" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="eveningArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D99B26" stopOpacity={0.34} />
                    <stop offset="95%" stopColor="#D99B26" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
                <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="var(--text-muted)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => (v === 0 ? '0' : `${v}L`)}
                />
                <Tooltip content={<CustomTrendTooltip />} />
                {(shiftFilter === 'ALL' || shiftFilter === 'MORNING') && (
                  <Area
                    type="monotone"
                    dataKey="morning"
                    name="Morning"
                    stroke="#2D6A4F"
                    strokeWidth={2}
                    fill="url(#morningArea)"
                    activeDot={{ r: 5, fill: '#2D6A4F', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                )}
                {(shiftFilter === 'ALL' || shiftFilter === 'EVENING') && (
                  <Area
                    type="monotone"
                    dataKey="evening"
                    name="Evening"
                    stroke="#D99B26"
                    strokeWidth={2}
                    fill="url(#eveningArea)"
                    activeDot={{ r: 5, fill: '#D99B26', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-center gap-6 pt-2 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#2D6A4F]" /> Morning
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#D99B26]" /> Evening
            </span>
          </div>
        </div>

        {/* Right Approvals Queue Card */}
        <div className="lg:col-span-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 shadow-2xs flex flex-col">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Pending Requests &amp; Approvals
            </h2>
          </div>

          <div className="space-y-3 flex-1">
            {approvals.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)]/55 flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[var(--text-primary)]">{item.name}</div>
                    <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{item.detail}</div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div>
                    {item.badge && (
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          item.badge === 'Approved'
                            ? 'bg-[#e6f4ec] text-[#2D6A4F]'
                            : item.badge === 'Rejected'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100/90 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>

                  {!item.resolved && (
                    <div className="flex items-center gap-1.5 ml-auto">
                      <button
                        type="button"
                        onClick={() => handleApprovalAction(item.id, 'Approved')}
                        className="px-2.5 py-1 rounded-lg border border-[#52B788] text-[#2D6A4F] dark:text-[#52B788] bg-[var(--bg-surface)] hover:bg-[#e6f4ec] text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        Approve
                      </button>
                      {item.canReject && (
                        <button
                          type="button"
                          onClick={() => handleApprovalAction(item.id, 'Rejected')}
                          className="px-2.5 py-1 rounded-lg border border-rose-300 text-rose-600 bg-[var(--bg-surface)] hover:bg-rose-50 text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Row 3: Recent Milk Procurement Ledger */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl overflow-hidden shadow-2xs">
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Recent Milk Procurement Ledger
          </h2>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={resetSort}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                sortConfig.key
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]'
              }`}
              title="Reset table sorting"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
            <Link
              to="/milk-reports"
              className="text-xs font-semibold text-[#2D6A4F] dark:text-[#52B788] hover:underline"
            >
              View All Logs →
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[var(--bg-surface-muted)]/60 border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]">
                <SortableTh label="Farmer Name" sortKey="farmerName" sortConfig={sortConfig} onSort={requestSort} className="px-5 py-2.5" />
                <SortableTh label="Route" sortKey="route" sortConfig={sortConfig} onSort={requestSort} className="px-4 py-2.5" />
                <SortableTh label="Shift" sortKey="shift" sortConfig={sortConfig} onSort={requestSort} className="px-4 py-2.5" />
                <SortableTh label="Liters" sortKey="liters" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-4 py-2.5" />
                <SortableTh label="Rate" sortKey="rate" sortConfig={sortConfig} onSort={requestSort} className="px-4 py-2.5" />
                <SortableTh label="Total Amount" sortKey="totalAmount" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-4 py-2.5" />
                <SortableTh label="Status" sortKey="status" sortConfig={sortConfig} onSort={requestSort} align="right" className="px-5 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
              {sortedLedger.map((row) => (
                <tr key={row.id} className="hover:bg-[var(--bg-surface-muted)]/35 transition-colors">
                  <td className="px-5 py-3 font-semibold text-[var(--text-primary)]">{row.farmerName}</td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">{row.route}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        row.shift === 'Morning'
                          ? 'bg-amber-100/80 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                          : 'bg-yellow-100/80 text-yellow-800 dark:bg-yellow-500/20 dark:text-yellow-300'
                      }`}
                    >
                      {row.shift}
                      {row.shift === 'Morning' ? (
                        <Sun className="w-3 h-3 text-amber-500" />
                      ) : (
                        <Moon className="w-3 h-3 text-amber-500" />
                      )}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-[var(--text-primary)]">
                    {row.liters.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">{row.rate}</td>
                  <td className="px-4 py-3 text-right font-semibold text-[var(--text-primary)]">
                    {formatCurrency(row.totalAmount)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#e6f4ec] text-[#2D6A4F] dark:bg-[#1e3d2f] dark:text-[#52B788]">
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

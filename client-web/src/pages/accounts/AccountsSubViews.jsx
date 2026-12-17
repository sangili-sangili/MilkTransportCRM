import React, { useMemo, useState } from 'react';
import {
  Banknote,
  CalendarDays,
  CheckCircle2,
  Download,
  Factory,
  Mail,
  Pencil,
  Plus,
  Store,
  TrendingUp,
} from 'lucide-react';
import { paymentService } from '../../api';
import { Badge, Button, DataTable, Modal } from '../../components/ui';
import { useToast } from '../../context';
import { usePersistedState } from '../../hooks';
import { exportToExcel, formatCurrency, formatDateShort, formatLiters, getSettlementCycleWindow } from '../../utils';

export function MilkIncomeAndPnLView({ filteredLedger, periodLabel }) {
  const breakdown = useMemo(() => {
    const sumBy = (pred) =>
      filteredLedger.filter(pred).reduce((s, r) => s + Number(r.amount || 0), 0);

    const factoryMilk = sumBy((r) => r.type === 'CREDIT' && r.category.toLowerCase().includes('factory'));
    const customerBank = sumBy(
      (r) => r.type === 'CREDIT' && r.category.toLowerCase().includes('customer') && r.paymentMode !== 'Hand Cash'
    );
    const customerHandCash = sumBy(
      (r) => r.type === 'CREDIT' && r.category.toLowerCase().includes('customer') && r.paymentMode === 'Hand Cash'
    );
    const feedAndRecovery = sumBy(
      (r) => r.type === 'CREDIT' && !r.category.toLowerCase().includes('factory') && !r.category.toLowerCase().includes('customer')
    );

    const clientMilkPayout = sumBy((r) => r.type === 'DEBIT' && r.category.toLowerCase().includes('client'));
    const staffSalary = sumBy((r) => r.type === 'DEBIT' && r.category.toLowerCase().includes('salary'));
    const cowFoodCredit = sumBy(
      (r) => r.type === 'DEBIT' && (r.category.toLowerCase().includes('inventory') || r.category.toLowerCase().includes('cow food'))
    );
    const loansAndAdvances = sumBy((r) => r.type === 'DEBIT' && r.category.toLowerCase().includes('loan'));
    const operatingAndFuel = sumBy(
      (r) =>
        r.type === 'DEBIT' &&
        !r.category.toLowerCase().includes('client') &&
        !r.category.toLowerCase().includes('salary') &&
        !r.category.toLowerCase().includes('inventory') &&
        !r.category.toLowerCase().includes('cow food') &&
        !r.category.toLowerCase().includes('loan')
    );

    const totalCustomerMilk = customerBank + customerHandCash;
    const totalIncome = factoryMilk + totalCustomerMilk + feedAndRecovery;
    const totalExpenses = clientMilkPayout + staffSalary + cowFoodCredit + loansAndAdvances + operatingAndFuel;
    const netProfitLoss = totalIncome - totalExpenses;

    return {
      factoryMilk,
      customerBank,
      customerHandCash,
      totalCustomerMilk,
      feedAndRecovery,
      clientMilkPayout,
      staffSalary,
      cowFoodCredit,
      loansAndAdvances,
      operatingAndFuel,
      totalIncome,
      totalExpenses,
      netProfitLoss,
    };
  }, [filteredLedger]);

  const handleExportPnL = () => {
    const rows = [
      { Section: 'INCOME', Item: 'Factory Milk Sales', Amount: breakdown.factoryMilk },
      { Section: 'INCOME', Item: 'Customer Milk Sales (Bank / UPI)', Amount: breakdown.customerBank },
      { Section: 'INCOME', Item: 'Customer Milk Sales (Hand Cash)', Amount: breakdown.customerHandCash },
      { Section: 'INCOME', Item: 'Feed & Loan Recoveries', Amount: breakdown.feedAndRecovery },
      { Section: 'EXPENSE', Item: 'Client (Farmer) Milk Payouts', Amount: breakdown.clientMilkPayout },
      { Section: 'EXPENSE', Item: 'Staff Salary & Allowances', Amount: breakdown.staffSalary },
      { Section: 'EXPENSE', Item: 'Third-Party Cow Food Settlements', Amount: breakdown.cowFoodCredit },
      { Section: 'EXPENSE', Item: 'Loans & Advances Disbursed', Amount: breakdown.loansAndAdvances },
      { Section: 'EXPENSE', Item: 'Operating & Fuel Costs', Amount: breakdown.operatingAndFuel },
      { Section: 'SUMMARY', Item: 'Net Profit / (Loss)', Amount: breakdown.netProfitLoss },
    ];
    exportToExcel(rows, 'accounts-profit-and-loss', 'ProfitAndLoss');
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">Factory Side Milk Amount</span>
            <Factory className="w-4 h-4 text-[#2D6A4F]" />
          </div>
          <div className="text-2xl font-extrabold text-[var(--text-primary)]">
            {formatCurrency(breakdown.factoryMilk)}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            Chilling plant bulk settlements ({periodLabel})
          </div>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">Customer Side Milk Amount</span>
            <Store className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-extrabold text-[var(--text-primary)]">
            {formatCurrency(breakdown.totalCustomerMilk)}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            Bank/UPI: {formatCurrency(breakdown.customerBank)} •{' '}
            <strong className="text-amber-700 dark:text-amber-300">
              Hand Cash: {formatCurrency(breakdown.customerHandCash)}
            </strong>
          </div>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">Net Profit &amp; Loss (P&amp;L)</span>
            <TrendingUp className="w-4 h-4 text-[#2D6A4F]" />
          </div>
          <div
            className={`text-2xl font-extrabold ${
              breakdown.netProfitLoss >= 0 ? 'text-[#2D6A4F] dark:text-[#52B788]' : 'text-rose-600'
            }`}
          >
            {formatCurrency(breakdown.netProfitLoss)}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            Income {formatCurrency(breakdown.totalIncome)} − Expense {formatCurrency(breakdown.totalExpenses)}
          </div>
        </div>
      </div>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl overflow-hidden shadow-2xs">
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Profit &amp; Loss Statement ({periodLabel})
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Consolidated income (Factory + Customer Bank/Hand Cash) vs Client milk, Staff salary, Third-Party Feed &amp; Ops.
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={handleExportPnL}>
            <Download className="w-3.5 h-3.5" />
            Export P&amp;L
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)] text-sm">
          <div className="p-5 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F] dark:text-[#52B788]">
              Operating Income (Credits)
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Factory Milk Revenue</span>
                <span className="font-semibold">{formatCurrency(breakdown.factoryMilk)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Customer Milk (Bank / UPI)</span>
                <span className="font-semibold">{formatCurrency(breakdown.customerBank)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Customer Milk (Hand Cash)</span>
                <span className="font-semibold text-amber-700 dark:text-amber-300">
                  {formatCurrency(breakdown.customerHandCash)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Feed &amp; Loan Recoveries</span>
                <span className="font-semibold">{formatCurrency(breakdown.feedAndRecovery)}</span>
              </div>
            </div>
            <div className="pt-2 border-t border-[var(--border-subtle)] flex justify-between font-bold">
              <span>Total Income</span>
              <span className="text-[#2D6A4F] dark:text-[#52B788]">{formatCurrency(breakdown.totalIncome)}</span>
            </div>
          </div>

          <div className="p-5 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              Operating Expenses &amp; Outflows (Debits)
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Client (Farmer) Milk Payouts</span>
                <span className="font-semibold">{formatCurrency(breakdown.clientMilkPayout)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Staff Salary &amp; Allowances</span>
                <span className="font-semibold">{formatCurrency(breakdown.staffSalary)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Third-Party Cow Food Store Settlements</span>
                <span className="font-semibold">{formatCurrency(breakdown.cowFoodCredit)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Loans &amp; Advances Disbursed</span>
                <span className="font-semibold">{formatCurrency(breakdown.loansAndAdvances)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Route Fuel &amp; Operating Costs</span>
                <span className="font-semibold">{formatCurrency(breakdown.operatingAndFuel)}</span>
              </div>
            </div>
            <div className="pt-2 border-t border-[var(--border-subtle)] flex justify-between font-bold">
              <span>Total Expenses</span>
              <span className="text-rose-600 dark:text-rose-400">{formatCurrency(breakdown.totalExpenses)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StaffSalaryCollectionView({ staffPayroll, onPaySalary, onGeneratePayroll, canEdit }) {
  const toast = useToast();
  const currentMonthRange = useMemo(() => getSettlementCycleWindow(new Date(), '30_DAY'), []);
  const [sendingPayrollId, setSendingPayrollId] = useState(null);
  const defaultMonthStr = currentMonthRange.startDate.slice(0, 7);

  // Persisted Staff Name + Monthly Salary Date Range (e.g. Dec 1 to Dec 31)
  const [staffFilter, setStaffFilter, resetStaffFilter] = usePersistedState('mtcrm_acc_staff_name', 'ALL');
  const [salaryFromDate, setSalaryFromDate, resetSalaryFromDate] = usePersistedState(
    'mtcrm_acc_sal_from',
    currentMonthRange.startDate
  );
  const [salaryToDate, setSalaryToDate, resetSalaryToDate] = usePersistedState(
    'mtcrm_acc_sal_to',
    currentMonthRange.endDate
  );

  const [payingRow, setPayingRow] = useState(null);
  const [payMode, setPayMode] = useState('Bank / UPI');
  const [customLoanDeduct, setCustomLoanDeduct] = useState(0);
  const [customAdvDeduct, setCustomAdvDeduct] = useState(0);

  const staffNameOptions = useMemo(() => {
    return Array.from(new Set(staffPayroll.map((s) => s.staffName))).sort((a, b) => a.localeCompare(b));
  }, [staffPayroll]);

  const handleMonthQuickPick = (monthVal) => {
    if (!monthVal) return;
    const [yr, mo] = monthVal.split('-').map(Number);
    const range = getSettlementCycleWindow(new Date(yr, mo - 1, 1), '30_DAY');
    setSalaryFromDate(range.startDate);
    setSalaryToDate(range.endDate);
  };

  const filteredPayroll = useMemo(() => {
    return staffPayroll.filter((row) => {
      if (staffFilter !== 'ALL' && row.staffName !== staffFilter) return false;
      const start = row.salaryStartDate || `${row.month}-01`;
      const end = row.salaryEndDate || `${row.month}-31`;
      if (salaryFromDate && end < salaryFromDate) return false;
      if (salaryToDate && start > salaryToDate) return false;
      return true;
    });
  }, [staffPayroll, staffFilter, salaryFromDate, salaryToDate]);

  const totals = useMemo(() => {
    return filteredPayroll.reduce(
      (acc, r) => {
        acc.liters += Number(r.collectedLiters || 0);
        acc.collection += Number(r.collectionAmount || 0);
        acc.netSalary += Number(r.netSalary || 0);
        return acc;
      },
      { liters: 0, collection: 0, netSalary: 0 }
    );
  }, [filteredPayroll]);

  const columns = [
    { key: 'staffId', header: 'ID' },
    {
      key: 'staffName',
      header: 'Staff & Role',
      render: (r) => (
        <div>
          <div className="font-semibold text-[var(--text-primary)]">{r.staffName}</div>
          <div className="text-[11px] text-[var(--text-muted)]">{r.role}</div>
        </div>
      ),
    },
    {
      key: 'month',
      header: 'Salary Cycle',
      render: (r) => (
        <span className="text-xs text-[var(--text-secondary)]">
          {formatDateShort(r.salaryStartDate || `${r.month}-01`)} –{' '}
          {formatDateShort(r.salaryEndDate || `${r.month}-30`)}
        </span>
      ),
    },
    {
      key: 'collectedLiters',
      header: 'Collected',
      align: 'right',
      render: (r) => formatLiters(r.collectedLiters, 0),
    },
    {
      key: 'collectionAmount',
      header: 'Collection Amt',
      align: 'right',
      render: (r) => <span className="font-semibold">{formatCurrency(r.collectionAmount)}</span>,
    },
    {
      key: 'baseSalary',
      header: 'Base Salary',
      align: 'right',
      render: (r) => formatCurrency(r.baseSalary),
    },
    {
      key: 'deductions',
      header: 'Deduction',
      align: 'right',
      sortValue: (r) => r.loanDeduction + r.advanceDeduction,
      render: (r) => (
        <span className="text-amber-700 dark:text-amber-300">
          -{formatCurrency(r.loanDeduction + r.advanceDeduction)}
        </span>
      ),
    },
    {
      key: 'netSalary',
      header: 'Net Salary',
      align: 'right',
      render: (r) => <span className="font-bold text-[#2D6A4F] dark:text-[#52B788]">{formatCurrency(r.netSalary)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge tone={r.status === 'Paid' ? 'success' : 'warning'}>{r.status}</Badge>,
    },
    {
      key: 'action',
      header: 'Payout & Mail',
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          {r.status === 'Paid' ? (
            <span className="text-[11px] text-[var(--text-muted)]">{r.paymentMode || 'Paid'}</span>
          ) : canEdit ? (
            <Button
              size="sm"
              onClick={() => {
                setPayMode('Bank / UPI');
                setCustomLoanDeduct(Number(r.loanDeduction || 0));
                setCustomAdvDeduct(Number(r.advanceDeduction || 0));
                setPayingRow(r);
              }}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Pay Salary
            </Button>
          ) : (
            <span className="text-xs text-[var(--text-muted)]">—</span>
          )}
          {canEdit && r.staffEmail && (
            <Button
              size="sm"
              variant="secondary"
              loading={sendingPayrollId === r.id}
              onClick={async () => {
                setSendingPayrollId(r.id);
                try {
                  const res = await paymentService.sendStaffPayslipMail(r.id);
                  toast.success(`Payslip ${res.slipId} sent to ${res.to}`);
                } finally {
                  setSendingPayrollId(null);
                }
              }}
              title={`Send salary payslip to ${r.staffEmail}`}
            >
              <Mail className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              Mail
            </Button>
          )}
        </div>
      ),
    },
  ];

  const editedNetSalary = payingRow
    ? Math.max(0, Number(payingRow.baseSalary || 0) - Number(customLoanDeduct || 0) - Number(customAdvDeduct || 0))
    : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4">
          <div className="text-xs text-[var(--text-secondary)]">Staff Route Collection (Liters)</div>
          <div className="text-xl font-extrabold mt-1">{formatLiters(totals.liters, 0)}</div>
        </div>
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4">
          <div className="text-xs text-[var(--text-secondary)]">Staff Collection Amount</div>
          <div className="text-xl font-extrabold text-[var(--accent-primary)] mt-1">
            {formatCurrency(totals.collection)}
          </div>
        </div>
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4">
          <div className="text-xs text-[var(--text-secondary)]">Monthly Net Staff Salary</div>
          <div className="text-xl font-extrabold mt-1">{formatCurrency(totals.netSalary)}</div>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={filteredPayroll}
        storageKey="mtcrm_acc_staff_payroll"
        hasExtraActiveFilters={
          staffFilter !== 'ALL' ||
          salaryFromDate !== currentMonthRange.startDate ||
          salaryToDate !== currentMonthRange.endDate
        }
        onResetExtra={() => {
          resetStaffFilter();
          resetSalaryFromDate();
          resetSalaryToDate();
        }}
        searchPlaceholder="Search staff, role, or ID..."
        toolbarRight={
          <div className="flex flex-wrap items-center gap-2">
            {/* Staff Name Filter */}
            <select
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value)}
              aria-label="Filter by staff name"
              className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium cursor-pointer"
            >
              <option value="ALL">All Staff</option>
              {staffNameOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>

            {/* Quick Month Picker (sets 01 to end of month) */}
            <input
              type="month"
              value={(salaryFromDate || defaultMonthStr).slice(0, 7)}
              onChange={(e) => handleMonthQuickPick(e.target.value)}
              aria-label="Salary month"
              className="px-2.5 py-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium"
            />

            {/* Salary Date Range (Dec 1 to Dec 31 default) */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs">
              <CalendarDays className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <input
                type="date"
                value={salaryFromDate}
                onChange={(e) => setSalaryFromDate(e.target.value)}
                aria-label="Salary from date"
                className="bg-transparent font-medium focus:outline-none"
              />
              <span className="text-[var(--text-muted)]">–</span>
              <input
                type="date"
                value={salaryToDate}
                onChange={(e) => setSalaryToDate(e.target.value)}
                aria-label="Salary to date"
                className="bg-transparent font-medium focus:outline-none"
              />
            </div>
            {canEdit && onGeneratePayroll && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => onGeneratePayroll((salaryFromDate || defaultMonthStr).slice(0, 7))}
              >
                <Plus className="w-3.5 h-3.5" />
                Generate Month
              </Button>
            )}
          </div>
        }
      />

      {/* Pay Salary Modal with Manually Editable Loan & Advance Deductions */}
      <Modal
        open={Boolean(payingRow)}
        onClose={() => setPayingRow(null)}
        maxWidth="max-w-md"
        title={payingRow ? `Pay Monthly Salary · ${payingRow.staffName}` : 'Pay Salary'}
        subtitle="Adjust loan/advance deduction manually if you want partial deduction this month."
      >
        {payingRow && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs space-y-2.5">
              <div className="flex justify-between">
                <span>Monthly Base Salary ({payingRow.month})</span>
                <strong>{formatCurrency(payingRow.baseSalary)}</strong>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-amber-700 dark:text-amber-300">Loan Deduction (Editable ₹)</span>
                <input
                  type="number"
                  min="0"
                  value={customLoanDeduct}
                  onChange={(e) => setCustomLoanDeduct(Number(e.target.value || 0))}
                  className="w-28 px-2.5 py-1 text-right rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-semibold"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-amber-700 dark:text-amber-300">Advance Deduction (Editable ₹)</span>
                <input
                  type="number"
                  min="0"
                  value={customAdvDeduct}
                  onChange={(e) => setCustomAdvDeduct(Number(e.target.value || 0))}
                  className="w-28 px-2.5 py-1 text-right rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-semibold"
                />
              </div>
              <div className="flex justify-between pt-2 border-t border-[var(--border-subtle)] text-sm font-bold text-[#2D6A4F]">
                <span>Net Salary Payable</span>
                <span>{formatCurrency(editedNetSalary)}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Payment Mode
              </label>
              <select
                value={payMode}
                onChange={(e) => setPayMode(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              >
                <option value="Bank / UPI">Bank / UPI Transfer</option>
                <option value="Hand Cash">Hand Cash</option>
              </select>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setPayingRow(null)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  onPaySalary(payingRow.id, payMode, customLoanDeduct, customAdvDeduct);
                  setPayingRow(null);
                }}
              >
                Confirm &amp; Post to Ledger
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function LoansAndFeedRecoveryView({
  loanFeedAccounts,
  onRecordRecovery,
  onUpdateCycleDeduction,
  onOpenCowFoodBuyModal,
  canEdit,
}) {
  const [recoverItem, setRecoverItem] = useState(null);
  const [recoverAmount, setRecoverAmount] = useState('');
  const [recoverMode, setRecoverMode] = useState('Hand Cash');

  const [editDeductItem, setEditDeductItem] = useState(null);
  const [newDeductAmt, setNewDeductAmt] = useState('');

  const columns = [
    { key: 'date', header: 'Date', render: (r) => formatDateShort(r.date) },
    {
      key: 'partyName',
      header: 'Party Name',
      render: (r) => (
        <div>
          <div className="font-semibold text-[var(--text-primary)]">{r.partyName}</div>
          <div className="text-[11px] text-[var(--text-muted)]">{r.partyType}</div>
        </div>
      ),
    },
    { key: 'category', header: 'Type', render: (r) => <Badge tone="pasture">{r.category}</Badge> },
    { key: 'dealerName', header: 'Third-Party Store / Source', render: (r) => r.dealerName || 'In-House Finance' },
    { key: 'itemDetail', header: 'Buyed / Loan Details' },
    { key: 'totalAmount', header: 'Total Amt', align: 'right', render: (r) => formatCurrency(r.totalAmount) },
    {
      key: 'cycleDeductionAmount',
      header: 'Cycle Deduct',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (!canEdit) return;
            setEditDeductItem(r);
            setNewDeductAmt(String(r.cycleDeductionAmount ?? r.pendingBalance));
          }}
          className="inline-flex items-center gap-1 font-semibold text-[#2D6A4F] dark:text-[#52B788] hover:underline cursor-pointer"
          title="Edit partial deduction per cycle"
        >
          <span>{formatCurrency(r.cycleDeductionAmount ?? r.pendingBalance)}</span>
          {canEdit && <Pencil className="w-3 h-3 opacity-70" />}
        </button>
      ),
    },
    {
      key: 'pendingBalance',
      header: 'Pending Bal',
      align: 'right',
      render: (r) => (
        <span className="font-bold text-amber-700 dark:text-amber-300">{formatCurrency(r.pendingBalance)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge tone={r.status === 'Settled' ? 'success' : 'warning'}>{r.status}</Badge>,
    },
    {
      key: 'action',
      header: 'Recovery',
      align: 'right',
      render: (r) =>
        r.pendingBalance > 0 && canEdit ? (
          <Button
            size="sm"
            variant="secondary"
            onClick={(e) => {
              e.stopPropagation();
              setRecoverItem(r);
              setRecoverAmount(String(r.cycleDeductionAmount || r.pendingBalance));
              setRecoverMode('Hand Cash');
            }}
          >
            <Banknote className="w-3.5 h-3.5" />
            Receive Cash
          </Button>
        ) : (
          <span className="text-xs text-[var(--text-muted)]">Settled</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <DataTable
        columns={columns}
        data={loanFeedAccounts}
        storageKey="mtcrm_acc_loan_feed"
        searchPlaceholder="Search farmer, staff, third-party store, or loan..."
        toolbarRight={
          canEdit && (
            <Button size="sm" onClick={onOpenCowFoodBuyModal}>
              <Plus className="w-3.5 h-3.5" />
              Record Cow Food Buy
            </Button>
          )
        }
      />

      {/* Receive Hand Cash / Bank Recovery Modal */}
      <Modal
        open={Boolean(recoverItem)}
        onClose={() => setRecoverItem(null)}
        maxWidth="max-w-md"
        title={recoverItem ? `Record Recovery · ${recoverItem.partyName}` : 'Record Recovery'}
        subtitle="Posts a Credit receipt (Hand Cash or Bank/UPI) directly to the Cashbook Ledger."
      >
        {recoverItem && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onRecordRecovery(recoverItem.id, Number(recoverAmount || 0), recoverMode);
              setRecoverItem(null);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Received Amount (₹) — Max {formatCurrency(recoverItem.pendingBalance)}
              </label>
              <input
                type="number"
                min="1"
                max={recoverItem.pendingBalance}
                required
                value={recoverAmount}
                onChange={(e) => setRecoverAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Payment Mode
              </label>
              <select
                value={recoverMode}
                onChange={(e) => setRecoverMode(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              >
                <option value="Hand Cash">Hand Cash</option>
                <option value="Bank / UPI">Bank / UPI</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setRecoverItem(null)}>
                Cancel
              </Button>
              <Button type="submit">Post Recovery to Ledger</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Edit Scheduled Cycle Deduction Modal */}
      <Modal
        open={Boolean(editDeductItem)}
        onClose={() => setEditDeductItem(null)}
        maxWidth="max-w-md"
        title={editDeductItem ? `Edit Cycle Deduction · ${editDeductItem.partyName}` : 'Edit Deduction'}
        subtitle="Change the partial amount deducted per cycle instead of deducting the whole balance."
      >
        {editDeductItem && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onUpdateCycleDeduction(editDeductItem.id, Number(newDeductAmt || 0));
              setEditDeductItem(null);
            }}
            className="space-y-4"
          >
            <div className="text-xs text-[var(--text-secondary)]">
              Pending Balance: <strong>{formatCurrency(editDeductItem.pendingBalance)}</strong>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Manual Deduction Per Cycle (₹)
              </label>
              <input
                type="number"
                min="0"
                max={editDeductItem.pendingBalance}
                required
                value={newDeductAmt}
                onChange={(e) => setNewDeductAmt(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm font-semibold"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditDeductItem(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Deduction Amount</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

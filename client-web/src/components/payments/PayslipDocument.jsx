import React from 'react';
import { Badge } from '../ui';
import { formatCurrency, formatDateShort, formatLiters } from '../../utils';

function maskAccount(acc) {
  const s = String(acc || '').trim();
  if (!s) return '—';
  if (s.length <= 4) return s;
  return `••••${s.slice(-4)}`;
}

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function DefaultLeafLogo({ sizeClass = 'w-11 h-11' }) {
  return (
    <div className={`${sizeClass} rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0`}>
      <svg viewBox="0 0 36 36" fill="none" className="w-7 h-7" aria-hidden="true">
        <path
          d="M17.5 6C10.5 7 5.5 13 5.5 20.5C5.5 24.5 7.5 27.5 11 29C11 22 14 15.5 19.5 11.5C17 16 16.5 21.5 18.5 28.5C24.5 27 29.5 21.5 29.5 14.5C29.5 9.5 24.5 5 17.5 6Z"
          fill="#52B788"
        />
        <path
          d="M23 19.5C23 19.5 19 24.2 19 27C19 29.2 20.8 31 23 31C25.2 31 27 29.2 27 27C27 24.2 23 19.5 23 19.5Z"
          fill="#FBF8F1"
        />
      </svg>
    </div>
  );
}

/**
 * Computes normalized earnings, deductions, party metadata, and net total
 * so screen rendering, printing, and totals share a single source of truth.
 */
export function buildPayslipModel({
  kind = 'CLIENT',
  slip,
  editedDeductions = {},
  selectedPendingItems = [],
}) {
  if (!slip) return null;

  if (kind === 'STAFF') {
    const loanDed =
      slip.status !== 'Paid' && editedDeductions.loanDeduction != null
        ? Number(editedDeductions.loanDeduction)
        : Number(slip.loanDeduction || 0);
    const advDed =
      slip.status !== 'Paid' && editedDeductions.advanceDeduction != null
        ? Number(editedDeductions.advanceDeduction)
        : Number(slip.advanceDeduction || 0);
    const shortageDed = Number(slip.shortageDeduction || 0);
    const baseSalary = Number(slip.baseSalary || 0);
    const incentiveAmount = Number(slip.incentiveAmount || 0);
    const netAmount = Math.max(0, baseSalary + incentiveAmount - loanDed - advDed - shortageDed);

    return {
      docTitle: 'STAFF SALARY PAYSLIP',
      slipCode: slip.id,
      periodLabel: `${formatDateShort(slip.salaryStartDate || `${slip.month}-01`)} – ${formatDateShort(
        slip.salaryEndDate || `${slip.month}-30`
      )}`,
      status: slip.status,
      partyName: slip.staffName,
      partyCode: slip.staffId,
      email: slip.staffEmail || '—',
      phone: slip.staffPhone || '—',
      roleOrRoute: `${slip.role || 'STAFF'}${slip.routes?.length ? ` · ${slip.routes.join(', ')}` : ''}`,
      bankLine: `${slip.bankName || '—'} · ${maskAccount(slip.accountNumber)}${
        slip.ifscCode ? ` (${slip.ifscCode})` : ''
      }`,
      paidMeta:
        slip.status === 'Paid'
          ? `Paid on ${slip.paidAt || '—'} · Mode: ${slip.paymentMode || 'Bank / UPI'}`
          : 'Awaiting Disbursement',
      earnings: [
        { label: 'Base Monthly Salary', value: formatCurrency(baseSalary) },
        { label: 'Incentive / Allowance', value: `+${formatCurrency(incentiveAmount)}` },
        {
          label: 'Route Milk Collected (Info)',
          value: `${formatLiters(slip.collectedLiters, 0)} (${formatCurrency(slip.collectionAmount)})`,
        },
      ],
      deductionInputs: [
        { key: 'loanDeduction', label: 'Staff Loan EMI Deduction', value: loanDed },
        { key: 'advanceDeduction', label: 'Cash Advance Recovery', value: advDed },
      ],
      extraDeductions:
        shortageDed > 0 ? [{ label: 'Shortage Deduction', value: `-${formatCurrency(shortageDed)}` }] : [],
      previousCleared: [],
      previousPendingSum: 0,
      currentNet: netAmount,
      totalPayable: netAmount,
      netLabel: 'Net Monthly Salary Payable',
    };
  }

  // CLIENT settlement payslip
  const feedDed =
    slip.status !== 'Paid' && editedDeductions.feedDeduction != null
      ? Number(editedDeductions.feedDeduction)
      : Number(slip.feedDeduction || 0);
  const loanDed =
    slip.status !== 'Paid' && editedDeductions.loanDeduction != null
      ? Number(editedDeductions.loanDeduction)
      : Number(slip.loanDeduction || 0);
  const advDed =
    slip.status !== 'Paid' && editedDeductions.advanceDeduction != null
      ? Number(editedDeductions.advanceDeduction)
      : Number(slip.advanceDeduction || 0);

  const grossMilk = Number(slip.grossMilkAmount || 0);
  const bonus = Number(slip.transportBonus || 0);
  const currentNet = Math.max(0, grossMilk + bonus - feedDed - loanDed - advDed);
  const pendingItems =
    slip.status === 'Paid' ? slip.settledPendingItems || [] : selectedPendingItems || [];
  const previousPendingSum =
    slip.status === 'Paid' && !pendingItems.length
      ? Number(slip.previousPendingCleared || 0)
      : pendingItems.reduce((s, item) => s + Number(item.netPayable || 0), 0);
  const totalPayable = currentNet + previousPendingSum;

  return {
    docTitle: 'FARMER SETTLEMENT PAYSLIP',
    slipCode: slip.id,
    periodLabel: `${slip.cycleLabel} (${slip.cycleType === '30_DAY' ? '30-Day' : '15-Day'})`,
    status: slip.status,
    partyName: slip.clientName,
    partyCode: slip.clientCode,
    email: slip.clientEmail || '—',
    phone: slip.clientPhone || '—',
    roleOrRoute: [slip.routeName, slip.village].filter(Boolean).join(' · ') || 'Dairy Producer',
    bankLine: `${slip.bankName || '—'} · ${maskAccount(slip.accountNumber)}${
      slip.ifscCode ? ` (${slip.ifscCode})` : ''
    }`,
    paidMeta:
      slip.status === 'Paid'
        ? `Paid on ${slip.paidAt || '—'} · UTR: ${slip.utrNumber || '—'}`
        : 'Awaiting Settlement',
    earnings: [
      { label: 'Total Milk Supplied', value: formatLiters(slip.totalLiters) },
      { label: 'Gross Milk Procurement Value', value: formatCurrency(grossMilk) },
      { label: 'Quality / Transport Bonus', value: `+${formatCurrency(bonus)}` },
    ],
    deductionInputs: [
      { key: 'feedDeduction', label: 'Cow Food / Feed Deduction', value: feedDed },
      { key: 'loanDeduction', label: 'Cattle Loan EMI', value: loanDed },
      { key: 'advanceDeduction', label: 'Cash Advance Recovery', value: advDed },
    ],
    extraDeductions: [],
    previousCleared: pendingItems,
    previousPendingSum,
    currentNet,
    totalPayable,
    netLabel: previousPendingSum > 0 ? 'Combined Settlement Payable' : 'Net Settlement Payable',
  };
}

/**
 * Opens an A4 printable payslip window branded with the company logo, name, and address.
 */
export function printPayslipDocument({ kind, slip, branding, editedDeductions, selectedPendingItems }) {
  const model = buildPayslipModel({ kind, slip, editedDeductions, selectedPendingItems });
  if (!model) return;

  const companyName = branding?.companyName || 'MilkTransportCRM';
  const companyAddress = branding?.companyAddress || '';
  const companyPhone = branding?.companyPhone || '';
  const companyEmail = branding?.companyEmail || '';
  const companyLogo = branding?.companyLogo || '';

  const logoHtml = companyLogo
    ? `<img src="${escapeHtml(companyLogo)}" alt="${escapeHtml(companyName)}" style="width:60px;height:60px;object-fit:contain;border-radius:10px;background:#fff;padding:4px;border:1px solid #d1fae5;" />`
    : `<div style="width:56px;height:56px;border-radius:10px;background:#2D6A4F;color:#fff;font-size:22px;font-weight:800;display:flex;align-items:center;justify-content:center;">${escapeHtml(companyName[0].toUpperCase())}</div>`;

  const rowHtml = (label, value, accent = '#111827') =>
    `<tr><td style="padding:8px 12px;border-bottom:1px solid #e5ebe6;color:#374151;">${escapeHtml(
      label
    )}</td><td style="padding:8px 12px;border-bottom:1px solid #e5ebe6;text-align:right;font-weight:600;color:${accent};">${escapeHtml(
      value
    )}</td></tr>`;

  const html = `<!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <title>${escapeHtml(companyName)} — ${escapeHtml(model.slipCode)}</title>
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; background:#fff; color:#111827; margin:0; padding:24px; }
        .sheet { max-width:760px; margin:0 auto; border:1px solid #cbd5ce; border-radius:12px; overflow:hidden; }
        .header { background:#184332; color:#fff; padding:20px 24px; display:flex; justify-content:space-between; align-items:center; gap:16px; }
        .brand { display:flex; align-items:center; gap:14px; }
        .grid { display:grid; grid-template-columns:1fr 1fr; gap:12px 24px; padding:16px 24px; background:#f8faf9; border-bottom:1px solid #e5ebe6; font-size:13px; }
        .cols { display:grid; grid-template-columns:1fr 1fr; gap:16px; padding:20px 24px; }
        table { width:100%; border-collapse:collapse; font-size:13px; border:1px solid #e5ebe6; }
        th { padding:9px 12px; text-align:left; font-size:11px; text-transform:uppercase; letter-spacing:0.6px; }
        .net-box { margin:0 24px 20px; padding:14px 18px; background:#ecfdf5; border:1px solid #a7f3d0; border-radius:10px; display:flex; justify-content:space-between; align-items:center; }
        .footer { padding:14px 24px; border-top:1px solid #e5ebe6; font-size:11px; color:#6b7280; display:flex; justify-content:space-between; }
        @media print { body { padding:0; } .sheet { border:none; } }
      </style>
    </head>
    <body>
      <div class="sheet">
        <div class="header">
          <div class="brand">
            ${logoHtml}
            <div>
              <div style="font-size:20px;font-weight:800;">${escapeHtml(companyName)}</div>
              ${companyAddress ? `<div style="font-size:12px;color:#cde4d4;margin-top:2px;">${escapeHtml(companyAddress)}</div>` : ''}
              ${companyPhone || companyEmail ? `<div style="font-size:11px;color:#9bc59f;margin-top:2px;">${escapeHtml([companyPhone, companyEmail].filter(Boolean).join(' · '))}</div>` : ''}
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:11px;letter-spacing:1px;color:#9bc59f;font-weight:700;">${escapeHtml(model.docTitle)}</div>
            <div style="font-size:15px;font-weight:700;margin-top:4px;">${escapeHtml(model.slipCode)}</div>
            <div style="font-size:11px;margin-top:4px;color:#fff;">Status: <strong>${escapeHtml(model.status)}</strong></div>
          </div>
        </div>
        <div class="grid">
          <div><span style="color:#6b7280;">Payee Name:</span> <strong>${escapeHtml(model.partyName)} (${escapeHtml(model.partyCode)})</strong></div>
          <div><span style="color:#6b7280;">Pay Period:</span> <strong>${escapeHtml(model.periodLabel)}</strong></div>
          <div><span style="color:#6b7280;">Role / Route:</span> <strong>${escapeHtml(model.roleOrRoute)}</strong></div>
          <div><span style="color:#6b7280;">Email / Phone:</span> <strong>${escapeHtml(model.email)} · ${escapeHtml(model.phone)}</strong></div>
          <div><span style="color:#6b7280;">Bank Details:</span> <strong>${escapeHtml(model.bankLine)}</strong></div>
          <div><span style="color:#6b7280;">Disbursement:</span> <strong>${escapeHtml(model.paidMeta)}</strong></div>
        </div>
        <div class="cols">
          <table>
            <thead><tr style="background:#eef5f0;color:#184332;"><th>Earnings &amp; Summary</th><th style="text-align:right;">Amount / Qty</th></tr></thead>
            <tbody>${model.earnings.map((e) => rowHtml(e.label, e.value)).join('')}</tbody>
          </table>
          <table>
            <thead><tr style="background:#fef6ee;color:#9a3412;"><th>Deductions</th><th style="text-align:right;">Amount</th></tr></thead>
            <tbody>
              ${model.deductionInputs.map((d) => rowHtml(d.label, `-${formatCurrency(d.value)}`, '#b45309')).join('')}
              ${model.extraDeductions.map((d) => rowHtml(d.label, d.value, '#b45309')).join('')}
            </tbody>
          </table>
        </div>
        ${
          model.previousPendingSum > 0
            ? `<div style="margin:0 24px 12px;font-size:12px;color:#92400e;">Includes Previous Pending Cycles Cleared: <strong>+${escapeHtml(formatCurrency(model.previousPendingSum))}</strong></div>`
            : ''
        }
        <div class="net-box">
          <div style="font-size:14px;font-weight:700;color:#184332;">${escapeHtml(model.netLabel)}</div>
          <div style="font-size:22px;font-weight:800;color:#184332;">${escapeHtml(formatCurrency(model.totalPayable))}</div>
        </div>
        <div class="footer">
          <span>Generated by ${escapeHtml(companyName)}</span>
          <span>Authorized Signatory</span>
        </div>
      </div>
      <script>window.onload = function(){ window.print(); };</script>
    </body>
  </html>`;

  const w = window.open('', '_blank', 'width=880,height=720');
  if (!w) return;
  w.document.open();
  w.document.write(html);
  w.document.close();
}

export function PayslipDocument({
  kind = 'CLIENT',
  slip,
  branding,
  editedDeductions = {},
  onChangeDeduction,
  selectedPendingItems = [],
}) {
  const model = buildPayslipModel({ kind, slip, editedDeductions, selectedPendingItems });
  if (!model) return null;

  const companyName = branding?.companyName || 'MilkTransportCRM';
  const companyAddress = branding?.companyAddress || '';
  const companyPhone = branding?.companyPhone || '';
  const companyEmail = branding?.companyEmail || '';
  const companyLogo = branding?.companyLogo || '';
  const isUnpaid = model.status !== 'Paid';

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden shadow-xs">
      {/* Branded Company Header Banner */}
      <div className="bg-[#184332] text-white px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {companyLogo ? (
            <img
              src={companyLogo}
              alt={companyName}
              className="w-12 h-12 rounded-xl object-contain bg-white p-1 border border-white/25 shrink-0"
            />
          ) : (
            <DefaultLeafLogo />
          )}
          <div className="min-w-0">
            <h4 className="text-base font-extrabold tracking-tight text-white truncate">{companyName}</h4>
            {companyAddress && (
              <p className="text-[11px] text-[#cde4d4] leading-snug line-clamp-2">{companyAddress}</p>
            )}
            {(companyPhone || companyEmail) && (
              <p className="text-[10px] text-[#9bc59f] mt-0.5 truncate">
                {[companyPhone, companyEmail].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>
        </div>

        <div className="sm:text-right shrink-0">
          <div className="text-[10px] font-bold uppercase tracking-widest text-[#9bc59f]">{model.docTitle}</div>
          <div className="text-sm font-mono font-bold text-white mt-0.5">{model.slipCode}</div>
          <div className="mt-1">
            <Badge tone={model.status === 'Paid' ? 'success' : model.status === 'Pending' ? 'danger' : 'warning'}>
              {model.status}
            </Badge>
          </div>
        </div>
      </div>

      {/* Payee & Cycle Metadata */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 px-5 py-3.5 bg-[var(--bg-surface-muted)]/55 border-b border-[var(--border-subtle)] text-xs">
        <div>
          <span className="text-[var(--text-muted)]">Payee: </span>
          <strong className="text-[var(--text-primary)]">
            {model.partyName} ({model.partyCode})
          </strong>
        </div>
        <div>
          <span className="text-[var(--text-muted)]">Period: </span>
          <strong className="text-[var(--text-primary)]">{model.periodLabel}</strong>
        </div>
        <div>
          <span className="text-[var(--text-muted)]">{kind === 'STAFF' ? 'Role & Routes: ' : 'Route / Village: '}</span>
          <span className="font-semibold text-[var(--text-primary)]">{model.roleOrRoute}</span>
        </div>
        <div>
          <span className="text-[var(--text-muted)]">Contact: </span>
          <span className="font-semibold text-[var(--text-primary)]">
            {model.email} · {model.phone}
          </span>
        </div>
        <div>
          <span className="text-[var(--text-muted)]">Bank A/c: </span>
          <span className="font-medium text-[var(--text-primary)]">{model.bankLine}</span>
        </div>
        <div>
          <span className="text-[var(--text-muted)]">Payout Status: </span>
          <span className="font-medium text-[var(--text-primary)]">{model.paidMeta}</span>
        </div>
      </div>

      {/* Earnings & Deductions Side-by-Side */}
      <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        {/* Earnings Table */}
        <div className="rounded-xl border border-[var(--border-subtle)] overflow-hidden">
          <div className="px-3.5 py-2 bg-[#e6f4ec] dark:bg-[#1e3d2f] text-[#184332] dark:text-[#9bc59f] font-bold uppercase tracking-wider text-[10px]">
            Earnings &amp; Work Summary
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {model.earnings.map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                <span className="text-[var(--text-secondary)]">{row.label}</span>
                <span className="font-semibold text-[var(--text-primary)] text-right">{row.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Deductions Table (Editable when Unpaid) */}
        <div className="rounded-xl border border-[var(--border-subtle)] overflow-hidden">
          <div className="px-3.5 py-2 bg-amber-500/12 text-amber-800 dark:text-amber-300 font-bold uppercase tracking-wider text-[10px] flex items-center justify-between">
            <span>Deductions {isUnpaid && onChangeDeduction ? '(Editable)' : ''}</span>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {model.deductionInputs.map((d) => (
              <div key={d.key} className="flex items-center justify-between gap-2 px-3.5 py-2">
                <span className="text-[var(--text-secondary)]">{d.label}</span>
                {isUnpaid && onChangeDeduction ? (
                  <input
                    type="number"
                    min="0"
                    value={d.value}
                    onChange={(e) => onChangeDeduction(d.key, Number(e.target.value || 0))}
                    className="w-24 px-2 py-1 text-right rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] font-semibold text-amber-700 dark:text-amber-300"
                  />
                ) : (
                  <span className="font-semibold text-amber-700 dark:text-amber-300">
                    -{formatCurrency(d.value)}
                  </span>
                )}
              </div>
            ))}
            {model.extraDeductions.map((d) => (
              <div key={d.label} className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                <span className="text-[var(--text-secondary)]">{d.label}</span>
                <span className="font-semibold text-amber-700 dark:text-amber-300">{d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Net Payable Footer Band */}
      <div className="mx-5 mb-5 p-4 rounded-xl bg-[var(--color-pasture-50)] dark:bg-[var(--color-pasture-900)]/40 border border-[var(--color-pasture-200)] dark:border-[var(--color-pasture-700)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-[var(--text-secondary)]">{model.netLabel}</div>
          {model.previousPendingSum > 0 && (
            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Current {formatCurrency(model.currentNet)} + Previous Pending {formatCurrency(model.previousPendingSum)}
            </div>
          )}
        </div>
        <div className="text-2xl font-extrabold text-[var(--accent-primary)]">
          {formatCurrency(model.totalPayable)}
        </div>
      </div>
    </div>
  );
}

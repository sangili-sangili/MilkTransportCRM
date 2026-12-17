const nodemailer = require('nodemailer');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');
const { SystemSettings } = require('../models');
const { toNumber } = require('../utils/formatters');

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatInr(value) {
  return `₹${toNumber(value, 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function maskAccountNumber(acc) {
  const s = String(acc || '').trim();
  if (!s) return '—';
  if (s.length <= 4) return s;
  return `••••${s.slice(-4)}`;
}

async function resolveMailContext() {
  const [settings] = await SystemSettings.findOrCreate({
    where: { id: 1 },
    defaults: { id: 1 },
  });

  const host = (settings.smtpHost || env.smtp.host || '').trim();
  const port = Number(settings.smtpPort || env.smtp.port || 587);
  const user = (settings.smtpUser || env.smtp.user || '').trim();
  const pass = (settings.smtpPass || env.smtp.pass || '').trim();
  const fromEmail = (settings.smtpFromEmail || env.smtp.from || user || settings.companyEmail || '').trim();
  const companyName = settings.companyName || 'MilkTransportCRM';

  if (!host || !user || !pass) {
    throw ApiError.badRequest(
      'SMTP email is not configured. Please update SMTP Host, Username & Password in Settings -> Email & Payslip Mail Configuration (or server/.env).'
    );
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  // Extract inline CID attachment if companyLogo is a base64 Data URL so email clients render it cleanly
  const attachments = [];
  let logoSrc = '';
  const rawLogo = String(settings.companyLogo || '').trim();
  const dataUrlMatch = rawLogo.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (dataUrlMatch) {
    const mime = dataUrlMatch[1];
    const ext = mime.split('/')[1]?.replace('svg+xml', 'svg') || 'png';
    attachments.push({
      filename: `company-logo.${ext}`,
      content: Buffer.from(dataUrlMatch[2], 'base64'),
      contentType: mime,
      cid: 'company-logo@mtcrm',
    });
    logoSrc = 'cid:company-logo@mtcrm';
  } else if (/^https?:\/\//i.test(rawLogo)) {
    logoSrc = rawLogo;
  }

  return {
    transporter,
    from: `"${companyName.replace(/"/g, '')}" <${fromEmail || user}>`,
    branding: {
      companyName,
      companyAddress: settings.companyAddress || '',
      companyPhone: settings.companyPhone || '',
      companyEmail: settings.companyEmail || '',
      logoSrc,
    },
    attachments,
  };
}

function wrapPayslipEmail({
  branding,
  docTitle,
  slipCode,
  periodLabel,
  statusLabel,
  recipientRows,
  earningsRows,
  deductionRows,
  netLabel,
  netAmount,
  footerNote,
}) {
  const statusColor =
    statusLabel === 'Paid' ? '#15803d' : statusLabel === 'Pending' ? '#b91c1c' : '#b45309';
  const statusBg =
    statusLabel === 'Paid' ? '#dcfce7' : statusLabel === 'Pending' ? '#fee2e2' : '#fef3c7';

  const logoBlock = branding.logoSrc
    ? `<img src="${escapeHtml(branding.logoSrc)}" alt="${escapeHtml(branding.companyName)}" style="width:52px;height:52px;object-fit:contain;border-radius:10px;background:#ffffff;padding:4px;border:1px solid #d1fae5;" />`
    : `<div style="width:52px;height:52px;border-radius:10px;background:#2D6A4F;color:#ffffff;font-weight:800;font-size:20px;line-height:52px;text-align:center;">${escapeHtml((branding.companyName || 'M')[0].toUpperCase())}</div>`;

  const renderTableRows = (rows, amountColor) =>
    rows
      .map(
        (r) => `
      <tr>
        <td style="padding:8px 12px;border-bottom:1px solid #eef2ef;color:#374151;font-size:13px;">${escapeHtml(r.label)}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #eef2ef;text-align:right;font-weight:600;color:${amountColor};font-size:13px;">${escapeHtml(r.value)}</td>
      </tr>`
      )
      .join('');

  return `
  <div style="background:#f4f7f5;padding:24px 12px;font-family:'Segoe UI',Arial,sans-serif;color:#111827;">
    <div style="max-width:680px;margin:0 auto;background:#ffffff;border:1px solid #dbe4dd;border-radius:16px;overflow:hidden;">
      <!-- Company Brand Header -->
      <div style="background:#184332;color:#ffffff;padding:20px 24px;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td style="vertical-align:middle;width:64px;">${logoBlock}</td>
            <td style="vertical-align:middle;padding-left:10px;">
              <div style="font-size:19px;font-weight:800;letter-spacing:-0.3px;">${escapeHtml(branding.companyName)}</div>
              ${
                branding.companyAddress
                  ? `<div style="font-size:12px;color:#cde4d4;margin-top:2px;">${escapeHtml(branding.companyAddress)}</div>`
                  : ''
              }
              ${
                branding.companyPhone || branding.companyEmail
                  ? `<div style="font-size:11px;color:#9bc59f;margin-top:2px;">${escapeHtml(
                      [branding.companyPhone, branding.companyEmail].filter(Boolean).join(' · ')
                    )}</div>`
                  : ''
              }
            </td>
            <td style="vertical-align:top;text-align:right;">
              <div style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#9bc59f;font-weight:700;">${escapeHtml(docTitle)}</div>
              <div style="font-size:14px;font-weight:700;margin-top:4px;">${escapeHtml(slipCode)}</div>
              <div style="display:inline-block;margin-top:6px;padding:3px 10px;border-radius:999px;background:${statusBg};color:${statusColor};font-size:11px;font-weight:700;">
                ${escapeHtml(statusLabel)}
              </div>
            </td>
          </tr>
        </table>
      </div>

      <!-- Recipient Metadata -->
      <div style="padding:18px 24px;border-bottom:1px solid #e5ebe6;background:#fafcfa;">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;color:#6b7280;margin-bottom:8px;">
          Payslip Period: ${escapeHtml(periodLabel)}
        </div>
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size:13px;">
          ${recipientRows
            .map(
              ([k, v]) => `
            <tr>
              <td style="padding:3px 0;color:#6b7280;width:36%;">${escapeHtml(k)}</td>
              <td style="padding:3px 0;color:#111827;font-weight:600;">${escapeHtml(v)}</td>
            </tr>`
            )
            .join('')}
        </table>
      </div>

      <!-- Earnings & Deductions -->
      <div style="padding:20px 24px;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #e5ebe6;border-radius:10px;overflow:hidden;border-collapse:collapse;">
          <thead>
            <tr style="background:#eef5f0;">
              <th style="padding:10px 12px;text-align:left;font-size:11px;text-transform:uppercase;color:#184332;">Earnings / Supply</th>
              <th style="padding:10px 12px;text-align:right;font-size:11px;text-transform:uppercase;color:#184332;">Amount / Qty</th>
            </tr>
          </thead>
          <tbody>
            ${renderTableRows(earningsRows, '#111827')}
          </tbody>
        </table>

        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #e5ebe6;border-radius:10px;overflow:hidden;border-collapse:collapse;margin-top:14px;">
          <thead>
            <tr style="background:#fef6ee;">
              <th style="padding:10px 12px;text-align:left;font-size:11px;text-transform:uppercase;color:#9a3412;">Deductions</th>
              <th style="padding:10px 12px;text-align:right;font-size:11px;text-transform:uppercase;color:#9a3412;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${renderTableRows(deductionRows, '#b45309')}
          </tbody>
        </table>

        <!-- Net Payable Highlight -->
        <div style="margin-top:16px;padding:14px 18px;border-radius:12px;background:#ecfdf5;border:1px solid #a7f3d0;">
          <table width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td style="font-size:14px;font-weight:700;color:#184332;">${escapeHtml(netLabel)}</td>
              <td style="text-align:right;font-size:20px;font-weight:800;color:#184332;">${escapeHtml(formatInr(netAmount))}</td>
            </tr>
          </table>
        </div>

        ${
          footerNote
            ? `<p style="margin:14px 0 0;font-size:12px;color:#6b7280;">${escapeHtml(footerNote)}</p>`
            : ''
        }
      </div>

      <div style="padding:12px 24px;background:#f9faf9;border-top:1px solid #e5ebe6;font-size:11px;color:#6b7280;text-align:center;">
        This is a computer-generated payslip from ${escapeHtml(branding.companyName)}. No signature required.
      </div>
    </div>
  </div>`;
}

async function sendClientPayslipEmail({ settlement, recipientEmail }) {
  const email = String(recipientEmail || settlement.clientEmail || '').trim();
  if (!email) {
    throw ApiError.badRequest(
      `No email address is registered for farmer/client "${settlement.clientName}" (${settlement.clientCode}).`
    );
  }

  const ctx = await resolveMailContext();
  const totalPayable =
    toNumber(settlement.netPayable, 0) + toNumber(settlement.previousPendingCleared, 0);

  const html = wrapPayslipEmail({
    branding: ctx.branding,
    docTitle: 'Farmer Settlement Payslip',
    slipCode: settlement.id,
    periodLabel: `${settlement.cycleLabel} (${settlement.cycleType === '30_DAY' ? '30-Day' : '15-Day'})`,
    statusLabel: settlement.status,
    recipientRows: [
      ['Farmer / Client Name', `${settlement.clientName} (${settlement.clientCode || '—'})`],
      ['Phone / Village', `${settlement.clientPhone || '—'}${settlement.village ? ` · ${settlement.village}` : ''}`],
      ['Bank Account / IFSC', `${settlement.bankName || '—'} · ${maskAccountNumber(settlement.accountNumber)} (${settlement.ifscCode || '—'})`],
      ['Settlement Status', settlement.status === 'Paid' ? `Paid on ${settlement.paidAt || '—'} · UTR: ${settlement.utrNumber || '—'}` : settlement.status],
    ],
    earningsRows: [
      { label: 'Total Milk Supplied', value: `${toNumber(settlement.totalLiters, 0).toFixed(1)} L` },
      { label: 'Gross Milk Value', value: formatInr(settlement.grossMilkAmount) },
      { label: 'Quality / Transport Bonus', value: `+${formatInr(settlement.transportBonus)}` },
      ...(toNumber(settlement.previousPendingCleared, 0) > 0
        ? [{ label: 'Previous Pending Cycles Cleared', value: `+${formatInr(settlement.previousPendingCleared)}` }]
        : []),
    ],
    deductionRows: [
      { label: 'Cow Food / Feed Deduction', value: `-${formatInr(settlement.feedDeduction)}` },
      { label: 'Cattle Loan EMI', value: `-${formatInr(settlement.loanDeduction)}` },
      { label: 'Cash Advance Recovery', value: `-${formatInr(settlement.advanceDeduction)}` },
    ],
    netLabel: 'Net Settlement Payable',
    netAmount: totalPayable,
    footerNote: `Settlement ID: ${settlement.id} · Generated via ${ctx.branding.companyName}`,
  });

  await ctx.transporter.sendMail({
    from: ctx.from,
    to: email,
    subject: `${ctx.branding.companyName} — Farmer Payslip (${settlement.cycleLabel}) [${settlement.id}]`,
    html,
    attachments: ctx.attachments,
  });

  return { to: email, slipId: settlement.id, partyName: settlement.clientName };
}

async function sendStaffPayslipEmail({ payroll, recipientEmail }) {
  const email = String(recipientEmail || payroll.staffEmail || '').trim();
  if (!email) {
    throw ApiError.badRequest(
      `No email address is registered for staff "${payroll.staffName}" (${payroll.staffId}).`
    );
  }

  const ctx = await resolveMailContext();
  const html = wrapPayslipEmail({
    branding: ctx.branding,
    docTitle: 'Staff Salary Payslip',
    slipCode: payroll.id,
    periodLabel: `${payroll.salaryStartDate} to ${payroll.salaryEndDate}`,
    statusLabel: payroll.status,
    recipientRows: [
      ['Staff Member', `${payroll.staffName} (${payroll.staffId || '—'})`],
      ['Role & Routes', `${payroll.role || 'STAFF'}${payroll.routes?.length ? ` · ${payroll.routes.join(', ')}` : ''}`],
      ['Phone / Email', `${payroll.staffPhone || '—'} · ${email}`],
      ['Bank Account / IFSC', `${payroll.bankName || '—'} · ${maskAccountNumber(payroll.accountNumber)} (${payroll.ifscCode || '—'})`],
      ['Payout Info', payroll.status === 'Paid' ? `Paid on ${payroll.paidAt || '—'} via ${payroll.paymentMode || 'Bank / UPI'}` : payroll.status],
    ],
    earningsRows: [
      { label: 'Base Monthly Salary', value: formatInr(payroll.baseSalary) },
      { label: 'Incentive / Allowance', value: `+${formatInr(payroll.incentiveAmount || 0)}` },
      { label: 'Route Milk Collected (Info)', value: `${toNumber(payroll.collectedLiters, 0).toFixed(0)} L (${formatInr(payroll.collectionAmount)})` },
    ],
    deductionRows: [
      { label: 'Loan EMI Deduction', value: `-${formatInr(payroll.loanDeduction)}` },
      { label: 'Cash Advance Recovery', value: `-${formatInr(payroll.advanceDeduction)}` },
      { label: 'Shortage Deduction', value: `-${formatInr(payroll.shortageDeduction || 0)}` },
    ],
    netLabel: 'Net Monthly Salary Payable',
    netAmount: payroll.netSalary,
    footerNote: `Payroll ID: ${payroll.id} · Month: ${payroll.month}`,
  });

  await ctx.transporter.sendMail({
    from: ctx.from,
    to: email,
    subject: `${ctx.branding.companyName} — Salary Payslip (${payroll.month}) [${payroll.id}]`,
    html,
    attachments: ctx.attachments,
  });

  return { to: email, slipId: payroll.id, partyName: payroll.staffName };
}

async function sendTestEmail(toEmail) {
  const email = String(toEmail || '').trim();
  if (!email) {
    throw ApiError.badRequest('Recipient email is required to send a test email.');
  }
  const ctx = await resolveMailContext();
  await ctx.transporter.sendMail({
    from: ctx.from,
    to: email,
    subject: `${ctx.branding.companyName} — SMTP Email Test Successful`,
    html: `
      <div style="font-family:Arial,sans-serif;padding:20px;background:#f4f7f5;">
        <div style="max-width:520px;margin:0 auto;background:#fff;border:1px solid #dbe4dd;border-radius:12px;padding:20px;">
          <h2 style="margin:0 0 8px;color:#184332;">${escapeHtml(ctx.branding.companyName)}</h2>
          <p style="margin:0;color:#374151;font-size:14px;">
            Your SMTP payslip email settings are configured and working properly.
          </p>
        </div>
      </div>
    `,
  });
  return { sentTo: email };
}

module.exports = {
  resolveMailContext,
  sendClientPayslipEmail,
  sendStaffPayslipEmail,
  sendTestEmail,
};

const { Op } = require('sequelize');
const ApiError = require('../utils/ApiError');
const { generateCode, resolveByIdOrCode } = require('../utils/lookup');
const { toNumber, roundMoney, todayISO, formatMonthLabel } = require('../utils/formatters');
const { recordAudit } = require('./auditService');
const mailService = require('./mailService');
const { serializePayroll } = require('./accountService');
const {
  sequelize,
  ClientSettlement,
  ClientProfile,
  MilkProcurementLog,
  LoanFeedRecord,
  StaffPayroll,
  StaffProfile,
  Route,
  User,
  LedgerTransaction,
} = require('../models');

const STATUS_TO_LABEL = { PENDING: 'Pending', READY: 'Ready', PAID: 'Paid' };

function serializeSettlement(row) {
  return {
    id: row.settlementCode,
    dbId: row.id,
    clientCode: row.client?.clientCode || '',
    clientName: row.client?.user?.name || 'Farmer',
    clientEmail: row.client?.user?.email || '',
    clientPhone: row.client?.user?.phone || '',
    village: row.client?.village || '',
    routeName: row.client?.route?.name || '',
    bankName: row.client?.bankName || '',
    accountNumber: row.client?.accountNumber || '',
    ifscCode: row.client?.ifscCode || '',
    upiId: row.client?.upiId || '',
    cycleType: row.cycleType === 'THIRTY_DAY' ? '30_DAY' : '15_DAY',
    cycleLabel: row.cycleLabel,
    monthKey: row.monthKey,
    monthLabel: row.monthLabel,
    cycleDate: row.cycleEndDate,
    totalLiters: toNumber(row.totalLiters),
    grossMilkAmount: toNumber(row.grossMilkAmount),
    feedDeduction: toNumber(row.feedDeduction),
    loanDeduction: toNumber(row.loanDeduction),
    advanceDeduction: toNumber(row.advanceDeduction),
    transportBonus: toNumber(row.transportBonus),
    previousPendingCleared: toNumber(row.previousPendingCleared),
    netPayable: toNumber(row.netPayable),
    status: STATUS_TO_LABEL[row.status] || row.status,
    paidAt: row.paidAt || null,
    utrNumber: row.utrNumber || null,
  };
}

async function listSettlements(filters = {}) {
  const where = {};
  if (filters.status && filters.status !== 'All') {
    where.status = String(filters.status).toUpperCase();
  }
  if (filters.month) {
    where.monthKey = filters.month;
  }

  const rows = await ClientSettlement.findAll({
    where,
    include: [
      {
        model: ClientProfile,
        as: 'client',
        include: [
          { model: User, as: 'user', attributes: ['name', 'email', 'phone'] },
          { model: Route, as: 'route', attributes: ['name'] },
        ],
      },
    ],
    order: [['cycleEndDate', 'DESC'], ['id', 'DESC']],
  });

  let serialized = rows.map(serializeSettlement);
  if (filters.clientName && filters.clientName !== 'All') {
    const q = String(filters.clientName).toLowerCase();
    serialized = serialized.filter((s) => s.clientName.toLowerCase().includes(q));
  }
  return serialized;
}

async function markPaid(
  idOrCode,
  { utrNumber, settledPendingIds = [], feedDeduction, loanDeduction, advanceDeduction },
  userId
) {
  const paidDate = todayISO();
  const utr = String(utrNumber || '').trim() || generateCode('UTR');

  return sequelize.transaction(async (transaction) => {
    const primary = await resolveByIdOrCode(ClientSettlement, idOrCode, 'settlementCode', {
      include: [{ model: ClientProfile, as: 'client', include: [{ model: User, as: 'user' }] }],
      transaction,
    });

    if (primary.status === 'PAID') {
      throw ApiError.conflict(`Settlement ${primary.settlementCode} is already paid`);
    }

    const nextFeedDed =
      feedDeduction != null ? Math.max(0, roundMoney(feedDeduction)) : toNumber(primary.feedDeduction);
    const nextLoanDed =
      loanDeduction != null ? Math.max(0, roundMoney(loanDeduction)) : toNumber(primary.loanDeduction);
    const nextAdvDed =
      advanceDeduction != null ? Math.max(0, roundMoney(advanceDeduction)) : toNumber(primary.advanceDeduction);
    const nextNetPayable = roundMoney(
      Math.max(
        0,
        toNumber(primary.grossMilkAmount) +
          toNumber(primary.transportBonus) -
          nextFeedDed -
          nextLoanDed -
          nextAdvDed
      )
    );

    let previousPendingCleared = 0;
    const clearedCodes = [];

    if (Array.isArray(settledPendingIds) && settledPendingIds.length > 0) {
      const pendingRows = await ClientSettlement.findAll({
        where: {
          clientId: primary.clientId,
          status: { [Op.ne]: 'PAID' },
          id: { [Op.ne]: primary.id },
          [Op.or]: [
            { settlementCode: { [Op.in]: settledPendingIds.map(String) } },
            {
              id: {
                [Op.in]: settledPendingIds
                  .filter((val) => /^\d+$/.test(String(val)))
                  .map(Number),
              },
            },
          ],
        },
        transaction,
      });

      for (const pending of pendingRows) {
        previousPendingCleared = roundMoney(previousPendingCleared + toNumber(pending.netPayable));
        clearedCodes.push(pending.settlementCode);
        await pending.update(
          {
            status: 'PAID',
            paymentMode: 'BANK_UPI',
            paidAt: paidDate,
            utrNumber: utr,
            paidWithSettlementId: primary.id,
          },
          { transaction }
        );
      }
    }

    const totalCombinedPayable = roundMoney(nextNetPayable + previousPendingCleared);

    await primary.update(
      {
        feedDeduction: nextFeedDed,
        loanDeduction: nextLoanDed,
        advanceDeduction: nextAdvDed,
        netPayable: nextNetPayable,
        status: 'PAID',
        paymentMode: 'BANK_UPI',
        paidAt: paidDate,
        utrNumber: utr,
        previousPendingCleared,
      },
      { transaction }
    );

    const clientName = primary.client?.user?.name || primary.client?.clientCode || 'Client';
    await LedgerTransaction.create(
      {
        txnCode: generateCode('TXN'),
        txnDate: paidDate,
        accountName: 'HDFC Operating A/c',
        paymentMode: 'BANK_UPI',
        category: 'Client Payout',
        sourceModule: 'Client Payout',
        description: clearedCodes.length
          ? `Settlement Paid — ${clientName} (${primary.cycleLabel} + ${clearedCodes.length} pending)`
          : `Settlement Paid — ${clientName} (${primary.cycleLabel})`,
        type: 'DEBIT',
        amount: totalCombinedPayable,
        status: 'CLEARED',
        referenceType: 'SETTLEMENT',
        referenceId: primary.id,
        createdByUserId: userId,
      },
      { transaction }
    );

    await recordAudit({
      entityType: 'ClientSettlement',
      entityId: primary.settlementCode,
      action: 'PAY',
      editedByUserId: userId,
      oldValue: { status: 'READY' },
      newValue: { status: 'PAID', utrNumber: utr, totalCombinedPayable, clearedCodes },
      transaction,
    });

    return {
      id: primary.settlementCode,
      status: 'Paid',
      paidAt: paidDate,
      utrNumber: utr,
      settledPendingIds: clearedCodes,
      totalPaid: totalCombinedPayable,
    };
  });
}

function getDefaultCycleRange(cycleType = '15_DAY') {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  const monthKey = `${y}-${String(m + 1).padStart(2, '0')}`;
  if (cycleType === '30_DAY') {
    const endDay = new Date(y, m + 1, 0).getDate();
    return {
      cycleType: '30_DAY',
      startDate: `${monthKey}-01`,
      endDate: `${monthKey}-${String(endDay).padStart(2, '0')}`,
      cycleLabel: `${formatMonthLabel(monthKey)} (Full Month)`,
    };
  }
  if (d <= 15) {
    return {
      cycleType: '15_DAY',
      startDate: `${monthKey}-01`,
      endDate: `${monthKey}-15`,
      cycleLabel: `01–15 ${formatMonthLabel(monthKey)}`,
    };
  }
  const endDay = new Date(y, m + 1, 0).getDate();
  return {
    cycleType: '15_DAY',
    startDate: `${monthKey}-16`,
    endDate: `${monthKey}-${String(endDay).padStart(2, '0')}`,
    cycleLabel: `16–${endDay} ${formatMonthLabel(monthKey)}`,
  };
}

async function generateSettlements({ cycleType = '15_DAY', startDate, endDate, cycleLabel } = {}, userId) {
  const defaults = getDefaultCycleRange(cycleType);
  const resolvedStart = startDate || defaults.startDate;
  const resolvedEnd = endDate || defaults.endDate;
  const monthKey = resolvedEnd.slice(0, 7);
  const monthLabel = formatMonthLabel(monthKey);
  const resolvedLabel = cycleLabel || defaults.cycleLabel;
  const dbCycleType = cycleType === '30_DAY' || cycleType === 'THIRTY_DAY' ? 'THIRTY_DAY' : 'FIFTEEN_DAY';

  const [clients, procLogs, activeRecoveries] = await Promise.all([
    ClientProfile.findAll({
      where: { cycleType: dbCycleType },
      include: [{ model: User, as: 'user', where: { status: 'ACTIVE' } }],
    }),
    MilkProcurementLog.findAll({
      where: { logDate: { [Op.between]: [resolvedStart, resolvedEnd] } },
    }),
    LoanFeedRecord.findAll({
      where: {
        partyType: 'CLIENT',
        status: { [Op.in]: ['ACTIVE', 'PARTIAL'] },
        settlementMode: 'CYCLE_DEDUCTION',
      },
    }),
  ]);

  let generatedCount = 0;

  await sequelize.transaction(async (transaction) => {
    for (const client of clients) {
      const existing = await ClientSettlement.findOne({
        where: {
          clientId: client.id,
          cycleStartDate: resolvedStart,
          cycleEndDate: resolvedEnd,
        },
        transaction,
      });

      if (existing && existing.status === 'PAID') continue;

      const clientLogs = procLogs.filter((l) => l.clientId === client.id);
      const totalLiters = roundMoney(clientLogs.reduce((s, l) => s + toNumber(l.totalLiters), 0));
      const grossMilkAmount = roundMoney(clientLogs.reduce((s, l) => s + toNumber(l.totalAmount), 0));

      const clientRecs = activeRecoveries.filter((r) => r.clientId === client.id);
      const scheduledAmt = (cat) =>
        roundMoney(
          clientRecs
            .filter((r) => r.category === cat)
            .reduce((s, r) => s + Math.min(toNumber(r.pendingBalance), toNumber(r.cycleDeductionAmount)), 0)
        );

      // Deduction priority: Loan EMI -> Cow Food -> Cash Advance
      let remainingGross = grossMilkAmount;
      const loanDeduction = Math.min(remainingGross, scheduledAmt('LOAN'));
      remainingGross = roundMoney(remainingGross - loanDeduction);
      const feedDeduction = Math.min(remainingGross, scheduledAmt('COW_FOOD'));
      remainingGross = roundMoney(remainingGross - feedDeduction);
      const advanceDeduction = Math.min(remainingGross, scheduledAmt('ADVANCE'));
      const netPayable = roundMoney(
        Math.max(0, grossMilkAmount - loanDeduction - feedDeduction - advanceDeduction)
      );

      const values = {
        cycleType: dbCycleType,
        cycleLabel: resolvedLabel,
        monthKey,
        monthLabel,
        cycleStartDate: resolvedStart,
        cycleEndDate: resolvedEnd,
        totalLiters,
        grossMilkAmount,
        feedDeduction,
        loanDeduction,
        advanceDeduction,
        transportBonus: 0,
        netPayable,
        status: totalLiters > 0 ? 'READY' : 'PENDING',
      };

      if (existing) {
        await existing.update(values, { transaction });
      } else {
        await ClientSettlement.create(
          {
            settlementCode: `PAY-${monthKey.replace('-', '')}-${client.clientCode}-${resolvedStart.slice(-2)}`,
            clientId: client.id,
            ...values,
          },
          { transaction }
        );
      }
      generatedCount += 1;
    }

    await recordAudit({
      entityType: 'ClientSettlement',
      entityId: `${monthKey}:${resolvedStart}..${resolvedEnd}`,
      action: 'GENERATE_BATCH',
      editedByUserId: userId,
      newValue: { cycleType: dbCycleType, generatedCount },
      transaction,
    });
  });

  return { generatedCount, cycleLabel: resolvedLabel, startDate: resolvedStart, endDate: resolvedEnd };
}

async function sendClientPayslipMail(idOrCode, { email } = {}, userId) {
  const row = await resolveByIdOrCode(ClientSettlement, idOrCode, 'settlementCode', {
    include: [
      {
        model: ClientProfile,
        as: 'client',
        include: [
          { model: User, as: 'user', attributes: ['name', 'email', 'phone'] },
          { model: Route, as: 'route', attributes: ['name'] },
        ],
      },
    ],
  });

  const serialized = serializeSettlement(row);
  const res = await mailService.sendClientPayslipEmail({
    settlement: serialized,
    recipientEmail: email,
  });

  await recordAudit({
    entityType: 'ClientSettlement',
    entityId: serialized.id,
    action: 'SEND_MAIL',
    editedByUserId: userId,
    newValue: { sentTo: res.to },
  });

  return res;
}

async function sendStaffPayslipMail(idOrCode, { email } = {}, userId) {
  const row = await resolveByIdOrCode(StaffPayroll, idOrCode, 'payrollCode', {
    include: [
      {
        model: StaffProfile,
        as: 'staff',
        include: [
          { model: User, as: 'user', attributes: ['name', 'role', 'email', 'phone'] },
          { model: Route, as: 'routes', through: { attributes: [] } },
        ],
      },
    ],
  });

  const serialized = serializePayroll(row);
  const res = await mailService.sendStaffPayslipEmail({
    payroll: serialized,
    recipientEmail: email,
  });

  await recordAudit({
    entityType: 'StaffPayroll',
    entityId: serialized.id,
    action: 'SEND_MAIL',
    editedByUserId: userId,
    newValue: { sentTo: res.to },
  });

  return res;
}

async function sendBulkPayslipMails(
  { scope = 'ALL', settlementIds = null, payrollIds = null, month = null } = {},
  userId
) {
  // Validate SMTP config up front so we fail fast instead of failing per recipient
  await mailService.resolveMailContext();

  const normalizedScope = String(scope || 'ALL').toUpperCase();
  const includeClients = normalizedScope === 'ALL' || normalizedScope === 'CLIENT';
  const includeStaff = normalizedScope === 'ALL' || normalizedScope === 'STAFF';

  const sent = [];
  const skippedNoEmail = [];
  const failed = [];

  if (includeClients) {
    const where = {};
    if (month) where.monthKey = month;
    if (Array.isArray(settlementIds) && settlementIds.length > 0) {
      where.settlementCode = { [Op.in]: settlementIds.map(String) };
    }
    const clientRows = await ClientSettlement.findAll({
      where,
      include: [
        {
          model: ClientProfile,
          as: 'client',
          include: [
            { model: User, as: 'user', attributes: ['name', 'email', 'phone'] },
            { model: Route, as: 'route', attributes: ['name'] },
          ],
        },
      ],
      order: [['cycleEndDate', 'DESC'], ['id', 'DESC']],
    });

    for (const row of clientRows) {
      const s = serializeSettlement(row);
      if (!s.clientEmail) {
        skippedNoEmail.push({ id: s.id, name: s.clientName, partyType: 'Client' });
        continue;
      }
      try {
        await mailService.sendClientPayslipEmail({ settlement: s });
        sent.push({ id: s.id, name: s.clientName, to: s.clientEmail, partyType: 'Client' });
      } catch (err) {
        failed.push({ id: s.id, name: s.clientName, to: s.clientEmail, partyType: 'Client', error: err.message });
      }
    }
  }

  if (includeStaff) {
    const where = {};
    if (month) where.monthKey = month;
    if (Array.isArray(payrollIds) && payrollIds.length > 0) {
      where.payrollCode = { [Op.in]: payrollIds.map(String) };
    }
    const staffRows = await StaffPayroll.findAll({
      where,
      include: [
        {
          model: StaffProfile,
          as: 'staff',
          include: [
            { model: User, as: 'user', attributes: ['name', 'role', 'email', 'phone'] },
            { model: Route, as: 'routes', through: { attributes: [] } },
          ],
        },
      ],
      order: [['monthKey', 'DESC'], ['id', 'ASC']],
    });

    for (const row of staffRows) {
      const p = serializePayroll(row);
      if (!p.staffEmail) {
        skippedNoEmail.push({ id: p.id, name: p.staffName, partyType: 'Staff' });
        continue;
      }
      try {
        await mailService.sendStaffPayslipEmail({ payroll: p });
        sent.push({ id: p.id, name: p.staffName, to: p.staffEmail, partyType: 'Staff' });
      } catch (err) {
        failed.push({ id: p.id, name: p.staffName, to: p.staffEmail, partyType: 'Staff', error: err.message });
      }
    }
  }

  await recordAudit({
    entityType: 'PayslipMailBatch',
    entityId: normalizedScope,
    action: 'SEND_BULK_MAIL',
    editedByUserId: userId,
    newValue: {
      scope: normalizedScope,
      sentCount: sent.length,
      skippedCount: skippedNoEmail.length,
      failedCount: failed.length,
    },
  });

  return {
    scope: normalizedScope,
    sentCount: sent.length,
    skippedCount: skippedNoEmail.length,
    failedCount: failed.length,
    sent,
    skippedNoEmail,
    failed,
  };
}

module.exports = {
  listSettlements,
  markPaid,
  generateSettlements,
  sendClientPayslipMail,
  sendStaffPayslipMail,
  sendBulkPayslipMails,
};

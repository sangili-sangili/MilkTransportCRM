const { Op } = require('sequelize');
const ApiError = require('../utils/ApiError');
const { generateCode, resolveByIdOrCode, resolveClient } = require('../utils/lookup');
const { toNumber, roundMoney, todayISO } = require('../utils/formatters');
const { recordAudit } = require('./auditService');
const {
  sequelize,
  LedgerTransaction,
  FeedCatalogItem,
  FeedDealer,
  FeedDisbursement,
  StaffPayroll,
  StaffProfile,
  MilkProcurementLog,
  ClientProfile,
  Route,
  User,
  LoanFeedRecord,
} = require('../models');

const PAYMENT_MODE_TO_LABEL = {
  CREDIT: 'Cycle Deduction',
  BANK_UPI: 'Bank / UPI',
  HAND_CASH: 'Hand Cash',
  ADJUSTMENT: 'Adjustment',
};

const LABEL_TO_PAYMENT_MODE = {
  'hand cash': 'HAND_CASH',
  hand_cash: 'HAND_CASH',
  'bank / upi': 'BANK_UPI',
  bank_upi: 'BANK_UPI',
  adjustment: 'ADJUSTMENT',
  credit: 'CREDIT',
};

function normalizePaymentMode(mode, fallback = 'BANK_UPI') {
  if (!mode) return fallback;
  return LABEL_TO_PAYMENT_MODE[String(mode).toLowerCase()] || fallback;
}

function serializeLedger(txn) {
  return {
    id: txn.txnCode,
    dbId: txn.id,
    date: txn.txnDate,
    account: txn.accountName,
    paymentMode: PAYMENT_MODE_TO_LABEL[txn.paymentMode] || txn.paymentMode,
    category: txn.category,
    sourceModule: txn.sourceModule,
    description: txn.description,
    type: txn.type,
    amount: toNumber(txn.amount),
    status: txn.status === 'CLEARED' ? 'Cleared' : 'Pending',
  };
}

function serializePayroll(row) {
  return {
    id: row.payrollCode,
    dbId: row.id,
    staffId: row.staff?.staffCode || '',
    staffName: row.staff?.user?.name || 'Staff',
    staffEmail: row.staff?.user?.email || '',
    staffPhone: row.staff?.user?.phone || '',
    role: row.staff?.user?.role || 'STAFF',
    routes: (row.staff?.routes || []).map((r) => r.name),
    collectedLiters: toNumber(row.collectedLiters),
    collectionAmount: toNumber(row.collectionAmount),
    baseSalary: toNumber(row.baseSalary),
    incentiveAmount: toNumber(row.incentiveAmount),
    loanDeduction: toNumber(row.loanDeduction),
    advanceDeduction: toNumber(row.advanceDeduction),
    shortageDeduction: toNumber(row.shortageDeduction),
    netSalary: toNumber(row.netSalary),
    month: row.monthKey,
    salaryStartDate: row.salaryStartDate,
    salaryEndDate: row.salaryEndDate,
    status: row.status === 'PAID' ? 'Paid' : row.status === 'READY' ? 'Ready' : 'Pending',
    paidAt: row.paidAt || null,
    paymentMode: row.paymentMode ? PAYMENT_MODE_TO_LABEL[row.paymentMode] : null,
    utrNumber: row.utrNumber || null,
    bankName: row.staff?.bankName || '',
    accountNumber: row.staff?.accountNumber || '',
    ifscCode: row.staff?.ifscCode || '',
    upiId: row.staff?.upiId || '',
  };
}

function serializeLoanFeed(row) {
  const partyName =
    row.partyType === 'STAFF'
      ? row.staff?.user?.name || 'Staff'
      : row.client?.user?.name || 'Client';

  const categoryLabels = {
    COW_FOOD: 'Cow Food',
    LOAN: 'Loan',
    ADVANCE: 'Advance',
    STAFF_LOAN: 'Staff Loan',
    STAFF_ADVANCE: 'Staff Advance',
  };

  return {
    id: row.recordCode,
    dbId: row.id,
    date: row.issueDate,
    partyType: row.partyType === 'STAFF' ? 'Staff' : 'Client',
    partyName,
    dealerName: row.dealer?.dealerName || 'In-House Finance',
    category: categoryLabels[row.category] || row.category,
    itemDetail: row.itemDetail,
    packetCount: row.packetCount,
    unitPrice: toNumber(row.unitPrice),
    totalAmount: toNumber(row.totalAmount),
    cycleDeductionAmount: toNumber(row.cycleDeductionAmount),
    recoveredAmount: toNumber(row.recoveredAmount),
    pendingBalance: toNumber(row.pendingBalance),
    settlementMode:
      row.settlementMode === 'SALARY_DEDUCTION'
        ? 'Salary Deduction'
        : row.settlementMode === 'DIRECT_CASH'
          ? 'Hand Cash'
          : 'Cycle Deduction',
    status: row.status === 'CLOSED' ? 'Settled' : row.status === 'PARTIAL' ? 'Partial' : 'Active',
  };
}

async function getLedger() {
  const rows = await LedgerTransaction.findAll({
    order: [['txnDate', 'DESC'], ['id', 'DESC']],
  });
  return rows.map(serializeLedger);
}

async function addLedgerEntry(payload, createdByUserId) {
  const amount = toNumber(payload.amount, 0);
  if (amount <= 0) throw ApiError.badRequest('Transaction amount must be positive');

  const paymentMode = normalizePaymentMode(payload.paymentMode, 'BANK_UPI');
  const created = await LedgerTransaction.create({
    txnCode: generateCode('TXN'),
    txnDate: payload.date || todayISO(),
    accountName:
      payload.account ||
      (paymentMode === 'HAND_CASH' ? 'Petty Cashbook' : 'HDFC Operating A/c'),
    paymentMode,
    category: payload.category || 'Operations',
    sourceModule: payload.sourceModule || payload.category || 'Operations',
    description: payload.description || 'Manual Ledger Entry',
    type: payload.type === 'DEBIT' ? 'DEBIT' : 'CREDIT',
    amount,
    status: 'CLEARED',
    createdByUserId,
  });

  return serializeLedger(created);
}

async function getFeedInventory() {
  const items = await FeedCatalogItem.findAll({
    where: { isActive: true },
    include: [{ model: FeedDealer, as: 'dealer', attributes: ['dealerName', 'dealerCode'] }],
    order: [['id', 'ASC']],
  });
  return items.map((item) => ({
    id: item.itemCode || `TPF-${item.id}`,
    dbId: item.id,
    name: item.name,
    sku: item.sku || item.itemCode,
    dealerName: item.dealer?.dealerName || '',
    unitCost: toNumber(item.ratePerBag),
    sellingPrice: toNumber(item.ratePerBag),
  }));
}

async function getRecentFeedDisbursed() {
  const rows = await FeedDisbursement.findAll({
    include: [
      { model: ClientProfile, as: 'client', include: [{ model: User, as: 'user', attributes: ['name'] }] },
      { model: FeedDealer, as: 'dealer', attributes: ['dealerName'] },
      { model: FeedCatalogItem, as: 'feedItem', attributes: ['name'] },
      { model: Route, as: 'route', attributes: ['name'] },
    ],
    order: [['disburseDate', 'DESC'], ['id', 'DESC']],
  });

  return rows.map((row) => ({
    id: `FD-DIS-${row.id}`,
    clientName: row.client?.user?.name || 'Client',
    dealerName: row.dealer?.dealerName || '',
    route: row.route?.name || 'Assigned Route',
    feedName: row.feedItem?.name || '',
    bags: row.bags,
    unitPrice: toNumber(row.unitPrice),
    totalAmount: toNumber(row.totalAmount),
    date: row.disburseDate,
    note: row.note || '',
  }));
}

async function getStaffPayroll() {
  const rows = await StaffPayroll.findAll({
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
  return rows.map(serializePayroll);
}

async function payStaffSalary(
  idOrCode,
  { paymentMode = 'Bank / UPI', loanDeduction = null, advanceDeduction = null },
  userId
) {
  const today = todayISO();
  const normalizedMode = normalizePaymentMode(paymentMode, 'BANK_UPI');

  return sequelize.transaction(async (transaction) => {
    const payroll = await resolveByIdOrCode(StaffPayroll, idOrCode, 'payrollCode', {
      include: [{ model: StaffProfile, as: 'staff', include: [{ model: User, as: 'user' }] }],
      transaction,
    });

    if (payroll.status === 'PAID') {
      throw ApiError.conflict(`Payroll ${payroll.payrollCode} has already been paid`);
    }

    const loanDed =
      loanDeduction !== null && loanDeduction !== undefined
        ? Math.max(0, toNumber(loanDeduction))
        : toNumber(payroll.loanDeduction);
    const advDed =
      advanceDeduction !== null && advanceDeduction !== undefined
        ? Math.max(0, toNumber(advanceDeduction))
        : toNumber(payroll.advanceDeduction);
    const netSalary = roundMoney(Math.max(0, toNumber(payroll.baseSalary) - loanDed - advDed));

    await payroll.update(
      {
        loanDeduction: loanDed,
        advanceDeduction: advDed,
        netSalary,
        status: 'PAID',
        paymentMode: normalizedMode,
        paidAt: today,
      },
      { transaction }
    );

    const staffName = payroll.staff?.user?.name || payroll.staff?.staffCode || 'Staff';
    await LedgerTransaction.create(
      {
        txnCode: generateCode('TXN'),
        txnDate: today,
        accountName: normalizedMode === 'HAND_CASH' ? 'Petty Cashbook' : 'HDFC Operating A/c',
        paymentMode: normalizedMode,
        category: 'Staff Salary',
        sourceModule: 'Staff Salary',
        description: `Salary Paid — ${staffName} (${payroll.monthKey}, Deducted ₹${roundMoney(loanDed + advDed)})`,
        type: 'DEBIT',
        amount: netSalary,
        status: 'CLEARED',
        referenceType: 'PAYROLL',
        referenceId: payroll.id,
        createdByUserId: userId,
      },
      { transaction }
    );

    await recordAudit({
      entityType: 'StaffPayroll',
      entityId: payroll.payrollCode,
      action: 'PAY',
      editedByUserId: userId,
      oldValue: { status: 'READY' },
      newValue: { status: 'PAID', loanDed, advDed, netSalary },
      transaction,
    });

    return {
      id: payroll.payrollCode,
      status: 'Paid',
      paidAt: today,
      paymentMode: PAYMENT_MODE_TO_LABEL[normalizedMode],
      netSalary,
    };
  });
}

async function getLoanFeedAccounts() {
  const rows = await LoanFeedRecord.findAll({
    include: [
      { model: ClientProfile, as: 'client', include: [{ model: User, as: 'user', attributes: ['name'] }] },
      { model: StaffProfile, as: 'staff', include: [{ model: User, as: 'user', attributes: ['name'] }] },
      { model: FeedDealer, as: 'dealer', attributes: ['dealerName'] },
    ],
    order: [['issueDate', 'DESC'], ['id', 'DESC']],
  });
  return rows.map(serializeLoanFeed);
}

async function updateCycleDeduction(idOrCode, cycleDeductionAmount, userId) {
  const nextVal = Math.max(0, roundMoney(cycleDeductionAmount));
  const record = await resolveByIdOrCode(LoanFeedRecord, idOrCode, 'recordCode');
  const oldVal = toNumber(record.cycleDeductionAmount);

  await sequelize.transaction(async (transaction) => {
    await record.update({ cycleDeductionAmount: nextVal }, { transaction });
    await recordAudit({
      entityType: 'LoanFeedRecord',
      entityId: record.recordCode,
      action: 'UPDATE',
      editedByUserId: userId,
      oldValue: { cycleDeductionAmount: oldVal },
      newValue: { cycleDeductionAmount: nextVal },
      transaction,
    });
  });

  return { id: record.recordCode, cycleDeductionAmount: nextVal };
}

async function recordRecovery(idOrCode, { amount, paymentMode = 'Hand Cash' }, userId) {
  const recoverAmt = toNumber(amount, 0);
  if (recoverAmt <= 0) throw ApiError.badRequest('Recovery amount must be positive');

  const normalizedMode = normalizePaymentMode(paymentMode, 'HAND_CASH');
  const today = todayISO();

  return sequelize.transaction(async (transaction) => {
    const record = await resolveByIdOrCode(LoanFeedRecord, idOrCode, 'recordCode', {
      include: [
        { model: ClientProfile, as: 'client', include: [{ model: User, as: 'user' }] },
        { model: StaffProfile, as: 'staff', include: [{ model: User, as: 'user' }] },
      ],
      transaction,
    });

    const nextRecovered = roundMoney(toNumber(record.recoveredAmount) + recoverAmt);
    const nextPending = roundMoney(Math.max(0, toNumber(record.totalAmount) - nextRecovered));
    const nextStatus = nextPending === 0 ? 'CLOSED' : 'PARTIAL';

    await record.update(
      {
        recoveredAmount: nextRecovered,
        pendingBalance: nextPending,
        status: nextStatus,
      },
      { transaction }
    );

    const partyName =
      record.partyType === 'STAFF'
        ? record.staff?.user?.name || 'Staff'
        : record.client?.user?.name || 'Client';

    await LedgerTransaction.create(
      {
        txnCode: generateCode('TXN'),
        txnDate: today,
        accountName: normalizedMode === 'HAND_CASH' ? 'Petty Cashbook' : 'HDFC Operating A/c',
        paymentMode: normalizedMode,
        category: 'Feed & Loan Recovery',
        sourceModule: 'Recovery',
        description: `${record.category} Recovery — ${partyName}`,
        type: 'CREDIT',
        amount: recoverAmt,
        status: 'CLEARED',
        referenceType: 'LOAN_FEED',
        referenceId: record.id,
        createdByUserId: userId,
      },
      { transaction }
    );

    return {
      id: record.recordCode,
      recoveredAmount: nextRecovered,
      pendingBalance: nextPending,
      status: nextStatus === 'CLOSED' ? 'Settled' : 'Partial',
    };
  });
}

async function recordThirdPartyCowFoodPurchase(payload, userId) {
  const today = payload.date || todayISO();
  const packets = Math.max(1, Number(payload.packetCount || 1));

  const client = await resolveClient({ ClientProfile, User }, payload);
  const dealer = await FeedDealer.findOne({
    where: { dealerName: payload.dealerName },
  });
  if (!dealer) throw ApiError.notFound(`Feed dealer "${payload.dealerName}" not found`);

  const feedItem = await FeedCatalogItem.findOne({
    where: { dealerId: dealer.id, name: payload.feedName },
  });
  if (!feedItem) throw ApiError.notFound(`Feed item "${payload.feedName}" not found under ${dealer.dealerName}`);

  const unitPrice = toNumber(payload.unitPrice, toNumber(feedItem.ratePerBag));
  const totalAmount = roundMoney(packets * unitPrice);
  const isCash = String(payload.paymentMode || '').toLowerCase() === 'hand cash';
  const cycleDed = roundMoney(
    isCash ? totalAmount : payload.cycleDeductionAmount ?? totalAmount
  );

  return sequelize.transaction(async (transaction) => {
    await FeedDisbursement.create(
      {
        disburseDate: today,
        clientId: client.id,
        dealerId: dealer.id,
        feedItemId: feedItem.id,
        routeId: client.routeId || null,
        bags: packets,
        unitPrice,
        totalAmount,
        note: isCash ? 'Paid by Hand Cash' : `Deduct ₹${cycleDed}/cycle`,
      },
      { transaction }
    );

    const loanRecord = await LoanFeedRecord.create(
      {
        recordCode: generateCode('LF'),
        issueDate: today,
        partyType: 'CLIENT',
        clientId: client.id,
        dealerId: dealer.id,
        feedItemId: feedItem.id,
        category: 'COW_FOOD',
        itemDetail: `${packets} Bags × ${feedItem.name} from ${dealer.dealerName}`,
        packetCount: packets,
        unitPrice,
        totalAmount,
        cycleDeductionAmount: cycleDed,
        recoveredAmount: isCash ? totalAmount : 0,
        pendingBalance: isCash ? 0 : totalAmount,
        settlementMode: isCash ? 'DIRECT_CASH' : 'CYCLE_DEDUCTION',
        status: isCash ? 'CLOSED' : 'ACTIVE',
      },
      { transaction }
    );

    await LedgerTransaction.create(
      {
        txnCode: generateCode('TXN'),
        txnDate: today,
        accountName: isCash ? 'Petty Cashbook' : dealer.dealerName,
        paymentMode: isCash ? 'HAND_CASH' : 'ADJUSTMENT',
        category: isCash ? 'Feed Sale (Hand Cash)' : 'Cow Food Credit Issue',
        sourceModule: 'Cow Food',
        description: `${client.user?.name || client.clientCode} bought ${packets} ${feedItem.name} from ${dealer.dealerName}`,
        type: isCash ? 'CREDIT' : 'DEBIT',
        amount: totalAmount,
        status: 'CLEARED',
        referenceType: 'LOAN_FEED',
        referenceId: loanRecord.id,
        createdByUserId: userId,
      },
      { transaction }
    );

    return {
      id: loanRecord.recordCode,
      clientName: client.user?.name || client.clientCode,
      dealerName: dealer.dealerName,
      feedName: feedItem.name,
      packets,
      totalAmount,
      cycleDeductionAmount: cycleDed,
    };
  });
}

async function generateStaffPayroll({ monthKey } = {}, userId) {
  const targetMonth = String(monthKey || todayISO().slice(0, 7));
  const [yStr, mStr] = targetMonth.split('-');
  const year = Number(yStr);
  const monthIdx = Number(mStr) - 1;
  if (!year || monthIdx < 0 || monthIdx > 11) {
    throw ApiError.badRequest('monthKey must be in YYYY-MM format');
  }

  const endDay = new Date(year, monthIdx + 1, 0).getDate();
  const salaryStartDate = `${targetMonth}-01`;
  const salaryEndDate = `${targetMonth}-${String(endDay).padStart(2, '0')}`;

  const [staffList, procLogs, staffRecoveries] = await Promise.all([
    StaffProfile.findAll({
      include: [
        { model: User, as: 'user', where: { status: { [Op.ne]: 'INACTIVE' } } },
        { model: Route, as: 'routes', through: { attributes: [] } },
      ],
    }),
    MilkProcurementLog.findAll({
      where: { logDate: { [Op.between]: [salaryStartDate, salaryEndDate] } },
    }),
    LoanFeedRecord.findAll({
      where: {
        partyType: 'STAFF',
        status: { [Op.in]: ['ACTIVE', 'PARTIAL'] },
      },
    }),
  ]);

  let generatedCount = 0;

  await sequelize.transaction(async (transaction) => {
    for (const staff of staffList) {
      const existing = await StaffPayroll.findOne({
        where: { staffId: staff.id, monthKey: targetMonth },
        transaction,
      });
      if (existing && existing.status === 'PAID') continue;

      const staffRouteIds = new Set((staff.routes || []).map((r) => r.id));
      const matchedLogs = procLogs.filter(
        (l) => l.staffId === staff.id || (!l.staffId && staffRouteIds.has(l.routeId))
      );

      const collectedLiters = roundMoney(matchedLogs.reduce((s, l) => s + toNumber(l.totalLiters), 0));
      const collectionAmount = roundMoney(matchedLogs.reduce((s, l) => s + toNumber(l.totalAmount), 0));
      const baseSalary = toNumber(staff.baseSalary, 0);

      const myRecs = staffRecoveries.filter((r) => r.staffId === staff.id);
      const loanDeduction = roundMoney(
        myRecs
          .filter((r) => r.category === 'STAFF_LOAN')
          .reduce((s, r) => s + Math.min(toNumber(r.pendingBalance), toNumber(r.cycleDeductionAmount)), 0)
      );
      const advanceDeduction = roundMoney(
        myRecs
          .filter((r) => r.category === 'STAFF_ADVANCE')
          .reduce((s, r) => s + Math.min(toNumber(r.pendingBalance), toNumber(r.cycleDeductionAmount)), 0)
      );
      const netSalary = roundMoney(Math.max(0, baseSalary - loanDeduction - advanceDeduction));

      const values = {
        salaryStartDate,
        salaryEndDate,
        collectedLiters,
        collectionAmount,
        baseSalary,
        loanDeduction,
        advanceDeduction,
        netSalary,
        status: 'READY',
      };

      if (existing) {
        await existing.update(values, { transaction });
      } else {
        await StaffPayroll.create(
          {
            payrollCode: `SP-${targetMonth.replace('-', '')}-${staff.staffCode}`,
            staffId: staff.id,
            monthKey: targetMonth,
            ...values,
          },
          { transaction }
        );
      }
      generatedCount += 1;
    }

    await recordAudit({
      entityType: 'StaffPayroll',
      entityId: targetMonth,
      action: 'GENERATE_BATCH',
      editedByUserId: userId,
      newValue: { monthKey: targetMonth, generatedCount },
      transaction,
    });
  });

  return { monthKey: targetMonth, salaryStartDate, salaryEndDate, generatedCount };
}

module.exports = {
  getLedger,
  addLedgerEntry,
  getFeedInventory,
  getRecentFeedDisbursed,
  getStaffPayroll,
  serializePayroll,
  generateStaffPayroll,
  payStaffSalary,
  getLoanFeedAccounts,
  updateCycleDeduction,
  recordRecovery,
  recordThirdPartyCowFoodPurchase,
};

const { Op } = require('sequelize');
const ApiError = require('../utils/ApiError');
const { generateCode, resolveByIdOrCode } = require('../utils/lookup');
const { toNumber, roundMoney, todayISO } = require('../utils/formatters');
const { recordAudit } = require('./auditService');
const {
  sequelize,
  ClientSettlement,
  ClientProfile,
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
        include: [{ model: User, as: 'user', attributes: ['name'] }],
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

async function markPaid(idOrCode, { utrNumber, settledPendingIds = [] }, userId) {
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

    const totalCombinedPayable = roundMoney(toNumber(primary.netPayable) + previousPendingCleared);

    await primary.update(
      {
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

module.exports = { listSettlements, markPaid };

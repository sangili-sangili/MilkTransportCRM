const { Op } = require('sequelize');
const ApiError = require('../utils/ApiError');
const { generateCode, resolveByIdOrCode, resolveClient, resolveCustomer } = require('../utils/lookup');
const { toNumber, roundMoney, getDayShort, todayISO } = require('../utils/formatters');
const { recordAudit } = require('./auditService');
const {
  sequelize,
  MilkProcurementLog,
  MilkSalesLog,
  ShrinkageReconciliation,
  ClientProfile,
  StaffProfile,
  Route,
  Customer,
  User,
  SystemSettings,
  LedgerTransaction,
} = require('../models');

function serializeProcurement(log) {
  const clientCode = log.client?.farmerCode || log.client?.clientCode || '';
  const clientNameRaw = log.client?.user?.name || 'Farmer';
  return {
    id: log.logCode || `PR-${log.id}`,
    dbId: log.id,
    date: log.logDate,
    day: getDayShort(log.logDate),
    clientCode,
    clientName: clientCode ? `${clientNameRaw} (${clientCode})` : clientNameRaw,
    route: log.route?.name || 'Unassigned Route',
    morningLiters: toNumber(log.morningLiters),
    morningFat: log.morningFat !== null ? toNumber(log.morningFat) : null,
    morningSnf: log.morningSnf !== null ? toNumber(log.morningSnf) : null,
    eveningLiters: toNumber(log.eveningLiters),
    eveningFat: log.eveningFat !== null ? toNumber(log.eveningFat) : null,
    eveningSnf: log.eveningSnf !== null ? toNumber(log.eveningSnf) : null,
    totalLiters: toNumber(log.totalLiters),
    ratePerLiter: toNumber(log.ratePerLiter),
    totalAmount: toNumber(log.totalAmount),
    status: log.status === 'VERIFIED' ? 'Verified' : log.status === 'FLAGGED' ? 'Flagged' : 'Pending',
  };
}

function serializeSale(log) {
  return {
    id: log.saleCode || `SL-${log.id}`,
    dbId: log.id,
    date: log.saleDate,
    buyerType: log.buyerType === 'FACTORY' ? 'Factory' : 'Retail Customer',
    buyerName: log.customer?.name || 'Buyer',
    channel: log.channel === 'FACTORY_TANKER' ? 'Factory Tanker' : 'Direct Retail',
    shift: log.shift,
    tankerNo: log.tankerOrVehicleNo || '',
    dispatchedLiters: toNumber(log.dispatchedLiters),
    acceptedLiters: toNumber(log.acceptedLiters),
    fat: log.fat !== null ? toNumber(log.fat) : null,
    snf: log.snf !== null ? toNumber(log.snf) : null,
    ratePerLiter: toNumber(log.ratePerLiter),
    invoiceAmount: toNumber(log.invoiceAmount),
    paymentMode:
      log.paymentMode === 'HAND_CASH'
        ? 'Hand Cash'
        : log.paymentMode === 'BANK_UPI'
          ? 'Bank / UPI'
          : 'Credit',
    status:
      log.status === 'SETTLED' ? 'Settled' : log.status === 'VERIFIED' ? 'Verified' : 'Delivered',
  };
}

function serializeShrinkage(log) {
  return {
    id: log.reconCode || `SH-${log.id}`,
    dbId: log.id,
    date: log.reconDate,
    route: log.route?.name || 'Route',
    procuredLiters: toNumber(log.procuredLiters),
    dispatchedLiters: toNumber(log.dispatchedLiters),
    acceptedLiters: toNumber(log.acceptedLiters),
    varianceLiters: toNumber(log.varianceLiters),
    variancePercent: toNumber(log.variancePercent),
    avgRate: toNumber(log.avgRate),
    lossValue: toNumber(log.lossValue),
    status: log.status === 'ALERT' ? 'Alert' : 'Normal',
  };
}

function buildDateWhere(field, { date, fromDate, toDate }) {
  if (date) return { [field]: date };
  if (fromDate && toDate) return { [field]: { [Op.between]: [fromDate, toDate] } };
  if (fromDate) return { [field]: { [Op.gte]: fromDate } };
  if (toDate) return { [field]: { [Op.lte]: toDate } };
  return {};
}

async function getProcurementLogs(filters = {}) {
  const where = buildDateWhere('logDate', filters);
  const logs = await MilkProcurementLog.findAll({
    where,
    include: [
      { model: ClientProfile, as: 'client', include: [{ model: User, as: 'user', attributes: ['name'] }] },
      { model: Route, as: 'route', attributes: ['name'] },
    ],
    order: [['logDate', 'DESC'], ['id', 'DESC']],
  });

  let serialized = logs.map(serializeProcurement);
  if (filters.route && filters.route !== 'All') {
    serialized = serialized.filter((r) => r.route === filters.route);
  }
  if (filters.clientName && filters.clientName !== 'All') {
    const q = String(filters.clientName).toLowerCase();
    serialized = serialized.filter((r) => r.clientName.toLowerCase().includes(q));
  }
  return serialized;
}

async function createProcurementLog(payload, editedByUserId) {
  if (payload.offlineSyncId) {
    const existing = await MilkProcurementLog.findOne({
      where: { offlineSyncId: payload.offlineSyncId },
      include: [
        { model: ClientProfile, as: 'client', include: [{ model: User, as: 'user', attributes: ['name'] }] },
        { model: Route, as: 'route', attributes: ['name'] },
      ],
    });
    if (existing) return serializeProcurement(existing);
  }

  const client = await resolveClient({ ClientProfile, User }, payload);
  const settings = await SystemSettings.findByPk(1);
  const defaultRate = toNumber(settings?.clientInhouseRatePerLiter, 42.5);

  const morningL = toNumber(payload.morningLiters, 0);
  const eveningL = toNumber(payload.eveningLiters, 0);
  const totalLiters = roundMoney(morningL + eveningL);
  if (totalLiters <= 0) {
    throw ApiError.badRequest('Morning or evening liters must be greater than zero');
  }

  const ratePerLiter = toNumber(payload.ratePerLiter, defaultRate);
  const totalAmount = roundMoney(totalLiters * ratePerLiter);
  const logDate = payload.date || todayISO();

  let staffId = client.assignedStaffId || null;
  if (payload.staffId) {
    const staff = await resolveByIdOrCode(StaffProfile, payload.staffId, 'staffCode');
    staffId = staff.id;
  }

  let routeId = client.routeId || null;
  if (payload.route) {
    const route = await Route.findOne({ where: { name: payload.route } });
    if (route) routeId = route.id;
  }

  const created = await sequelize.transaction(async (transaction) => {
    const [record, isNew] = await MilkProcurementLog.findOrCreate({
      where: { logDate, clientId: client.id },
      defaults: {
        logCode: generateCode('PR'),
        logDate,
        clientId: client.id,
        staffId,
        routeId,
        morningLiters: morningL,
        eveningLiters: eveningL,
        totalLiters,
        ratePerLiter,
        totalAmount,
        status: 'VERIFIED',
        offlineSyncId: payload.offlineSyncId || null,
      },
      transaction,
    });

    if (!isNew) {
      const oldSnapshot = record.toJSON();
      await record.update(
        {
          morningLiters: morningL,
          eveningLiters: eveningL,
          totalLiters,
          ratePerLiter,
          totalAmount,
          staffId,
          routeId,
        },
        { transaction }
      );
      await recordAudit({
        entityType: 'MilkProcurementLog',
        entityId: record.logCode || record.id,
        action: 'UPDATE',
        editedByUserId,
        oldValue: oldSnapshot,
        newValue: record.toJSON(),
        transaction,
      });
    }
    return record;
  });

  const hydrated = await MilkProcurementLog.findByPk(created.id, {
    include: [
      { model: ClientProfile, as: 'client', include: [{ model: User, as: 'user', attributes: ['name'] }] },
      { model: Route, as: 'route', attributes: ['name'] },
    ],
  });
  return serializeProcurement(hydrated);
}

async function getSalesLogs(filters = {}) {
  const where = buildDateWhere('saleDate', filters);
  if (filters.channel && filters.channel !== 'All') {
    where.channel = filters.channel === 'Factory Tanker' ? 'FACTORY_TANKER' : 'DIRECT_RETAIL';
  }
  const logs = await MilkSalesLog.findAll({
    where,
    include: [{ model: Customer, as: 'customer', attributes: ['name', 'customerCode'] }],
    order: [['saleDate', 'DESC'], ['id', 'DESC']],
  });
  return logs.map(serializeSale);
}

async function createSalesLog(payload, createdByUserId) {
  const customer = await resolveCustomer(Customer, payload);
  const settings = await SystemSettings.findByPk(1);
  const retailRate = toNumber(settings?.retailInhouseRatePerLiter, 54.0);

  const dispatchedLiters = toNumber(payload.dispatchedLiters, 0);
  const acceptedLiters = toNumber(payload.acceptedLiters ?? dispatchedLiters, 0);
  if (acceptedLiters <= 0) {
    throw ApiError.badRequest('Dispatched/accepted liters must be greater than zero');
  }

  const ratePerLiter =
    payload.ratePerLiter != null
      ? toNumber(payload.ratePerLiter)
      : customer.buyerType === 'FACTORY'
        ? toNumber(customer.factoryRatePerLiter, retailRate)
        : retailRate;

  const invoiceAmount = roundMoney(acceptedLiters * ratePerLiter);
  const saleDate = payload.date || todayISO();
  const paymentMode =
    payload.paymentMode === 'Hand Cash'
      ? 'HAND_CASH'
      : payload.paymentMode === 'Bank / UPI'
        ? 'BANK_UPI'
        : 'CREDIT';

  const created = await sequelize.transaction(async (transaction) => {
    const sale = await MilkSalesLog.create(
      {
        saleCode: generateCode('SL'),
        saleDate,
        customerId: customer.id,
        buyerType: customer.buyerType,
        channel: customer.buyerType === 'FACTORY' ? 'FACTORY_TANKER' : 'DIRECT_RETAIL',
        shift: ['MORNING', 'EVENING', 'FULL_DAY'].includes(payload.shift) ? payload.shift : 'FULL_DAY',
        tankerOrVehicleNo: payload.tankerNo || null,
        dispatchedLiters,
        acceptedLiters,
        ratePerLiter,
        invoiceAmount,
        paymentMode,
        status: paymentMode === 'CREDIT' ? 'DELIVERED' : 'SETTLED',
      },
      { transaction }
    );

    if (paymentMode === 'CREDIT') {
      await customer.update(
        { outstandingReceivable: roundMoney(toNumber(customer.outstandingReceivable) + invoiceAmount) },
        { transaction }
      );
    } else {
      const isCash = paymentMode === 'HAND_CASH';
      await LedgerTransaction.create(
        {
          txnCode: generateCode('TXN'),
          txnDate: saleDate,
          accountName: isCash ? 'Petty Cashbook' : 'HDFC Operating A/c',
          paymentMode,
          category: customer.buyerType === 'FACTORY' ? 'Factory Revenue' : 'Customer Sales',
          sourceModule: customer.buyerType === 'FACTORY' ? 'Factory Sales' : 'Customer Sales',
          description: `${customer.name} (${acceptedLiters}L @ ₹${ratePerLiter}/L)`,
          type: 'CREDIT',
          amount: invoiceAmount,
          status: 'CLEARED',
          referenceType: 'SALE',
          referenceId: sale.id,
          createdByUserId,
        },
        { transaction }
      );
    }

    return sale;
  });

  const hydrated = await MilkSalesLog.findByPk(created.id, {
    include: [{ model: Customer, as: 'customer', attributes: ['name', 'customerCode'] }],
  });
  return serializeSale(hydrated);
}

async function getShrinkageLogs(filters = {}) {
  const where = buildDateWhere('reconDate', filters);
  const logs = await ShrinkageReconciliation.findAll({
    where,
    include: [{ model: Route, as: 'route', attributes: ['name'] }],
    order: [['reconDate', 'DESC'], ['id', 'DESC']],
  });
  return logs.map(serializeShrinkage);
}

async function reconcileShrinkage({ date } = {}, userId) {
  const latest = await MilkProcurementLog.findOne({ order: [['logDate', 'DESC']], attributes: ['logDate'] });
  const reconDate = date || latest?.logDate || todayISO();

  const [procLogs, salesLogs, settings] = await Promise.all([
    MilkProcurementLog.findAll({
      where: { logDate: reconDate },
      include: [{ model: Route, as: 'route' }],
    }),
    MilkSalesLog.findAll({ where: { saleDate: reconDate } }),
    SystemSettings.findByPk(1),
  ]);

  const thresholdPct = toNumber(settings?.shrinkageAlertThresholdPercent, 1.8);
  const avgRate = toNumber(settings?.clientInhouseRatePerLiter, 42.5);

  const byRoute = new Map();
  let totalProcured = 0;
  for (const log of procLogs) {
    if (!log.routeId) continue;
    const liters = toNumber(log.totalLiters, 0);
    totalProcured += liters;
    const prev = byRoute.get(log.routeId) || { routeId: log.routeId, procuredLiters: 0 };
    prev.procuredLiters = roundMoney(prev.procuredLiters + liters);
    byRoute.set(log.routeId, prev);
  }

  const totalDispatched = roundMoney(salesLogs.reduce((s, x) => s + toNumber(x.dispatchedLiters), 0));
  const totalAccepted = roundMoney(
    salesLogs.reduce((s, x) => s + toNumber(x.acceptedLiters || x.dispatchedLiters), 0)
  );

  const results = [];
  await sequelize.transaction(async (transaction) => {
    for (const entry of byRoute.values()) {
      const share = totalProcured > 0 ? entry.procuredLiters / totalProcured : 0;
      const dispatchedLiters = roundMoney(totalDispatched > 0 ? totalDispatched * share : entry.procuredLiters);
      const acceptedLiters = roundMoney(totalAccepted > 0 ? totalAccepted * share : dispatchedLiters);
      const varianceLiters = roundMoney(Math.max(0, entry.procuredLiters - acceptedLiters));
      const variancePercent = entry.procuredLiters
        ? roundMoney((varianceLiters / entry.procuredLiters) * 100)
        : 0;
      const lossValue = roundMoney(varianceLiters * avgRate);
      const status = variancePercent > thresholdPct ? 'ALERT' : 'NORMAL';

      const [record, isNew] = await ShrinkageReconciliation.findOrCreate({
        where: { reconDate, routeId: entry.routeId },
        defaults: {
          reconCode: generateCode('SH'),
          reconDate,
          routeId: entry.routeId,
          procuredLiters: entry.procuredLiters,
          dispatchedLiters,
          acceptedLiters,
          varianceLiters,
          variancePercent,
          avgRate,
          lossValue,
          status,
        },
        transaction,
      });

      if (!isNew) {
        await record.update(
          {
            procuredLiters: entry.procuredLiters,
            dispatchedLiters,
            acceptedLiters,
            varianceLiters,
            variancePercent,
            avgRate,
            lossValue,
            status,
          },
          { transaction }
        );
      }
      results.push(record);
    }

    await recordAudit({
      entityType: 'ShrinkageReconciliation',
      entityId: reconDate,
      action: 'RECONCILE',
      editedByUserId: userId,
      newValue: { reconDate, routesProcessed: results.length },
      transaction,
    });
  });

  return getShrinkageLogs({ date: reconDate });
}

async function getDispatchBalance({ date } = {}) {
  const latestProc = await MilkProcurementLog.findOne({ order: [['logDate', 'DESC']], attributes: ['logDate'] });
  const targetDate = date || latestProc?.logDate || todayISO();

  const [procLogs, salesLogs, mainFactory] = await Promise.all([
    MilkProcurementLog.findAll({ where: { logDate: targetDate } }),
    MilkSalesLog.findAll({
      where: { saleDate: targetDate },
      include: [{ model: Customer, as: 'customer', attributes: ['id', 'customerCode', 'name', 'isMainFactory', 'factoryRatePerLiter'] }],
    }),
    Customer.findOne({ where: { buyerType: 'FACTORY', isMainFactory: true, status: 'ACTIVE' } }),
  ]);

  const totalCollectedLiters = roundMoney(
    procLogs.reduce((sum, l) => sum + toNumber(l.totalLiters), 0)
  );

  const retailCustomerLiters = roundMoney(
    salesLogs
      .filter((s) => s.buyerType === 'RETAIL_CUSTOMER')
      .reduce((sum, s) => sum + toNumber(s.acceptedLiters || s.dispatchedLiters), 0)
  );

  const otherFactoryLiters = roundMoney(
    salesLogs
      .filter((s) => s.buyerType === 'FACTORY' && !s.customer?.isMainFactory)
      .reduce((sum, s) => sum + toNumber(s.acceptedLiters || s.dispatchedLiters), 0)
  );

  const mainFactoryLitersLogged = roundMoney(
    salesLogs
      .filter((s) => s.buyerType === 'FACTORY' && s.customer?.isMainFactory)
      .reduce((sum, s) => sum + toNumber(s.acceptedLiters || s.dispatchedLiters), 0)
  );

  const balanceForMainFactoryLiters = roundMoney(
    Math.max(0, totalCollectedLiters - retailCustomerLiters - otherFactoryLiters)
  );

  return {
    date: targetDate,
    totalCollectedLiters,
    retailCustomerLiters,
    otherFactoryLiters,
    mainFactoryLitersLogged,
    balanceForMainFactoryLiters,
    mainFactory: mainFactory
      ? {
          id: mainFactory.customerCode,
          name: mainFactory.name,
          ratePerLiter: toNumber(mainFactory.factoryRatePerLiter, 49.5),
        }
      : null,
  };
}

async function dispatchBalanceToMainFactory({ date, tankerNo = 'Main Factory Tanker' } = {}, userId) {
  const balance = await getDispatchBalance({ date });
  if (!balance.mainFactory) {
    throw ApiError.badRequest('No Main Factory is configured. Enable "Main Factory" on a Factory in Customer Management.');
  }
  if (balance.balanceForMainFactoryLiters <= 0) {
    throw ApiError.badRequest(`No remaining milk balance to send for ${balance.date}`);
  }

  const customer = await Customer.findOne({ where: { customerCode: balance.mainFactory.id } });
  const ratePerLiter = toNumber(customer.factoryRatePerLiter, 49.5);
  const liters = balance.balanceForMainFactoryLiters;
  const invoiceAmount = roundMoney(liters * ratePerLiter);

  const sale = await sequelize.transaction(async (transaction) => {
    const existing = await MilkSalesLog.findOne({
      where: { saleDate: balance.date, customerId: customer.id },
      transaction,
    });

    if (existing) {
      const diffAmount = roundMoney(invoiceAmount - toNumber(existing.invoiceAmount));
      await existing.update(
        {
          dispatchedLiters: liters,
          acceptedLiters: liters,
          ratePerLiter,
          invoiceAmount,
          tankerOrVehicleNo: tankerNo || existing.tankerOrVehicleNo,
        },
        { transaction }
      );
      if (existing.paymentMode === 'CREDIT' && diffAmount !== 0) {
        await customer.update(
          { outstandingReceivable: roundMoney(Math.max(0, toNumber(customer.outstandingReceivable) + diffAmount)) },
          { transaction }
        );
      }
      await recordAudit({
        entityType: 'MilkSalesLog',
        entityId: existing.saleCode || existing.id,
        action: 'DISPATCH_MAIN_FACTORY_BALANCE',
        editedByUserId: userId,
        newValue: { date: balance.date, liters, invoiceAmount },
        transaction,
      });
      return existing;
    }

    const created = await MilkSalesLog.create(
      {
        saleCode: generateCode('SL'),
        saleDate: balance.date,
        customerId: customer.id,
        buyerType: 'FACTORY',
        channel: 'FACTORY_TANKER',
        shift: 'FULL_DAY',
        tankerOrVehicleNo: tankerNo,
        dispatchedLiters: liters,
        acceptedLiters: liters,
        ratePerLiter,
        invoiceAmount,
        paymentMode: 'CREDIT',
        status: 'VERIFIED',
      },
      { transaction }
    );

    await customer.update(
      { outstandingReceivable: roundMoney(toNumber(customer.outstandingReceivable) + invoiceAmount) },
      { transaction }
    );

    await recordAudit({
      entityType: 'MilkSalesLog',
      entityId: created.saleCode,
      action: 'DISPATCH_MAIN_FACTORY_BALANCE',
      editedByUserId: userId,
      newValue: { date: balance.date, liters, invoiceAmount },
      transaction,
    });

    return created;
  });

  const hydrated = await MilkSalesLog.findByPk(sale.id, {
    include: [{ model: Customer, as: 'customer', attributes: ['name', 'customerCode'] }],
  });

  return {
    allocation: await getDispatchBalance({ date: balance.date }),
    sale: serializeSale(hydrated),
  };
}

module.exports = {
  getProcurementLogs,
  createProcurementLog,
  getSalesLogs,
  createSalesLog,
  getShrinkageLogs,
  reconcileShrinkage,
  getDispatchBalance,
  dispatchBalanceToMainFactory,
};

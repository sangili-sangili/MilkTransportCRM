const { Op } = require('sequelize');
const ApiError = require('../utils/ApiError');
const { toNumber, roundMoney, todayISO } = require('../utils/formatters');
const milkReportService = require('./milkReportService');
const enquiryService = require('./enquiryService');
const userService = require('./userService');
const {
  StaffProfile,
  ClientProfile,
  Route,
  Customer,
  User,
  MilkProcurementLog,
  LoanFeedRecord,
  ClientSettlement,
  SystemSettings,
} = require('../models');

async function getStaffHome(userId) {
  const staff = await StaffProfile.findOne({
    where: { userId },
    include: [
      { model: User, as: 'user', attributes: ['name', 'phone'] },
      { model: Route, as: 'routes', through: { attributes: [] } },
      {
        model: ClientProfile,
        as: 'assignedClients',
        include: [
          { model: User, as: 'user', attributes: ['name', 'phone'] },
          { model: Route, as: 'route', attributes: ['name'] },
        ],
      },
    ],
  });
  if (!staff) throw ApiError.notFound('Staff profile not found for this user');

  const today = todayISO();
  const todayLogs = await MilkProcurementLog.findAll({
    where: { staffId: staff.id, logDate: today },
  });
  const settings = await SystemSettings.findByPk(1);

  return {
    staffCode: staff.staffCode,
    name: staff.user?.name,
    todayDate: today,
    baseRatePerLiter: toNumber(settings?.clientInhouseRatePerLiter, 42.5),
    todayCollectedLiters: roundMoney(todayLogs.reduce((s, l) => s + toNumber(l.totalLiters), 0)),
    routes: (staff.routes || []).map((r) => ({ id: r.id, code: r.code, name: r.name })),
    assignedClients: (staff.assignedClients || []).map((c) => ({
      clientCode: c.clientCode,
      name: c.user?.name || '',
      phone: c.user?.phone || '',
      village: c.village || '',
      route: c.route?.name || '',
      qrCodeToken: c.qrCodeToken,
    })),
  };
}

async function getClientByQr(qrToken) {
  const client = await ClientProfile.findOne({
    where: { [Op.or]: [{ qrCodeToken: qrToken }, { clientCode: qrToken }] },
    include: [
      { model: User, as: 'user', attributes: ['name', 'phone'] },
      { model: Route, as: 'route', attributes: ['name'] },
    ],
  });
  if (!client) throw ApiError.notFound('No farmer matches that QR token');
  const settings = await SystemSettings.findByPk(1);
  return {
    clientCode: client.clientCode,
    name: client.user?.name || '',
    phone: client.user?.phone || '',
    village: client.village || '',
    route: client.route?.name || '',
    ratePerLiter: toNumber(settings?.clientInhouseRatePerLiter, 42.5),
  };
}

async function syncOfflineCollections(userId, entries = []) {
  const staff = await StaffProfile.findOne({ where: { userId } });
  const results = [];
  for (const item of entries) {
    const saved = await milkReportService.createProcurementLog(
      { ...item, staffId: item.staffId || staff?.staffCode },
      userId
    );
    results.push(saved);
  }
  return { syncedCount: results.length, entries: results };
}

async function recordCustomerDelivery(userId, payload) {
  const sale = await milkReportService.createSalesLog(payload, userId);
  if (payload.collectedAmount && Number(payload.collectedAmount) > 0 && payload.customerCode) {
    await userService.recordCustomerPayment(
      payload.customerCode,
      {
        amount: payload.collectedAmount,
        paymentMode: payload.paymentMode || 'Hand Cash',
        paymentDate: payload.date || todayISO(),
        notes: 'Collected during route delivery',
      },
      userId
    );
  }
  return sale;
}

async function getClientDashboard(userId) {
  const client = await ClientProfile.findOne({
    where: { userId },
    include: [
      { model: User, as: 'user', attributes: ['name', 'phone'] },
      { model: Route, as: 'route', attributes: ['name'] },
      { model: StaffProfile, as: 'assignedStaff', include: [{ model: User, as: 'user', attributes: ['name', 'phone'] }] },
    ],
  });
  if (!client) throw ApiError.notFound('Client profile not found for this user');

  const [settings, recentLogs, activeLoans, recentSettlements] = await Promise.all([
    SystemSettings.findByPk(1),
    MilkProcurementLog.findAll({
      where: { clientId: client.id },
      order: [['logDate', 'DESC']],
      limit: 15,
    }),
    LoanFeedRecord.findAll({
      where: { clientId: client.id, status: { [Op.in]: ['ACTIVE', 'PARTIAL'] } },
    }),
    ClientSettlement.findAll({
      where: { clientId: client.id },
      order: [['cycleEndDate', 'DESC']],
      limit: 6,
    }),
  ]);

  const grossCycle = roundMoney(recentLogs.reduce((s, l) => s + toNumber(l.totalAmount), 0));
  const totalPendingDeductions = roundMoney(
    activeLoans.reduce((s, r) => s + toNumber(r.pendingBalance), 0)
  );
  const scheduledCycleDeduction = roundMoney(
    activeLoans.reduce((s, r) => s + toNumber(r.cycleDeductionAmount), 0)
  );

  return {
    clientCode: client.clientCode,
    name: client.user?.name,
    route: client.route?.name || '',
    assignedStaff: client.assignedStaff
      ? { name: client.assignedStaff.user?.name, phone: client.assignedStaff.user?.phone }
      : null,
    ratePerLiter: toNumber(settings?.clientInhouseRatePerLiter, 42.5),
    grossEarnedRecent: grossCycle,
    totalPendingDeductions,
    estimatedNextNetPayout: roundMoney(Math.max(0, grossCycle - scheduledCycleDeduction)),
    passbook: recentLogs.map((l) => ({
      date: l.logDate,
      morningLiters: toNumber(l.morningLiters),
      eveningLiters: toNumber(l.eveningLiters),
      totalLiters: toNumber(l.totalLiters),
      ratePerLiter: toNumber(l.ratePerLiter),
      totalAmount: toNumber(l.totalAmount),
    })),
    settlements: recentSettlements.map((s) => ({
      id: s.settlementCode,
      cycleLabel: s.cycleLabel,
      netPayable: toNumber(s.netPayable),
      status: s.status,
      paidAt: s.paidAt,
    })),
  };
}

async function getClientPassbook(userId) {
  const dash = await getClientDashboard(userId);
  return dash.passbook;
}

async function getClientSettlements(userId) {
  const dash = await getClientDashboard(userId);
  return dash.settlements;
}

async function submitClientEnquiry(userId, payload) {
  const client = await ClientProfile.findOne({ where: { userId } });
  if (!client) throw ApiError.notFound('Client profile not found');
  return enquiryService.createEnquiry({
    ...payload,
    clientCode: client.clientCode,
    requesterType: 'CLIENT',
  });
}

module.exports = {
  getStaffHome,
  getClientByQr,
  syncOfflineCollections,
  recordCustomerDelivery,
  getClientDashboard,
  getClientPassbook,
  getClientSettlements,
  submitClientEnquiry,
};

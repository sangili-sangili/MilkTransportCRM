const { Op } = require('sequelize');
const {
  MilkProcurementLog,
  MilkSalesLog,
  EnquiryRequest,
  ClientSettlement,
  Customer,
  Route,
  ClientProfile,
  User,
} = require('../models');
const { toNumber, roundMoney, getDayShort } = require('../utils/formatters');

function formatLakhsLabel(amount) {
  const val = toNumber(amount, 0);
  if (val >= 100000) return `₹${(val / 100000).toFixed(2)}L`;
  return `₹${Math.round(val).toLocaleString('en-IN')}`;
}

async function getOverview() {
  const latestProcurement = await MilkProcurementLog.findOne({
    order: [['logDate', 'DESC']],
    attributes: ['logDate'],
  });
  const activeDate = latestProcurement?.logDate || new Date().toISOString().slice(0, 10);

  const previousDayLog = await MilkProcurementLog.findOne({
    where: { logDate: { [Op.lt]: activeDate } },
    order: [['logDate', 'DESC']],
    attributes: ['logDate'],
  });

  const [
    dailyProcurement,
    prevDayProcurement,
    recentProcurement,
    dailySales,
    pendingEnquiries,
    unpaidSettlements,
    customers,
    routesCount,
  ] = await Promise.all([
    MilkProcurementLog.findAll({
      where: { logDate: activeDate },
      include: [{ model: Route, as: 'route', attributes: ['id', 'name'] }],
    }),
    previousDayLog
      ? MilkProcurementLog.findAll({ where: { logDate: previousDayLog.logDate }, attributes: ['totalLiters'] })
      : Promise.resolve([]),
    MilkProcurementLog.findAll({
      include: [
        { model: ClientProfile, as: 'client', include: [{ model: User, as: 'user', attributes: ['name'] }] },
        { model: Route, as: 'route', attributes: ['name'] },
      ],
      order: [['logDate', 'DESC'], ['id', 'DESC']],
      limit: 14,
    }),
    MilkSalesLog.findAll({ where: { saleDate: activeDate } }),
    EnquiryRequest.findAll({
      where: { status: { [Op.in]: ['PENDING', 'UNDER_REVIEW'] } },
      include: [
        { model: ClientProfile, as: 'client', include: [{ model: User, as: 'user', attributes: ['name'] }] },
        { model: Customer, as: 'customer', attributes: ['name'] },
      ],
      order: [['requestedAt', 'DESC'], ['id', 'DESC']],
    }),
    ClientSettlement.findAll({ where: { status: { [Op.in]: ['PENDING', 'READY'] } } }),
    Customer.findAll({ where: { status: 'ACTIVE' } }),
    Route.count({ where: { isActive: true } }),
  ]);

  const morningCollectionLiters = roundMoney(
    dailyProcurement.reduce((sum, l) => sum + toNumber(l.morningLiters), 0)
  );
  const eveningCollectionLiters = roundMoney(
    dailyProcurement.reduce((sum, l) => sum + toNumber(l.eveningLiters), 0)
  );
  const totalProcuredLiters = roundMoney(morningCollectionLiters + eveningCollectionLiters);
  const previousProcuredLiters = roundMoney(
    prevDayProcurement.reduce((sum, l) => sum + toNumber(l.totalLiters), 0)
  );
  const growthPercent = previousProcuredLiters
    ? roundMoney(((totalProcuredLiters - previousProcuredLiters) / previousProcuredLiters) * 100)
    : 0;

  const factoryDispatchedLiters = roundMoney(
    dailySales
      .filter((s) => s.buyerType === 'FACTORY')
      .reduce((sum, s) => sum + toNumber(s.acceptedLiters || s.dispatchedLiters), 0)
  );
  const customerDispatchedLiters = roundMoney(
    dailySales
      .filter((s) => s.buyerType === 'RETAIL_CUSTOMER')
      .reduce((sum, s) => sum + toNumber(s.acceptedLiters || s.dispatchedLiters), 0)
  );

  const varianceLiters = roundMoney(
    Math.max(0, totalProcuredLiters - (factoryDispatchedLiters + customerDispatchedLiters))
  );
  const shrinkagePercent = totalProcuredLiters
    ? roundMoney((varianceLiters / totalProcuredLiters) * 100)
    : 0;

  const cowFoodCount = pendingEnquiries.filter((e) => e.category === 'COW_FOOD').length;
  const advanceCount = pendingEnquiries.filter((e) => e.category === 'ADVANCE').length;
  const loanCount = pendingEnquiries.filter((e) => e.category === 'LOAN').length;

  const clientPayoutTotal = unpaidSettlements.reduce((sum, s) => sum + toNumber(s.netPayable), 0);
  const customerDuesTotal = customers.reduce((sum, c) => sum + toNumber(c.outstandingReceivable), 0);

  const trendByDate = new Map();
  for (const row of [...recentProcurement].reverse()) {
    const key = row.logDate;
    const prev = trendByDate.get(key) || { day: getDayShort(key) || key, morning: 0, evening: 0 };
    prev.morning = roundMoney(prev.morning + toNumber(row.morningLiters));
    prev.evening = roundMoney(prev.evening + toNumber(row.eveningLiters));
    trendByDate.set(key, prev);
  }

  return {
    kpis: {
      morningCollectionLiters,
      eveningCollectionLiters,
      totalProcuredLiters,
      growthPercent,
      factoryDispatchedLiters,
      customerDispatchedLiters,
      varianceLiters,
      shrinkagePercent,
      activeRoutes: routesCount,
      pendingEnquiriesCount: pendingEnquiries.length,
      pendingBreakdown: `${cowFoodCount} Cow Food · ${advanceCount} Cash Advances · ${loanCount} Cow Loans`,
      currentCyclePayable: roundMoney(clientPayoutTotal),
      clientPayoutLabel: formatLakhsLabel(clientPayoutTotal),
      customerDuesLabel: formatLakhsLabel(customerDuesTotal),
    },
    weeklyTrend: Array.from(trendByDate.values()),
    pendingApprovals: pendingEnquiries.slice(0, 5).map((e) => ({
      id: e.enquiryCode,
      dbId: e.id,
      name: `${e.client?.user?.name || e.customer?.name || 'Member'} (${e.requesterType})`,
      detail: e.itemDetail,
      badge: e.status === 'UNDER_REVIEW' ? 'Under Review' : 'Pending',
      canReject: true,
    })),
    recentLedger: recentProcurement.slice(0, 6).map((l) => ({
      id: l.logCode || `PR-${l.id}`,
      farmerName: l.client?.user?.name || 'Farmer',
      route: l.route?.name || 'Unassigned Route',
      shift: toNumber(l.morningLiters) >= toNumber(l.eveningLiters) ? 'Morning' : 'Evening',
      liters: toNumber(l.totalLiters),
      rate: `₹${toNumber(l.ratePerLiter).toFixed(2)}/L`,
      totalAmount: toNumber(l.totalAmount),
      status: l.status === 'VERIFIED' ? 'Verified' : l.status,
    })),
  };
}

module.exports = { getOverview };

const {
  MilkProcurementLog,
  MilkSalesLog,
  ShrinkageReconciliation,
  StaffPayroll,
  Route,
} = require('../models');
const { toNumber, roundMoney } = require('../utils/formatters');

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

async function getAnalytics() {
  const [procurements, sales, payrolls, shrinkageRows] = await Promise.all([
    MilkProcurementLog.findAll({ attributes: ['logDate', 'totalAmount'] }),
    MilkSalesLog.findAll({ attributes: ['saleDate', 'invoiceAmount'] }),
    StaffPayroll.findAll({ attributes: ['monthKey', 'netSalary'] }),
    ShrinkageReconciliation.findAll({
      include: [{ model: Route, as: 'route', attributes: ['name'] }],
      order: [['id', 'ASC']],
    }),
  ]);

  const monthMap = new Map();
  const ensureMonth = (monthKey) => {
    if (!monthMap.has(monthKey)) {
      const monthIdx = Number(monthKey.split('-')[1]) - 1;
      monthMap.set(monthKey, {
        monthKey,
        month: SHORT_MONTHS[monthIdx] || monthKey,
        procurementCost: 0,
        salesRevenue: 0,
        transportExpense: 0,
        netMargin: 0,
      });
    }
    return monthMap.get(monthKey);
  };

  for (const p of procurements) {
    const m = ensureMonth(String(p.logDate).slice(0, 7));
    m.procurementCost = roundMoney(m.procurementCost + toNumber(p.totalAmount));
  }
  for (const s of sales) {
    const m = ensureMonth(String(s.saleDate).slice(0, 7));
    m.salesRevenue = roundMoney(m.salesRevenue + toNumber(s.invoiceAmount));
  }
  for (const pay of payrolls) {
    const m = ensureMonth(String(pay.monthKey));
    m.transportExpense = roundMoney(m.transportExpense + toNumber(pay.netSalary));
  }

  const monthlyFinancials = Array.from(monthMap.values())
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .map(({ month, procurementCost, salesRevenue, transportExpense }) => ({
      month,
      procurementCost,
      salesRevenue,
      transportExpense,
      netMargin: roundMoney(salesRevenue - procurementCost - transportExpense),
    }));

  const routeMap = new Map();
  for (const row of shrinkageRows) {
    const routeName = row.route?.name || 'Unassigned Route';
    const curr = routeMap.get(routeName) || { route: routeName, collectedL: 0, deliveredL: 0, shrinkageL: 0 };
    curr.collectedL = roundMoney(curr.collectedL + toNumber(row.procuredLiters));
    curr.deliveredL = roundMoney(curr.deliveredL + toNumber(row.acceptedLiters));
    curr.shrinkageL = roundMoney(curr.shrinkageL + toNumber(row.varianceLiters));
    routeMap.set(routeName, curr);
  }

  const shrinkageByRoute = Array.from(routeMap.values()).map((r) => ({
    ...r,
    shrinkagePct: r.collectedL ? roundMoney((r.shrinkageL / r.collectedL) * 100) : 0,
  }));

  return { monthlyFinancials, shrinkageByRoute };
}

module.exports = { getAnalytics };

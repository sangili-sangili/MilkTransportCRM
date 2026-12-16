const {
  MilkProcurementLog,
  MilkSalesLog,
  ShrinkageReconciliation,
  StaffPayroll,
  Route,
  Customer,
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

async function getAgingDues() {
  const customers = await Customer.findAll({
    where: { status: 'ACTIVE' },
    include: [
      {
        model: MilkSalesLog,
        as: 'salesLogs',
        required: false,
        order: [['saleDate', 'DESC']],
      },
    ],
    order: [['outstandingReceivable', 'DESC']],
  });

  const now = new Date();
  return customers.map((c) => {
    let days0to7 = 0;
    let days8to15 = 0;
    let days16to30 = 0;
    let days30Plus = 0;
    let remainingToAllocate = toNumber(c.outstandingReceivable, 0);

    const openSales = [...(c.salesLogs || [])]
      .filter((s) => s.status !== 'SETTLED')
      .sort((a, b) => String(b.saleDate).localeCompare(String(a.saleDate)));

    for (const sale of openSales) {
      if (remainingToAllocate <= 0) break;
      const portion = Math.min(remainingToAllocate, toNumber(sale.invoiceAmount, 0));
      const ageDays = Math.max(
        0,
        Math.floor((now.getTime() - new Date(`${sale.saleDate}T00:00:00Z`).getTime()) / 86400000)
      );
      if (ageDays <= 7) days0to7 = roundMoney(days0to7 + portion);
      else if (ageDays <= 15) days8to15 = roundMoney(days8to15 + portion);
      else if (ageDays <= 30) days16to30 = roundMoney(days16to30 + portion);
      else days30Plus = roundMoney(days30Plus + portion);
      remainingToAllocate = roundMoney(remainingToAllocate - portion);
    }

    if (remainingToAllocate > 0) {
      days0to7 = roundMoney(days0to7 + remainingToAllocate);
    }

    return {
      customerCode: c.customerCode,
      customerName: c.name,
      buyerType: c.buyerType === 'FACTORY' ? 'Factory' : 'Retail Customer',
      creditTerms: c.creditTerms,
      days0to7,
      days8to15,
      days16to30,
      days30Plus,
      totalOutstanding: toNumber(c.outstandingReceivable, 0),
    };
  });
}

module.exports = { getAnalytics, getAgingDues };

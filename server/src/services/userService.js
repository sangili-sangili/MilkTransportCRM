const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const ApiError = require('../utils/ApiError');
const { generateCode, resolveByIdOrCode } = require('../utils/lookup');
const { getInitials, toNumber, roundMoney, todayISO } = require('../utils/formatters');
const { recordAudit } = require('./auditService');
const {
  sequelize,
  User,
  RbacRole,
  Route,
  StaffProfile,
  ClientProfile,
  Customer,
  CustomerPayment,
  LedgerTransaction,
  MilkProcurementLog,
  MilkSalesLog,
} = require('../models');

const VALID_GROUPS = new Set(['staff', 'clients', 'customers']);

const STATUS_TO_LABEL = { ACTIVE: 'Active', INACTIVE: 'Inactive', ON_LEAVE: 'On Leave' };
const LABEL_TO_STATUS = {
  active: 'ACTIVE',
  inactive: 'INACTIVE',
  'on leave': 'ON_LEAVE',
  on_leave: 'ON_LEAVE',
};

function normalizeStatus(status) {
  if (!status) return 'ACTIVE';
  return LABEL_TO_STATUS[String(status).toLowerCase()] || 'ACTIVE';
}

function serializeStaff(profile) {
  return {
    id: profile.staffCode,
    dbId: profile.id,
    name: profile.user?.name || '',
    email: profile.user?.email || '',
    role: profile.user?.role || 'STAFF',
    phone: profile.user?.phone || '',
    routes: (profile.routes || []).map((r) => r.name),
    status: STATUS_TO_LABEL[profile.user?.status] || 'Active',
    joinedDate: profile.joinedDate,
    baseSalary: toNumber(profile.baseSalary),
    kyc: {
      aadhaarNumber: profile.aadhaarNumber || '',
      panNumber: profile.panNumber || '',
      drivingLicense: profile.drivingLicense || '',
      emergencyContact: profile.emergencyContact || '',
      address: profile.address || '',
    },
    bank: {
      accountNumber: profile.accountNumber || '',
      bankName: profile.bankName || '',
      ifscCode: profile.ifscCode || '',
      upiId: profile.upiId || '',
    },
  };
}

function serializeClient(profile) {
  return {
    id: profile.clientCode,
    dbId: profile.id,
    name: profile.user?.name || '',
    village: profile.village || '',
    route: profile.route?.name || '',
    phone: profile.user?.phone || '',
    assignedStaffId: profile.assignedStaff?.staffCode || null,
    assignedStaffName: profile.assignedStaff?.user?.name || '',
    cowsCount: profile.cowsCount || 0,
    cycle: profile.cycleType === 'THIRTY_DAY' ? '30_DAY' : '15_DAY',
    avgDailyLiters: toNumber(profile.avgDailyLiters),
    ratePerLiter: toNumber(profile.ratePerLiter, 42.5),
    activeBalance: toNumber(profile.activeBalance),
    status: STATUS_TO_LABEL[profile.user?.status] || 'Active',
    bank: {
      accountNumber: profile.accountNumber || '',
      bankName: profile.bankName || '',
      ifscCode: profile.ifscCode || '',
      upiId: profile.upiId || '',
    },
    kyc: {
      aadhaarNumber: profile.aadhaarNumber || '',
      address: profile.address || '',
    },
    milkEntries: (profile.procurementLogs || []).map((l) => ({
      date: l.logDate,
      liters: toNumber(l.totalLiters),
      amount: toNumber(l.totalAmount),
    })),
  };
}

function serializeCustomer(customer) {
  return {
    id: customer.customerCode,
    dbId: customer.id,
    name: customer.name,
    type: customer.buyerType === 'FACTORY' ? 'Factory' : 'Retail Customer',
    isMainFactory: Boolean(customer.isMainFactory),
    phone: customer.phone || '',
    dailyCommitmentL: toNumber(customer.dailyCommitmentL),
    factoryRatePerLiter: customer.factoryRatePerLiter !== null ? toNumber(customer.factoryRatePerLiter) : null,
    creditTerms: customer.creditTerms,
    creditLimit: customer.creditLimit !== null ? toNumber(customer.creditLimit) : null,
    outstandingReceivable: toNumber(customer.outstandingReceivable),
    status: STATUS_TO_LABEL[customer.status] || 'Active',
    gstNumber: customer.gstNumber || '',
    address: customer.address || '',
    bank: {
      accountNumber: customer.accountNumber || '',
      bankName: customer.bankName || '',
      ifscCode: customer.ifscCode || '',
    },
    supplyEntries: (customer.salesLogs || []).map((s) => ({
      date: s.saleDate,
      liters: toNumber(s.acceptedLiters || s.dispatchedLiters),
    })),
  };
}

async function resolveRouteIdsByName(routeNames = [], transaction) {
  if (!Array.isArray(routeNames) || routeNames.length === 0) return [];
  const routes = [];
  for (const name of routeNames) {
    const trimmed = String(name || '').trim();
    if (!trimmed) continue;
    const [route] = await Route.findOrCreate({
      where: { name: trimmed },
      defaults: { code: generateCode('RT'), name: trimmed, isActive: true },
      transaction,
    });
    routes.push(route.id);
  }
  return routes;
}

async function listByGroup() {
  const [staffProfiles, clientProfiles, customers, routes] = await Promise.all([
    StaffProfile.findAll({
      include: [
        { model: User, as: 'user' },
        { model: Route, as: 'routes', through: { attributes: [] } },
      ],
      order: [['id', 'ASC']],
    }),
    ClientProfile.findAll({
      include: [
        { model: User, as: 'user' },
        { model: Route, as: 'route' },
        {
          model: StaffProfile,
          as: 'assignedStaff',
          include: [{ model: User, as: 'user', attributes: ['name'] }],
        },
        {
          model: MilkProcurementLog,
          as: 'procurementLogs',
          separate: true,
          limit: 10,
          order: [['logDate', 'DESC']],
        },
      ],
      order: [['id', 'ASC']],
    }),
    Customer.findAll({
      include: [
        {
          model: MilkSalesLog,
          as: 'salesLogs',
          separate: true,
          limit: 10,
          order: [['saleDate', 'DESC']],
        },
      ],
      order: [['id', 'ASC']],
    }),
    Route.findAll({ where: { isActive: true }, order: [['id', 'ASC']] }),
  ]);

  return {
    staff: staffProfiles.map(serializeStaff),
    clients: clientProfiles.map(serializeClient),
    customers: customers.map(serializeCustomer),
    routes: routes.map((r) => r.name),
  };
}

async function ensureUniqueContact({ email, phone, excludeUserId = null, transaction }) {
  const cleanEmail = email ? String(email).trim().toLowerCase() : null;
  const cleanPhone = phone ? String(phone).replace(/\D/g, '').slice(0, 10) : null;

  if (cleanEmail) {
    const emailWhere = excludeUserId
      ? { email: cleanEmail, id: { [Op.ne]: excludeUserId } }
      : { email: cleanEmail };
    const existingEmail = await User.findOne({ where: emailWhere, transaction });
    if (existingEmail) {
      throw ApiError.conflict(`Email "${cleanEmail}" is already registered`);
    }
  }

  if (cleanPhone) {
    const spacedPhone = `${cleanPhone.slice(0, 5)} ${cleanPhone.slice(5)}`;
    const phoneMatch = { [Op.in]: [cleanPhone, spacedPhone] };
    const phoneWhere = excludeUserId
      ? { phone: phoneMatch, id: { [Op.ne]: excludeUserId } }
      : { phone: phoneMatch };
    const existingPhone = await User.findOne({ where: phoneWhere, transaction });
    if (existingPhone) {
      throw ApiError.conflict(`Phone number "${cleanPhone}" is already registered`);
    }
  }

  return { cleanEmail, cleanPhone };
}

async function createStaff(payload, transaction) {
  const staffCode = payload.id || generateCode('ST');
  const { cleanEmail, cleanPhone } = await ensureUniqueContact({
    email: payload.email,
    phone: payload.phone,
    transaction,
  });
  const role = ['ADMIN', 'SUB_ADMIN', 'STAFF'].includes(payload.role) ? payload.role : 'STAFF';
  const rbacRole =
    role === 'ADMIN' || role === 'SUB_ADMIN'
      ? await RbacRole.findOne({ where: { name: role }, transaction })
      : null;

  const passwordHash = await bcrypt.hash(payload.password || 'Staff@123', 10);
  const user = await User.create(
    {
      userCode: staffCode,
      name: payload.name,
      email: cleanEmail,
      phone: cleanPhone || payload.phone,
      passwordHash,
      role,
      rbacRoleId: rbacRole?.id || null,
      status: normalizeStatus(payload.status),
      avatarInitials: getInitials(payload.name),
    },
    { transaction }
  );

  const profile = await StaffProfile.create(
    {
      userId: user.id,
      staffCode,
      joinedDate: payload.joinedDate || new Date().toISOString().slice(0, 10),
      baseSalary: toNumber(payload.baseSalary, 0),
      aadhaarNumber: payload.kyc?.aadhaarNumber || null,
      panNumber: payload.kyc?.panNumber || null,
      drivingLicense: payload.kyc?.drivingLicense || null,
      emergencyContact: payload.kyc?.emergencyContact || null,
      address: payload.kyc?.address || null,
      accountNumber: payload.bank?.accountNumber || null,
      bankName: payload.bank?.bankName || null,
      ifscCode: payload.bank?.ifscCode || null,
      upiId: payload.bank?.upiId || null,
    },
    { transaction }
  );

  const routeIds = await resolveRouteIdsByName(payload.routes, transaction);
  if (routeIds.length) {
    await profile.setRoutes(routeIds, { transaction });
  }
  return profile.id;
}

async function createClient(payload, transaction) {
  const clientCode = payload.id || generateCode('CL');
  const { cleanEmail, cleanPhone } = await ensureUniqueContact({
    email: payload.email,
    phone: payload.phone,
    transaction,
  });
  const passwordHash = await bcrypt.hash(payload.password || 'Client@123', 10);

  const user = await User.create(
    {
      userCode: clientCode,
      name: payload.name,
      email: cleanEmail,
      phone: cleanPhone || payload.phone,
      passwordHash,
      role: 'CLIENT',
      rbacRoleId: null,
      status: normalizeStatus(payload.status),
      avatarInitials: getInitials(payload.name),
    },
    { transaction }
  );

  let routeId = null;
  if (payload.route) {
    const [route] = await Route.findOrCreate({
      where: { name: payload.route },
      defaults: { code: generateCode('RT'), name: payload.route, isActive: true },
      transaction,
    });
    routeId = route.id;
  }

  let assignedStaffId = null;
  if (payload.assignedStaffId) {
    const staff = await resolveByIdOrCode(StaffProfile, payload.assignedStaffId, 'staffCode', { transaction });
    assignedStaffId = staff.id;
  }

  const profile = await ClientProfile.create(
    {
      userId: user.id,
      clientCode,
      farmerCode: clientCode.replace('CL-', 'F-'),
      village: payload.village || null,
      routeId,
      assignedStaffId,
      cowsCount: toNumber(payload.cowsCount, 0),
      cycleType: payload.cycle === '30_DAY' ? 'THIRTY_DAY' : 'FIFTEEN_DAY',
      avgDailyLiters: toNumber(payload.avgDailyLiters, 0),
      ratePerLiter: toNumber(payload.ratePerLiter, 42.5),
      activeBalance: toNumber(payload.activeBalance, 0),
      qrCodeToken: `QR-${clientCode}`,
      aadhaarNumber: payload.kyc?.aadhaarNumber || null,
      address: payload.kyc?.address || null,
      accountNumber: payload.bank?.accountNumber || null,
      bankName: payload.bank?.bankName || null,
      ifscCode: payload.bank?.ifscCode || null,
      upiId: payload.bank?.upiId || null,
    },
    { transaction }
  );

  return profile.id;
}

async function createUser(group, payload) {
  if (!VALID_GROUPS.has(group)) throw ApiError.badRequest(`Invalid user group "${group}"`);

  const createdId = await sequelize.transaction(async (transaction) => {
    if (group === 'staff') return createStaff(payload, transaction);
    if (group === 'clients') return createClient(payload, transaction);

    const customerCode = payload.id || generateCode('CU');
    const buyerType = payload.type === 'Factory' ? 'FACTORY' : 'RETAIL_CUSTOMER';
    const isMainFactory = buyerType === 'FACTORY' ? Boolean(payload.isMainFactory) : false;

    if (isMainFactory) {
      const existingMain = await Customer.findOne({
        where: { buyerType: 'FACTORY', isMainFactory: true },
        transaction,
      });
      if (existingMain) {
        throw ApiError.conflict(
          `Main Factory is already set to "${existingMain.name}" (${existingMain.customerCode}). Only one Main Factory is allowed — uncheck it there first.`
        );
      }
    }

    const customer = await Customer.create(
      {
        customerCode,
        name: payload.name,
        buyerType,
        isMainFactory,
        phone: payload.phone || null,
        dailyCommitmentL: toNumber(payload.dailyCommitmentL, 0),
        factoryRatePerLiter:
          buyerType === 'FACTORY' && payload.factoryRatePerLiter != null
            ? toNumber(payload.factoryRatePerLiter)
            : null,
        creditTerms: payload.creditTerms || '15 Days',
        creditLimit: payload.creditLimit != null ? toNumber(payload.creditLimit) : null,
        outstandingReceivable: toNumber(payload.outstandingReceivable, 0),
        gstNumber: payload.gstNumber || null,
        address: payload.address || null,
        status: normalizeStatus(payload.status) === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
        accountNumber: payload.bank?.accountNumber || null,
        bankName: payload.bank?.bankName || null,
        ifscCode: payload.bank?.ifscCode || null,
      },
      { transaction }
    );
    return customer.id;
  });

  if (group === 'staff') {
    const profile = await StaffProfile.findByPk(createdId, {
      include: [
        { model: User, as: 'user' },
        { model: Route, as: 'routes', through: { attributes: [] } },
      ],
    });
    return serializeStaff(profile);
  }
  if (group === 'clients') {
    const profile = await ClientProfile.findByPk(createdId, {
      include: [
        { model: User, as: 'user' },
        { model: Route, as: 'route' },
        { model: StaffProfile, as: 'assignedStaff', include: [{ model: User, as: 'user' }] },
      ],
    });
    return serializeClient(profile);
  }
  const customer = await Customer.findByPk(createdId);
  return serializeCustomer(customer);
}

async function updateUser(group, idOrCode, payload) {
  if (!VALID_GROUPS.has(group)) throw ApiError.badRequest(`Invalid user group "${group}"`);

  await sequelize.transaction(async (transaction) => {
    if (group === 'staff') {
      const profile = await resolveByIdOrCode(StaffProfile, idOrCode, 'staffCode', {
        include: [{ model: User, as: 'user' }],
        transaction,
      });

      const nextRole = payload.role && ['ADMIN', 'SUB_ADMIN', 'STAFF'].includes(payload.role)
        ? payload.role
        : profile.user.role;
      const rbacRole =
        nextRole === 'ADMIN' || nextRole === 'SUB_ADMIN'
          ? await RbacRole.findOne({ where: { name: nextRole }, transaction })
          : null;

      const { cleanEmail, cleanPhone } = await ensureUniqueContact({
        email: payload.email !== undefined ? payload.email : profile.user.email,
        phone: payload.phone !== undefined ? payload.phone : profile.user.phone,
        excludeUserId: profile.user.id,
        transaction,
      });

      await profile.user.update(
        {
          name: payload.name ?? profile.user.name,
          email: payload.email !== undefined ? cleanEmail : profile.user.email,
          phone: payload.phone !== undefined ? cleanPhone : profile.user.phone,
          role: nextRole,
          rbacRoleId: rbacRole?.id || null,
          status: payload.status ? normalizeStatus(payload.status) : profile.user.status,
          avatarInitials: payload.name ? getInitials(payload.name) : profile.user.avatarInitials,
        },
        { transaction }
      );

      await profile.update(
        {
          joinedDate: payload.joinedDate ?? profile.joinedDate,
          baseSalary: payload.baseSalary != null ? toNumber(payload.baseSalary) : profile.baseSalary,
          aadhaarNumber: payload.kyc?.aadhaarNumber ?? profile.aadhaarNumber,
          panNumber: payload.kyc?.panNumber ?? profile.panNumber,
          drivingLicense: payload.kyc?.drivingLicense ?? profile.drivingLicense,
          emergencyContact: payload.kyc?.emergencyContact ?? profile.emergencyContact,
          address: payload.kyc?.address ?? profile.address,
          accountNumber: payload.bank?.accountNumber ?? profile.accountNumber,
          bankName: payload.bank?.bankName ?? profile.bankName,
          ifscCode: payload.bank?.ifscCode ?? profile.ifscCode,
          upiId: payload.bank?.upiId ?? profile.upiId,
        },
        { transaction }
      );

      if (Array.isArray(payload.routes)) {
        const routeIds = await resolveRouteIdsByName(payload.routes, transaction);
        await profile.setRoutes(routeIds, { transaction });
      }
      return;
    }

    if (group === 'clients') {
      const profile = await resolveByIdOrCode(ClientProfile, idOrCode, 'clientCode', {
        include: [{ model: User, as: 'user' }],
        transaction,
      });

      const { cleanPhone } = await ensureUniqueContact({
        phone: payload.phone !== undefined ? payload.phone : profile.user.phone,
        excludeUserId: profile.user.id,
        transaction,
      });

      await profile.user.update(
        {
          name: payload.name ?? profile.user.name,
          phone: payload.phone !== undefined ? cleanPhone : profile.user.phone,
          status: payload.status ? normalizeStatus(payload.status) : profile.user.status,
          avatarInitials: payload.name ? getInitials(payload.name) : profile.user.avatarInitials,
        },
        { transaction }
      );

      let assignedStaffId = profile.assignedStaffId;
      if (payload.assignedStaffId !== undefined) {
        if (!payload.assignedStaffId) {
          assignedStaffId = null;
        } else {
          const staff = await resolveByIdOrCode(StaffProfile, payload.assignedStaffId, 'staffCode', { transaction });
          assignedStaffId = staff.id;
        }
      }

      let routeId = profile.routeId;
      if (payload.route) {
        const [route] = await Route.findOrCreate({
          where: { name: payload.route },
          defaults: { code: generateCode('RT'), name: payload.route, isActive: true },
          transaction,
        });
        routeId = route.id;
      }

      await profile.update(
        {
          village: payload.village ?? profile.village,
          routeId,
          assignedStaffId,
          cowsCount: payload.cowsCount != null ? toNumber(payload.cowsCount) : profile.cowsCount,
          cycleType: payload.cycle ? (payload.cycle === '30_DAY' ? 'THIRTY_DAY' : 'FIFTEEN_DAY') : profile.cycleType,
          avgDailyLiters: payload.avgDailyLiters != null ? toNumber(payload.avgDailyLiters) : profile.avgDailyLiters,
          ratePerLiter: payload.ratePerLiter != null ? toNumber(payload.ratePerLiter) : profile.ratePerLiter,
          aadhaarNumber: payload.kyc?.aadhaarNumber ?? profile.aadhaarNumber,
          address: payload.kyc?.address ?? profile.address,
          accountNumber: payload.bank?.accountNumber ?? profile.accountNumber,
          bankName: payload.bank?.bankName ?? profile.bankName,
          ifscCode: payload.bank?.ifscCode ?? profile.ifscCode,
          upiId: payload.bank?.upiId ?? profile.upiId,
        },
        { transaction }
      );
      return;
    }

    const customer = await resolveByIdOrCode(Customer, idOrCode, 'customerCode', { transaction });
    const buyerType = payload.type
      ? payload.type === 'Factory'
        ? 'FACTORY'
        : 'RETAIL_CUSTOMER'
      : customer.buyerType;
    const isMainFactory =
      buyerType === 'FACTORY'
        ? payload.isMainFactory !== undefined
          ? Boolean(payload.isMainFactory)
          : Boolean(customer.isMainFactory)
        : false;

    if (isMainFactory) {
      const existingMain = await Customer.findOne({
        where: { buyerType: 'FACTORY', isMainFactory: true, id: { [Op.ne]: customer.id } },
        transaction,
      });
      if (existingMain) {
        throw ApiError.conflict(
          `Main Factory is already set to "${existingMain.name}" (${existingMain.customerCode}). Only one Main Factory is allowed — uncheck it there first.`
        );
      }
    }

    await customer.update(
      {
        name: payload.name ?? customer.name,
        buyerType,
        isMainFactory,
        phone: payload.phone ?? customer.phone,
        dailyCommitmentL:
          payload.dailyCommitmentL != null ? toNumber(payload.dailyCommitmentL) : customer.dailyCommitmentL,
        factoryRatePerLiter:
          buyerType === 'FACTORY'
            ? payload.factoryRatePerLiter != null
              ? toNumber(payload.factoryRatePerLiter)
              : customer.factoryRatePerLiter
            : null,
        creditTerms: payload.creditTerms ?? customer.creditTerms,
        gstNumber: payload.gstNumber ?? customer.gstNumber,
        address: payload.address ?? customer.address,
        status: payload.status
          ? normalizeStatus(payload.status) === 'INACTIVE'
            ? 'INACTIVE'
            : 'ACTIVE'
          : customer.status,
        accountNumber: payload.bank?.accountNumber ?? customer.accountNumber,
        bankName: payload.bank?.bankName ?? customer.bankName,
        ifscCode: payload.bank?.ifscCode ?? customer.ifscCode,
      },
      { transaction }
    );
  });

  if (group === 'staff') {
    const updated = await resolveByIdOrCode(StaffProfile, idOrCode, 'staffCode', {
      include: [
        { model: User, as: 'user' },
        { model: Route, as: 'routes', through: { attributes: [] } },
      ],
    });
    return serializeStaff(updated);
  }
  if (group === 'clients') {
    const updated = await resolveByIdOrCode(ClientProfile, idOrCode, 'clientCode', {
      include: [
        { model: User, as: 'user' },
        { model: Route, as: 'route' },
        { model: StaffProfile, as: 'assignedStaff', include: [{ model: User, as: 'user' }] },
      ],
    });
    return serializeClient(updated);
  }
  const updated = await resolveByIdOrCode(Customer, idOrCode, 'customerCode');
  return serializeCustomer(updated);
}

async function deleteUser(group, idOrCode) {
  if (!VALID_GROUPS.has(group)) throw ApiError.badRequest(`Invalid user group "${group}"`);

  return sequelize.transaction(async (transaction) => {
    if (group === 'staff') {
      const profile = await resolveByIdOrCode(StaffProfile, idOrCode, 'staffCode', { transaction });
      await User.destroy({ where: { id: profile.userId }, transaction });
      return { id: profile.staffCode, deleted: true };
    }
    if (group === 'clients') {
      const profile = await resolveByIdOrCode(ClientProfile, idOrCode, 'clientCode', { transaction });
      await User.destroy({ where: { id: profile.userId }, transaction });
      return { id: profile.clientCode, deleted: true };
    }
    const customer = await resolveByIdOrCode(Customer, idOrCode, 'customerCode', { transaction });
    await customer.destroy({ transaction });
    return { id: customer.customerCode, deleted: true };
  });
}

async function listCustomerPayments(customerIdOrCode) {
  const customer = await resolveByIdOrCode(Customer, customerIdOrCode, 'customerCode');
  const payments = await CustomerPayment.findAll({
    where: { customerId: customer.id },
    include: [
      { model: StaffProfile, as: 'collectedByStaff', include: [{ model: User, as: 'user', attributes: ['name'] }] },
    ],
    order: [['paymentDate', 'DESC'], ['id', 'DESC']],
  });

  return payments.map((p) => ({
    id: p.id,
    customerCode: customer.customerCode,
    customerName: customer.name,
    paymentDate: p.paymentDate,
    amount: toNumber(p.amount),
    paymentMode: p.paymentMode === 'HAND_CASH' ? 'Hand Cash' : 'Bank / UPI',
    referenceNo: p.referenceNo || '',
    collectedBy: p.collectedByStaff?.user?.name || '',
    notes: p.notes || '',
  }));
}

async function recordCustomerPayment(customerIdOrCode, payload, userId) {
  const amount = roundMoney(payload.amount);
  if (amount <= 0) throw ApiError.badRequest('Payment amount must be greater than zero');

  const paymentDate = payload.paymentDate || todayISO();
  const isCash = String(payload.paymentMode || '').toLowerCase() === 'hand cash';
  const paymentMode = isCash ? 'HAND_CASH' : 'BANK_UPI';

  return sequelize.transaction(async (transaction) => {
    const customer = await resolveByIdOrCode(Customer, customerIdOrCode, 'customerCode', { transaction });
    const prevReceivable = toNumber(customer.outstandingReceivable);
    const nextReceivable = roundMoney(Math.max(0, prevReceivable - amount));

    const payment = await CustomerPayment.create(
      {
        customerId: customer.id,
        paymentDate,
        amount,
        paymentMode,
        referenceNo: payload.referenceNo || null,
        notes: payload.notes || null,
      },
      { transaction }
    );

    await customer.update({ outstandingReceivable: nextReceivable }, { transaction });

    await LedgerTransaction.create(
      {
        txnCode: generateCode('TXN'),
        txnDate: paymentDate,
        accountName: isCash ? 'Petty Cashbook' : 'HDFC Operating A/c',
        paymentMode,
        category: customer.buyerType === 'FACTORY' ? 'Factory Revenue' : 'Customer Sales',
        sourceModule: customer.buyerType === 'FACTORY' ? 'Factory Sales' : 'Customer Sales',
        description: `Payment Received (${isCash ? 'Hand Cash' : 'Bank / UPI'}) — ${customer.name}`,
        type: 'CREDIT',
        amount,
        status: 'CLEARED',
        referenceType: 'CUSTOMER_PAYMENT',
        referenceId: payment.id,
        createdByUserId: userId,
      },
      { transaction }
    );

    await recordAudit({
      entityType: 'Customer',
      entityId: customer.customerCode,
      action: 'PAYMENT',
      editedByUserId: userId,
      oldValue: { outstandingReceivable: prevReceivable },
      newValue: { outstandingReceivable: nextReceivable, receivedAmount: amount, paymentMode },
      transaction,
    });

    return {
      id: payment.id,
      customerCode: customer.customerCode,
      outstandingReceivable: nextReceivable,
      receivedAmount: amount,
      paymentDate,
      paymentMode: isCash ? 'Hand Cash' : 'Bank / UPI',
    };
  });
}

module.exports = {
  listByGroup,
  createUser,
  updateUser,
  deleteUser,
  listCustomerPayments,
  recordCustomerPayment,
};

import axiosInstance from './axiosInstance';
import {
  INITIAL_ROLES,
  MOCK_DASHBOARD,
  MOCK_ENQUIRIES,
  MOCK_FEED_INVENTORY,
  MOCK_LEDGER,
  MOCK_LOAN_FEED_LEDGER,
  MOCK_PROCUREMENT_LOGS,
  MOCK_RECENT_FEED_DISBURSED,
  MOCK_REPORTS,
  MOCK_SALES_LOGS,
  MOCK_SETTINGS,
  MOCK_SETTLEMENTS,
  MOCK_SHRINKAGE_LOGS,
  MOCK_STAFF_PAYROLL,
  MOCK_USERS,
} from './mockData';

const USE_MOCK_FALLBACK = import.meta.env.VITE_USE_MOCK_FALLBACK !== 'false';

function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore malformed JSON
  }
  return structuredClone(fallback);
}

function writeStore(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
  return data;
}

const KEYS = {
  ENQUIRIES: 'mtcrm_enquiries_v3',
  LEDGER: 'mtcrm_ledger_v3',
  FEED: 'mtcrm_feed_v3',
  FEED_DISBURSED: 'mtcrm_feed_disbursed_v3',
  STAFF_PAYROLL: 'mtcrm_staff_payroll_v4',
  LOAN_FEED: 'mtcrm_loan_feed_v3',
  RBAC_ROLES: 'mtcrm_rbac_roles_v2',
};

async function withFallback(requestFn, fallbackFn) {
  try {
    const res = await requestFn();
    return res.data;
  } catch (err) {
    if (USE_MOCK_FALLBACK && (!err.response || err.response.status >= 500 || err.code === 'ERR_NETWORK')) {
      return fallbackFn();
    }
    throw err;
  }
}

export const authService = {
  async login({ email, password }) {
    return withFallback(
      () => axiosInstance.post('/auth/login', { email, password }),
      () => {
        const lower = (email || '').toLowerCase();
        const roleMatch = lower.includes('subadmin')
          ? 'SUB_ADMIN'
          : lower.includes('staff')
            ? 'STAFF'
            : lower.includes('client')
              ? 'CLIENT'
              : 'ADMIN';

        return {
          accessToken: 'demo-jwt-access-token',
          refreshToken: 'demo-jwt-refresh-token',
          user: {
            id: roleMatch === 'SUB_ADMIN' ? 'ST-03' : 'ST-01',
            name:
              roleMatch === 'SUB_ADMIN'
                ? 'Divya Bharathi'
                : roleMatch === 'STAFF'
                  ? 'Arjun Prakash'
                  : roleMatch === 'CLIENT'
                    ? 'Ramasamy Dairy Farm'
                    : 'Karthik Velan',
            email: email || 'karthik@milktransportcrm.in',
            role: roleMatch,
            avatarInitials:
              roleMatch === 'SUB_ADMIN'
                ? 'DB'
                : roleMatch === 'STAFF'
                  ? 'AP'
                  : roleMatch === 'CLIENT'
                    ? 'RD'
                    : 'KV',
          },
        };
      }
    );
  },

  async fetchProfile() {
    return withFallback(
      () => axiosInstance.get('/auth/me'),
      () => null
    );
  },
};

export const dashboardService = {
  getOverview: () =>
    withFallback(
      () => axiosInstance.get('/dashboard/overview'),
      () => structuredClone(MOCK_DASHBOARD)
    ),
};

export const milkReportService = {
  getProcurementLogs: () =>
    withFallback(
      () => axiosInstance.get('/milk-reports/procurement'),
      () => structuredClone(MOCK_PROCUREMENT_LOGS)
    ),
  createProcurementLog: (payload) =>
    withFallback(
      () => axiosInstance.post('/milk-reports/procurement', payload),
      () => ({ id: `PR-${Math.floor(906 + Math.random() * 90)}`, ...payload })
    ),
  getSalesLogs: () =>
    withFallback(
      () => axiosInstance.get('/milk-reports/sales'),
      () => structuredClone(MOCK_SALES_LOGS)
    ),
  createSalesLog: (payload) =>
    withFallback(
      () => axiosInstance.post('/milk-reports/sales', payload),
      () => ({ id: `SL-${Math.floor(405 + Math.random() * 90)}`, ...payload })
    ),
  getShrinkageLogs: () =>
    withFallback(
      () => axiosInstance.get('/milk-reports/shrinkage'),
      () => structuredClone(MOCK_SHRINKAGE_LOGS)
    ),
};

export const enquiryService = {
  list: () =>
    withFallback(
      () => axiosInstance.get('/enquiries'),
      () => readStore(KEYS.ENQUIRIES, MOCK_ENQUIRIES)
    ),
  decide: (id, status, remarks, details = null) =>
    withFallback(
      () => axiosInstance.patch(`/enquiries/${id}`, { status, remarks, details }),
      () => {
        const list = readStore(KEYS.ENQUIRIES, MOCK_ENQUIRIES);
        const target = list.find((e) => e.id === id);
        const updated = list.map((e) =>
          e.id === id
            ? {
                ...e,
                status,
                remarks,
                ...(details?.packetCount ? { packetCount: details.packetCount } : {}),
                ...(details?.approvedAmount != null ? { amount: details.approvedAmount } : {}),
                ...(details?.feedName
                  ? { itemDetail: `${details.packetCount} Bags × ${details.feedName}` }
                  : {}),
              }
            : e
        );
        writeStore(KEYS.ENQUIRIES, updated);
        if (status === 'Approved' && target) {
          accountService.postEnquiryApproval(target, details);
        }
        return { id, status, remarks, details };
      }
    ),
  create: (payload) =>
    withFallback(
      () => axiosInstance.post('/enquiries', payload),
      () => {
        const list = readStore(KEYS.ENQUIRIES, MOCK_ENQUIRIES);
        const created = { id: `ENQ-${Math.floor(305 + Math.random() * 90)}`, status: 'Pending', ...payload };
        writeStore(KEYS.ENQUIRIES, [created, ...list]);
        return created;
      }
    ),
};

export const userService = {
  listByGroup: () =>
    withFallback(
      () => axiosInstance.get('/users'),
      () => structuredClone(MOCK_USERS)
    ),
  createUser: (group, payload) =>
    withFallback(
      () => axiosInstance.post(`/users/${group}`, payload),
      () => ({ id: `${group.slice(0, 2).toUpperCase()}-${Math.floor(300 + Math.random() * 99)}`, ...payload })
    ),
  updateUser: (group, id, payload) =>
    withFallback(
      () => axiosInstance.put(`/users/${group}/${id}`, payload),
      () => ({ id, ...payload })
    ),
  deleteUser: (group, id) =>
    withFallback(
      () => axiosInstance.delete(`/users/${group}/${id}`),
      () => ({ id, deleted: true })
    ),
};

export const paymentService = {
  listSettlements: (params) =>
    withFallback(
      () => axiosInstance.get('/payments/settlements', { params }),
      () => structuredClone(MOCK_SETTLEMENTS)
    ),
  markPaid: (id, utrNumber, settledPendingIds = []) =>
    withFallback(
      () => axiosInstance.post(`/payments/settlements/${id}/pay`, { utrNumber, settledPendingIds }),
      () => ({
        id,
        status: 'Paid',
        paidAt: new Date().toISOString().slice(0, 10),
        utrNumber,
        settledPendingIds,
      })
    ),
};

export const accountService = {
  getLedger: () =>
    withFallback(
      () => axiosInstance.get('/accounts/ledger'),
      () => readStore(KEYS.LEDGER, MOCK_LEDGER)
    ),
  addLedgerEntry: (payload) =>
    withFallback(
      () => axiosInstance.post('/accounts/ledger', payload),
      () => {
        const list = readStore(KEYS.LEDGER, MOCK_LEDGER);
        const created = {
          id: `TXN-${Math.floor(9022 + Math.random() * 900)}`,
          status: 'Cleared',
          paymentMode: payload.paymentMode || 'Bank / UPI',
          sourceModule: payload.sourceModule || payload.category || 'Operations',
          ...payload,
        };
        writeStore(KEYS.LEDGER, [created, ...list]);
        return created;
      }
    ),
  getFeedInventory: () =>
    withFallback(
      () => axiosInstance.get('/accounts/feed-inventory'),
      () => readStore(KEYS.FEED, MOCK_FEED_INVENTORY)
    ),
  restockFeed: (id, addedBags) =>
    withFallback(
      () => axiosInstance.patch(`/accounts/feed-inventory/${id}/restock`, { addedBags }),
      () => {
        const list = readStore(KEYS.FEED, MOCK_FEED_INVENTORY);
        const target = list.find((f) => f.id === id);
        const nextList = list.map((f) => (f.id === id ? { ...f, stockBags: f.stockBags + addedBags } : f));
        writeStore(KEYS.FEED, nextList);
        if (target) {
          const cost = addedBags * Number(target.unitCost || 0);
          const ledger = readStore(KEYS.LEDGER, MOCK_LEDGER);
          writeStore(KEYS.LEDGER, [
            {
              id: `TXN-${Math.floor(9022 + Math.random() * 900)}`,
              date: new Date().toISOString().slice(0, 10),
              account: 'Feed Warehouse',
              paymentMode: 'Bank / UPI',
              category: 'Inventory Expense',
              sourceModule: 'Inventory',
              description: `Feed Restock — ${addedBags} Bags × ${target.name}`,
              type: 'DEBIT',
              amount: cost,
              status: 'Cleared',
            },
            ...ledger,
          ]);
        }
        return { id, addedBags };
      }
    ),
  getRecentFeedDisbursed: () =>
    withFallback(
      () => axiosInstance.get('/accounts/feed-disbursed'),
      () => readStore(KEYS.FEED_DISBURSED, MOCK_RECENT_FEED_DISBURSED)
    ),
  getStaffPayroll: () =>
    withFallback(
      () => axiosInstance.get('/accounts/staff-payroll'),
      () => readStore(KEYS.STAFF_PAYROLL, MOCK_STAFF_PAYROLL)
    ),
  payStaffSalary: (id, paymentMode = 'Bank / UPI', customLoanDeduction = null, customAdvanceDeduction = null) =>
    withFallback(
      () =>
        axiosInstance.post(`/accounts/staff-payroll/${id}/pay`, {
          paymentMode,
          loanDeduction: customLoanDeduction,
          advanceDeduction: customAdvanceDeduction,
        }),
      () => {
        const list = readStore(KEYS.STAFF_PAYROLL, MOCK_STAFF_PAYROLL);
        const target = list.find((s) => s.id === id);
        const today = new Date().toISOString().slice(0, 10);
        const loanDed =
          customLoanDeduction !== null ? Number(customLoanDeduction) : Number(target?.loanDeduction || 0);
        const advDed =
          customAdvanceDeduction !== null ? Number(customAdvanceDeduction) : Number(target?.advanceDeduction || 0);
        const netSalary = Math.max(0, Number(target?.baseSalary || 0) - loanDed - advDed);

        const updated = list.map((s) =>
          s.id === id
            ? {
                ...s,
                loanDeduction: loanDed,
                advanceDeduction: advDed,
                netSalary,
                status: 'Paid',
                paidAt: today,
                paymentMode,
              }
            : s
        );
        writeStore(KEYS.STAFF_PAYROLL, updated);
        if (target && target.status !== 'Paid') {
          const ledger = readStore(KEYS.LEDGER, MOCK_LEDGER);
          writeStore(KEYS.LEDGER, [
            {
              id: `TXN-${Math.floor(9022 + Math.random() * 900)}`,
              date: today,
              account: paymentMode === 'Hand Cash' ? 'Petty Cashbook' : 'HDFC Operating A/c',
              paymentMode,
              category: 'Staff Salary',
              sourceModule: 'Staff Salary',
              description: `Salary Paid — ${target.staffName} (${target.month}, Deducted ₹${loanDed + advDed})`,
              type: 'DEBIT',
              amount: netSalary,
              status: 'Cleared',
            },
            ...ledger,
          ]);
        }
        return { id, status: 'Paid', paidAt: today, paymentMode, netSalary };
      }
    ),
  getLoanFeedAccounts: () =>
    withFallback(
      () => axiosInstance.get('/accounts/loan-feed'),
      () => readStore(KEYS.LOAN_FEED, MOCK_LOAN_FEED_LEDGER)
    ),
  updateCycleDeduction: (id, cycleDeductionAmount) =>
    withFallback(
      () => axiosInstance.patch(`/accounts/loan-feed/${id}/deduction`, { cycleDeductionAmount }),
      () => {
        const list = readStore(KEYS.LOAN_FEED, MOCK_LOAN_FEED_LEDGER);
        const updated = list.map((item) =>
          item.id === id
            ? { ...item, cycleDeductionAmount: Math.max(0, Number(cycleDeductionAmount || 0)) }
            : item
        );
        writeStore(KEYS.LOAN_FEED, updated);
        return { id, cycleDeductionAmount };
      }
    ),
  recordThirdPartyCowFoodPurchase: ({
    clientName,
    dealerName,
    feedName,
    packetCount,
    unitPrice,
    cycleDeductionAmount,
    paymentMode = 'Cycle Deduction',
    route = 'Assigned Route',
  }) => {
    const today = new Date().toISOString().slice(0, 10);
    const packets = Number(packetCount || 1);
    const rate = Number(unitPrice || 0);
    const totalAmount = packets * rate;
    const isHandCash = paymentMode === 'Hand Cash';
    const cycleDed = isHandCash ? totalAmount : Number(cycleDeductionAmount ?? totalAmount);

    const disbursed = readStore(KEYS.FEED_DISBURSED, MOCK_RECENT_FEED_DISBURSED);
    writeStore(KEYS.FEED_DISBURSED, [
      {
        id: `FD-DIS-${Date.now().toString().slice(-4)}`,
        clientName,
        dealerName,
        route,
        feedName,
        bags: packets,
        unitPrice: rate,
        totalAmount,
        date: today,
        note: isHandCash ? 'Paid by Hand Cash' : `Deduct ₹${cycleDed}/cycle`,
      },
      ...disbursed,
    ]);

    const loanFeedList = readStore(KEYS.LOAN_FEED, MOCK_LOAN_FEED_LEDGER);
    writeStore(KEYS.LOAN_FEED, [
      {
        id: `LF-${Math.floor(105 + Math.random() * 800)}`,
        date: today,
        partyType: 'Client',
        partyName: clientName,
        dealerName,
        category: 'Cow Food',
        itemDetail: `${packets} Bags × ${feedName} from ${dealerName}`,
        packetCount: packets,
        unitPrice: rate,
        totalAmount,
        cycleDeductionAmount: cycleDed,
        recoveredAmount: isHandCash ? totalAmount : 0,
        pendingBalance: isHandCash ? 0 : totalAmount,
        settlementMode: paymentMode,
        status: isHandCash ? 'Settled' : 'Active',
      },
      ...loanFeedList,
    ]);

    const ledger = readStore(KEYS.LEDGER, MOCK_LEDGER);
    writeStore(KEYS.LEDGER, [
      {
        id: `TXN-${Math.floor(9022 + Math.random() * 900)}`,
        date: today,
        account: isHandCash ? 'Petty Cashbook' : dealerName,
        paymentMode,
        category: isHandCash ? 'Feed Sale (Hand Cash)' : 'Cow Food Credit Issue',
        sourceModule: 'Cow Food',
        description: `${clientName} bought ${packets} ${feedName} from ${dealerName}`,
        type: isHandCash ? 'CREDIT' : 'DEBIT',
        amount: totalAmount,
        status: 'Cleared',
      },
      ...ledger,
    ]);

    return { clientName, dealerName, feedName, packets, totalAmount };
  },
  recordRecovery: (id, amount, paymentMode = 'Hand Cash') =>
    withFallback(
      () => axiosInstance.post(`/accounts/loan-feed/${id}/recover`, { amount, paymentMode }),
      () => {
        const list = readStore(KEYS.LOAN_FEED, MOCK_LOAN_FEED_LEDGER);
        const target = list.find((item) => item.id === id);
        const today = new Date().toISOString().slice(0, 10);
        const nextList = list.map((item) => {
          if (item.id !== id) return item;
          const nextRecovered = Number(item.recoveredAmount || 0) + Number(amount || 0);
          const nextPending = Math.max(0, Number(item.totalAmount || 0) - nextRecovered);
          return {
            ...item,
            recoveredAmount: nextRecovered,
            pendingBalance: nextPending,
            status: nextPending === 0 ? 'Settled' : 'Partial',
          };
        });
        writeStore(KEYS.LOAN_FEED, nextList);
        if (target) {
          const ledger = readStore(KEYS.LEDGER, MOCK_LEDGER);
          writeStore(KEYS.LEDGER, [
            {
              id: `TXN-${Math.floor(9022 + Math.random() * 900)}`,
              date: today,
              account: paymentMode === 'Hand Cash' ? 'Petty Cashbook' : 'HDFC Operating A/c',
              paymentMode,
              category: 'Feed & Loan Recovery',
              sourceModule: 'Recovery',
              description: `${target.category} Recovery — ${target.partyName}`,
              type: 'CREDIT',
              amount: Number(amount || 0),
              status: 'Cleared',
            },
            ...ledger,
          ]);
        }
        return { id, amount, paymentMode };
      }
    ),
  postEnquiryApproval: (enquiry, details = {}) => {
    const today = new Date().toISOString().slice(0, 10);
    const amount = Number(details?.approvedAmount ?? enquiry.amount ?? 0);
    const paymentMode = details?.paymentMode || 'Cycle Deduction';

    if (enquiry.category === 'Cow Food') {
      accountService.recordThirdPartyCowFoodPurchase({
        clientName: enquiry.clientName,
        dealerName: details?.dealerName || 'AVS Cow Store',
        feedName: details?.feedName || enquiry.itemDetail,
        packetCount: details?.packetCount || 1,
        unitPrice: details?.unitPrice || amount,
        cycleDeductionAmount: details?.cycleDeductionAmount ?? amount,
        paymentMode,
        route: details?.route || 'Assigned Route',
      });
      return;
    }

    // Loan or Advance (in-house finance only)
    const ledger = readStore(KEYS.LEDGER, MOCK_LEDGER);
    const loanFeedList = readStore(KEYS.LOAN_FEED, MOCK_LOAN_FEED_LEDGER);
    const cycleDed = Number(details?.cycleDeductionAmount ?? Math.round(amount / 4));

    writeStore(KEYS.LOAN_FEED, [
      {
        id: `LF-${Math.floor(105 + Math.random() * 800)}`,
        date: today,
        partyType: 'Client',
        partyName: enquiry.clientName,
        dealerName: 'In-House Finance',
        category: enquiry.category,
        itemDetail: enquiry.itemDetail,
        packetCount: 0,
        unitPrice: 0,
        totalAmount: amount,
        cycleDeductionAmount: cycleDed,
        recoveredAmount: 0,
        pendingBalance: amount,
        settlementMode: 'Cycle Deduction',
        status: 'Active',
      },
      ...loanFeedList,
    ]);

    writeStore(KEYS.LEDGER, [
      {
        id: `TXN-${Math.floor(9022 + Math.random() * 900)}`,
        date: today,
        account: paymentMode === 'Hand Cash' ? 'Petty Cashbook' : 'HDFC Operating A/c',
        paymentMode,
        category: 'Loan Advance',
        sourceModule: 'Loan & Advance',
        description: `${enquiry.category} Approved — ${enquiry.clientName} (${enquiry.itemDetail})`,
        type: 'DEBIT',
        amount,
        status: 'Cleared',
      },
      ...ledger,
    ]);
  },
};

export const reportService = {
  getAnalytics: () =>
    withFallback(
      () => axiosInstance.get('/reports/analytics'),
      () => structuredClone(MOCK_REPORTS)
    ),
};

export const rbacService = {
  getRoles: () =>
    withFallback(
      () => axiosInstance.get('/rbac/roles'),
      () => readStore(KEYS.RBAC_ROLES, INITIAL_ROLES)
    ),
  updateRolePermissions: (roleId, permissions) =>
    withFallback(
      () => axiosInstance.put(`/rbac/roles/${roleId}/permissions`, { permissions }),
      () => {
        const list = readStore(KEYS.RBAC_ROLES, INITIAL_ROLES);
        writeStore(
          KEYS.RBAC_ROLES,
          list.map((r) => (r.id === roleId ? { ...r, permissions } : r))
        );
        return { roleId, permissions };
      }
    ),
};

const SETTINGS_STORAGE_KEY = 'mtcrm_settings';

export const settingsService = {
  getSettings: () =>
    withFallback(
      () => axiosInstance.get('/settings'),
      () => {
        try {
          const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
          if (saved) return JSON.parse(saved);
        } catch {
          // ignore invalid JSON
        }
        return structuredClone(MOCK_SETTINGS);
      }
    ),
  saveSettings: (payload) =>
    withFallback(
      () => axiosInstance.put('/settings', payload),
      () => {
        try {
          localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(payload));
        } catch {
          // ignore storage quota errors
        }
        return payload;
      }
    ),
};

import axiosInstance from './axiosInstance';

export const authService = {
  async login({ email, password, portal = 'admin' }) {
    const res = await axiosInstance.post('/auth/login', { email, password, portal });
    return res.data;
  },

  async fetchProfile() {
    const res = await axiosInstance.get('/auth/me');
    return res.data;
  },
};

export const dashboardService = {
  async getOverview() {
    const res = await axiosInstance.get('/dashboard/overview');
    return res.data;
  },
};

export const milkReportService = {
  async getProcurementLogs(params) {
    const res = await axiosInstance.get('/milk-reports/procurement', { params });
    return res.data;
  },
  async createProcurementLog(payload) {
    const res = await axiosInstance.post('/milk-reports/procurement', payload);
    return res.data;
  },
  async getSalesLogs(params) {
    const res = await axiosInstance.get('/milk-reports/sales', { params });
    return res.data;
  },
  async createSalesLog(payload) {
    const res = await axiosInstance.post('/milk-reports/sales', payload);
    return res.data;
  },
  async getShrinkageLogs(params) {
    const res = await axiosInstance.get('/milk-reports/shrinkage', { params });
    return res.data;
  },
  async reconcileShrinkage(date) {
    const res = await axiosInstance.post('/milk-reports/shrinkage/reconcile', { date });
    return res.data;
  },
  async getDispatchBalance(date) {
    const res = await axiosInstance.get('/milk-reports/dispatch-balance', {
      params: date ? { date } : undefined,
    });
    return res.data;
  },
  async dispatchMainFactory(payload) {
    const res = await axiosInstance.post('/milk-reports/dispatch-main-factory', payload);
    return res.data;
  },
};

export const enquiryService = {
  async list() {
    const res = await axiosInstance.get('/enquiries');
    return res.data;
  },
  async decide(id, status, remarks, details = null) {
    const res = await axiosInstance.patch(`/enquiries/${id}`, { status, remarks, details });
    window.dispatchEvent(new CustomEvent('mtcrm:enquiries-updated'));
    return res.data;
  },
  async create(payload) {
    const res = await axiosInstance.post('/enquiries', payload);
    window.dispatchEvent(new CustomEvent('mtcrm:enquiries-updated'));
    return res.data;
  },
};

export const userService = {
  async listByGroup() {
    const res = await axiosInstance.get('/users');
    return res.data;
  },
  async createUser(group, payload) {
    const res = await axiosInstance.post(`/users/${group}`, payload);
    return res.data;
  },
  async updateUser(group, id, payload) {
    const res = await axiosInstance.put(`/users/${group}/${id}`, payload);
    return res.data;
  },
  async deleteUser(group, id) {
    const res = await axiosInstance.delete(`/users/${group}/${id}`);
    return res.data;
  },
  async listCustomerPayments(id) {
    const res = await axiosInstance.get(`/users/customers/${id}/payments`);
    return res.data;
  },
  async recordCustomerPayment(id, payload) {
    const res = await axiosInstance.post(`/users/customers/${id}/payments`, payload);
    return res.data;
  },
};

export const routeService = {
  async list() {
    const res = await axiosInstance.get('/routes');
    return res.data;
  },
  async create(payload) {
    const res = await axiosInstance.post('/routes', payload);
    return res.data;
  },
  async update(id, payload) {
    const res = await axiosInstance.put(`/routes/${id}`, payload);
    return res.data;
  },
  async remove(id) {
    const res = await axiosInstance.delete(`/routes/${id}`);
    return res.data;
  },
};

export const paymentService = {
  async listSettlements(params) {
    const res = await axiosInstance.get('/payments/settlements', { params });
    return res.data;
  },
  async listStaffPayrolls() {
    const res = await axiosInstance.get('/payments/staff-payrolls');
    return res.data;
  },
  async generateSettlements(payload = {}) {
    const res = await axiosInstance.post('/payments/settlements/generate', payload);
    return res.data;
  },
  async markPaid(id, utrNumber, settledPendingIds = [], deductions = {}) {
    const res = await axiosInstance.post(`/payments/settlements/${id}/pay`, {
      utrNumber,
      settledPendingIds,
      ...deductions,
    });
    return res.data;
  },
  async sendClientPayslipMail(id, payload = {}) {
    const res = await axiosInstance.post(`/payments/settlements/${id}/send-mail`, payload);
    return res.data;
  },
  async sendStaffPayslipMail(id, payload = {}) {
    const res = await axiosInstance.post(`/payments/staff-payrolls/${id}/send-mail`, payload);
    return res.data;
  },
  async sendBulkPayslips(payload = {}) {
    const res = await axiosInstance.post('/payments/send-bulk-mail', payload);
    return res.data;
  },
};

export const accountService = {
  async getLedger() {
    const res = await axiosInstance.get('/accounts/ledger');
    return res.data;
  },
  async addLedgerEntry(payload) {
    const res = await axiosInstance.post('/accounts/ledger', payload);
    return res.data;
  },
  async getFeedInventory() {
    const res = await axiosInstance.get('/accounts/feed-inventory');
    return res.data;
  },
  async getRecentFeedDisbursed() {
    const res = await axiosInstance.get('/accounts/feed-disbursed');
    return res.data;
  },
  async getStaffPayroll() {
    const res = await axiosInstance.get('/accounts/staff-payroll');
    return res.data;
  },
  async generateStaffPayroll(payload = {}) {
    const res = await axiosInstance.post('/accounts/staff-payroll/generate', payload);
    return res.data;
  },
  async payStaffSalary(id, paymentMode = 'Bank / UPI', customLoanDeduction = null, customAdvanceDeduction = null) {
    const res = await axiosInstance.post(`/accounts/staff-payroll/${id}/pay`, {
      paymentMode,
      loanDeduction: customLoanDeduction,
      advanceDeduction: customAdvanceDeduction,
    });
    return res.data;
  },
  async getLoanFeedAccounts() {
    const res = await axiosInstance.get('/accounts/loan-feed');
    return res.data;
  },
  async updateCycleDeduction(id, cycleDeductionAmount) {
    const res = await axiosInstance.patch(`/accounts/loan-feed/${id}/deduction`, {
      cycleDeductionAmount,
    });
    return res.data;
  },
  async recordThirdPartyCowFoodPurchase(payload) {
    const res = await axiosInstance.post('/accounts/cow-food-purchase', payload);
    return res.data;
  },
  async recordRecovery(id, amount, paymentMode = 'Hand Cash') {
    const res = await axiosInstance.post(`/accounts/loan-feed/${id}/recover`, {
      amount,
      paymentMode,
    });
    return res.data;
  },
};

export const reportService = {
  async getAnalytics() {
    const res = await axiosInstance.get('/reports/analytics');
    return res.data;
  },
  async getAgingDues() {
    const res = await axiosInstance.get('/reports/aging-dues');
    return res.data;
  },
};

export const rbacService = {
  async getRoles() {
    const res = await axiosInstance.get('/rbac/roles');
    return res.data;
  },
  async updateRolePermissions(roleId, permissions) {
    const res = await axiosInstance.put(`/rbac/roles/${roleId}/permissions`, { permissions });
    return res.data;
  },
};

export const settingsService = {
  async getBranding() {
    const res = await axiosInstance.get('/settings/branding');
    return res.data;
  },
  async getSettings() {
    const res = await axiosInstance.get('/settings');
    return res.data;
  },
  async saveSettings(payload) {
    const res = await axiosInstance.put('/settings', payload);
    window.dispatchEvent(new CustomEvent('mtcrm:settings-updated', { detail: res.data }));
    return res.data;
  },
  async sendTestMail(email) {
    const res = await axiosInstance.post('/settings/test-mail', { email });
    return res.data;
  },
};

export const auditService = {
  async list(params) {
    const res = await axiosInstance.get('/audit-logs', { params });
    return res.data;
  },
};

const express = require('express');
const authRoutes = require('./authRoutes');
const rbacRoutes = require('./rbacRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const milkReportRoutes = require('./milkReportRoutes');
const enquiryRoutes = require('./enquiryRoutes');
const userRoutes = require('./userRoutes');
const paymentRoutes = require('./paymentRoutes');
const accountRoutes = require('./accountRoutes');
const reportRoutes = require('./reportRoutes');
const settingsRoutes = require('./settingsRoutes');
const routeRoutes = require('./routeRoutes');
const auditRoutes = require('./auditRoutes');
const mobileRoutes = require('./mobileRoutes');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'milk-transport-crm-server',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/rbac', rbacRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/milk-reports', milkReportRoutes);
router.use('/enquiries', enquiryRoutes);
router.use('/users', userRoutes);
router.use('/payments', paymentRoutes);
router.use('/accounts', accountRoutes);
router.use('/reports', reportRoutes);
router.use('/settings', settingsRoutes);
router.use('/routes', routeRoutes);
router.use('/audit-logs', auditRoutes);
router.use('/mobile', mobileRoutes);

module.exports = router;

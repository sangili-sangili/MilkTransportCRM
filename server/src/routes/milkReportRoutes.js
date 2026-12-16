const express = require('express');
const milkReportController = require('../controllers/milkReportController');
const { authenticate, requireAdminPanel, authorizeMenu } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticate, requireAdminPanel);

router.get('/procurement', authorizeMenu('milk_reports', 'view'), milkReportController.getProcurement);
router.post('/procurement', authorizeMenu('milk_reports', 'create'), milkReportController.createProcurement);
router.get('/sales', authorizeMenu('milk_reports', 'view'), milkReportController.getSales);
router.post('/sales', authorizeMenu('milk_reports', 'create'), milkReportController.createSale);
router.get('/shrinkage', authorizeMenu('milk_reports', 'view'), milkReportController.getShrinkage);

module.exports = router;

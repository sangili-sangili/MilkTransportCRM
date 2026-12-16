const express = require('express');
const milkReportController = require('../controllers/milkReportController');
const { authenticate, requireAdminPanel, authorizeMenu } = require('../middlewares/auth');
const { validateBody } = require('../middlewares/validate');
const { procurementSchema, salesSchema } = require('../validations/schemas');

const router = express.Router();

router.use(authenticate, requireAdminPanel);

router.get('/procurement', authorizeMenu('milk_reports', 'view'), milkReportController.getProcurement);
router.post(
  '/procurement',
  authorizeMenu('milk_reports', 'create'),
  validateBody(procurementSchema),
  milkReportController.createProcurement
);
router.get('/sales', authorizeMenu('milk_reports', 'view'), milkReportController.getSales);
router.post('/sales', authorizeMenu('milk_reports', 'create'), validateBody(salesSchema), milkReportController.createSale);
router.get('/dispatch-balance', authorizeMenu('milk_reports', 'view'), milkReportController.getDispatchBalance);
router.post(
  '/dispatch-main-factory',
  authorizeMenu('milk_reports', 'create'),
  milkReportController.dispatchMainFactory
);
router.get('/shrinkage', authorizeMenu('milk_reports', 'view'), milkReportController.getShrinkage);
router.post('/shrinkage/reconcile', authorizeMenu('milk_reports', 'create'), milkReportController.reconcileShrinkage);

module.exports = router;

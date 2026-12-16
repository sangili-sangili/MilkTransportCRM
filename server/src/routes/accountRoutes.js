const express = require('express');
const accountController = require('../controllers/accountController');
const { authenticate, requireAdminPanel, authorizeMenu } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticate, requireAdminPanel);

router.get('/ledger', authorizeMenu('accounts', 'view'), accountController.getLedger);
router.post('/ledger', authorizeMenu('accounts', 'create'), accountController.addLedgerEntry);
router.get('/feed-inventory', authorizeMenu('accounts', 'view'), accountController.getFeedInventory);
router.get('/feed-disbursed', authorizeMenu('accounts', 'view'), accountController.getRecentFeedDisbursed);
router.post('/cow-food-purchase', authorizeMenu('accounts', 'create'), accountController.recordCowFoodPurchase);
router.get('/staff-payroll', authorizeMenu('accounts', 'view'), accountController.getStaffPayroll);
router.post('/staff-payroll/:id/pay', authorizeMenu('accounts', 'edit'), accountController.payStaffSalary);
router.get('/loan-feed', authorizeMenu('accounts', 'view'), accountController.getLoanFeedAccounts);
router.patch('/loan-feed/:id/deduction', authorizeMenu('accounts', 'edit'), accountController.updateCycleDeduction);
router.post('/loan-feed/:id/recover', authorizeMenu('accounts', 'edit'), accountController.recordRecovery);

module.exports = router;

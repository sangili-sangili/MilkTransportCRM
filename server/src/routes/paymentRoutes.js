const express = require('express');
const paymentController = require('../controllers/paymentController');
const { authenticate, requireAdminPanel, authorizeMenu } = require('../middlewares/auth');
const { validateBody } = require('../middlewares/validate');
const { settlementPaySchema } = require('../validations/schemas');

const router = express.Router();

router.use(authenticate, requireAdminPanel);

router.get('/settlements', authorizeMenu('payments', 'view'), paymentController.listSettlements);
router.post('/settlements/generate', authorizeMenu('payments', 'create'), paymentController.generateSettlements);
router.post('/settlements/:id/pay', authorizeMenu('payments', 'edit'), validateBody(settlementPaySchema), paymentController.markPaid);
router.post('/settlements/:id/send-mail', authorizeMenu('payments', 'edit'), paymentController.sendClientPayslipMail);

router.get('/staff-payrolls', authorizeMenu('payments', 'view'), paymentController.listStaffPayrolls);
router.post('/staff-payrolls/:id/send-mail', authorizeMenu('payments', 'edit'), paymentController.sendStaffPayslipMail);
router.post('/send-bulk-mail', authorizeMenu('payments', 'edit'), paymentController.sendBulkPayslipMails);

module.exports = router;

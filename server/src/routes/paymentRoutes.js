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

module.exports = router;

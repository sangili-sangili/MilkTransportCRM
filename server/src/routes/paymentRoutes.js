const express = require('express');
const paymentController = require('../controllers/paymentController');
const { authenticate, requireAdminPanel, authorizeMenu } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticate, requireAdminPanel);

router.get('/settlements', authorizeMenu('payments', 'view'), paymentController.listSettlements);
router.post('/settlements/:id/pay', authorizeMenu('payments', 'edit'), paymentController.markPaid);

module.exports = router;

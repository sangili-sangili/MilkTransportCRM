const express = require('express');
const mobileController = require('../controllers/mobileController');
const { authenticate, requireRoles } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticate);

// Staff Mobile Endpoints (STAFF, ADMIN)
router.get('/staff/home', requireRoles('STAFF', 'ADMIN'), mobileController.staffHome);
router.get('/staff/clients/qr/:qrToken', requireRoles('STAFF', 'ADMIN'), mobileController.clientByQr);
router.post('/staff/collections/sync', requireRoles('STAFF', 'ADMIN'), mobileController.syncCollections);
router.post('/staff/customer-delivery', requireRoles('STAFF', 'ADMIN'), mobileController.customerDelivery);

// Client Mobile Endpoints (CLIENT, ADMIN)
router.get('/client/dashboard', requireRoles('CLIENT', 'ADMIN'), mobileController.clientDashboard);
router.get('/client/passbook', requireRoles('CLIENT', 'ADMIN'), mobileController.clientPassbook);
router.get('/client/settlements', requireRoles('CLIENT', 'ADMIN'), mobileController.clientSettlements);
router.post('/client/enquiries', requireRoles('CLIENT', 'ADMIN'), mobileController.submitClientEnquiry);

module.exports = router;

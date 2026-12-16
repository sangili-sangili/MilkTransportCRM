const express = require('express');
const reportController = require('../controllers/reportController');
const { authenticate, requireAdminPanel, authorizeMenu } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticate, requireAdminPanel);

router.get('/analytics', authorizeMenu('reports', 'view'), reportController.getAnalytics);
router.get('/aging-dues', authorizeMenu('reports', 'view'), reportController.getAgingDues);

module.exports = router;

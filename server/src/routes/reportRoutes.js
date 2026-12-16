const express = require('express');
const reportController = require('../controllers/reportController');
const { authenticate, requireAdminPanel, authorizeMenu } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticate, requireAdminPanel);

router.get('/analytics', authorizeMenu('reports', 'view'), reportController.getAnalytics);

module.exports = router;

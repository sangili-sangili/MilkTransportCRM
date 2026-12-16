const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { authenticate, requireAdminPanel, authorizeMenu } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticate, requireAdminPanel);

router.get('/overview', authorizeMenu('dashboard', 'view'), dashboardController.getOverview);

module.exports = router;

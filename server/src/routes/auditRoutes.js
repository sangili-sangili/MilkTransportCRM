const express = require('express');
const auditController = require('../controllers/auditController');
const { authenticate, requireAdminPanel, authorizeMenu } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticate, requireAdminPanel);

router.get('/', authorizeMenu('settings', 'view'), auditController.listAuditLogs);

module.exports = router;

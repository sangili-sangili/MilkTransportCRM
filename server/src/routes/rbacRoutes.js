const express = require('express');
const rbacController = require('../controllers/rbacController');
const { authenticate, requireAdminPanel, authorizeMenu } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticate, requireAdminPanel);

router.get('/roles', rbacController.listRoles);
router.put('/roles/:roleId/permissions', authorizeMenu('rbac', 'edit'), rbacController.updatePermissions);

module.exports = router;

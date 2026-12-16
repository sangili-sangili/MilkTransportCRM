const express = require('express');
const settingsController = require('../controllers/settingsController');
const { authenticate, requireAdminPanel, authorizeMenu } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticate, requireAdminPanel);

router.get('/', settingsController.getSettings);
router.put('/', authorizeMenu('settings', 'edit'), settingsController.saveSettings);

module.exports = router;

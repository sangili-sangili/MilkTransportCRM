const express = require('express');
const settingsController = require('../controllers/settingsController');
const { authenticate, requireAdminPanel, authorizeMenu } = require('../middlewares/auth');
const { validateBody } = require('../middlewares/validate');
const { settingsUpdateSchema } = require('../validations/schemas');

const router = express.Router();

// Public company branding (companyName, companyLogo, companyAddress, contact) for Sidebar & Login
router.get('/branding', settingsController.getBranding);

router.use(authenticate, requireAdminPanel);

router.get('/', settingsController.getSettings);
router.put('/', authorizeMenu('settings', 'edit'), validateBody(settingsUpdateSchema, { partial: true }), settingsController.saveSettings);
router.post('/test-mail', authorizeMenu('settings', 'edit'), settingsController.sendTestMail);

module.exports = router;

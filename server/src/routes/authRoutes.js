const express = require('express');
const authController = require('../controllers/authController');
const { authenticate } = require('../middlewares/auth');
const { authLimiter } = require('../middlewares/rateLimiter');
const { validateBody } = require('../middlewares/validate');
const { loginSchema, refreshSchema } = require('../validations/schemas');

const router = express.Router();

router.post('/login', authLimiter, validateBody(loginSchema), authController.login);
router.post('/refresh', authLimiter, validateBody(refreshSchema), authController.refresh);
router.get('/me', authenticate, authController.getProfile);

module.exports = router;

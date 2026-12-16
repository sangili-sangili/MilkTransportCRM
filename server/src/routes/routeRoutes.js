const express = require('express');
const routeController = require('../controllers/routeController');
const { authenticate, requireAdminPanel, authorizeMenu } = require('../middlewares/auth');
const { validateBody } = require('../middlewares/validate');
const { routeSchema } = require('../validations/schemas');

const router = express.Router();

router.use(authenticate, requireAdminPanel);

router.get('/', authorizeMenu('users', 'view'), routeController.listRoutes);
router.post('/', authorizeMenu('settings', 'edit'), validateBody(routeSchema), routeController.createRoute);
router.put('/:id', authorizeMenu('settings', 'edit'), validateBody(routeSchema, { partial: true }), routeController.updateRoute);
router.delete('/:id', authorizeMenu('settings', 'edit'), routeController.deleteRoute);

module.exports = router;

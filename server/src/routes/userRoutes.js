const express = require('express');
const userController = require('../controllers/userController');
const { authenticate, requireAdminPanel, authorizeMenu } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticate, requireAdminPanel);

router.get('/', authorizeMenu('users', 'view'), userController.listByGroup);
router.post('/:group', authorizeMenu('users', 'create'), userController.createUser);
router.put('/:group/:id', authorizeMenu('users', 'edit'), userController.updateUser);
router.delete('/:group/:id', authorizeMenu('users', 'delete'), userController.deleteUser);

module.exports = router;

const express = require('express');
const userController = require('../controllers/userController');
const ApiError = require('../utils/ApiError');
const { authenticate, requireAdminPanel, authorizeMenu } = require('../middlewares/auth');
const { validateSchema } = require('../middlewares/validate');
const {
  staffSchema,
  clientSchema,
  customerSchema,
  customerPaymentSchema,
} = require('../validations/schemas');
const { validateBody } = require('../middlewares/validate');

const GROUP_SCHEMAS = {
  staff: staffSchema,
  clients: clientSchema,
  customers: customerSchema,
};

function validateUserGroup({ partial = false } = {}) {
  return (req, _res, next) => {
    const schema = GROUP_SCHEMAS[req.params.group];
    if (!schema) {
      return next(ApiError.badRequest(`Invalid user group "${req.params.group}"`));
    }
    const errors = validateSchema(req.body || {}, schema, { partial });
    if (errors.length > 0) {
      return next(ApiError.badRequest(errors[0].message, errors));
    }
    return next();
  };
}

const router = express.Router();

router.use(authenticate, requireAdminPanel);

router.get('/', authorizeMenu('users', 'view'), userController.listByGroup);
router.get('/customers/:id/payments', authorizeMenu('users', 'view'), userController.listCustomerPayments);
router.post(
  '/customers/:id/payments',
  authorizeMenu('users', 'edit'),
  validateBody(customerPaymentSchema),
  userController.recordCustomerPayment
);
router.post('/:group', authorizeMenu('users', 'create'), validateUserGroup({ partial: false }), userController.createUser);
router.put('/:group/:id', authorizeMenu('users', 'edit'), validateUserGroup({ partial: true }), userController.updateUser);
router.delete('/:group/:id', authorizeMenu('users', 'delete'), userController.deleteUser);

module.exports = router;

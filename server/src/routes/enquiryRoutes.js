const express = require('express');
const enquiryController = require('../controllers/enquiryController');
const { authenticate, requireAdminPanel, authorizeMenu } = require('../middlewares/auth');
const { validateBody } = require('../middlewares/validate');
const { enquiryCreateSchema, enquiryDecideSchema } = require('../validations/schemas');

const router = express.Router();

router.use(authenticate, requireAdminPanel);

router.get('/', authorizeMenu('enquiries', 'view'), enquiryController.list);
router.post('/', authorizeMenu('enquiries', 'create'), validateBody(enquiryCreateSchema), enquiryController.create);
router.patch('/:id', authorizeMenu('enquiries', 'approve'), validateBody(enquiryDecideSchema), enquiryController.decide);

module.exports = router;

const express = require('express');
const enquiryController = require('../controllers/enquiryController');
const { authenticate, requireAdminPanel, authorizeMenu } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticate, requireAdminPanel);

router.get('/', authorizeMenu('enquiries', 'view'), enquiryController.list);
router.post('/', authorizeMenu('enquiries', 'create'), enquiryController.create);
router.patch('/:id', authorizeMenu('enquiries', 'approve'), enquiryController.decide);

module.exports = router;

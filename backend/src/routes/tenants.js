const { Router } = require('express');
const { body, param } = require('express-validator');
const { handleValidation } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const tenantController = require('../controllers/tenantController');

const router = Router();

router.use(authenticate('admin'));

router.get('/', tenantController.list);

router.get(
  '/:id',
  [param('id').isInt()],
  handleValidation,
  tenantController.getById
);

router.post(
  '/register',
  [
    body('name').notEmpty().withMessage('Name is required').trim().isLength({ max: 100 }).withMessage('Name must be under 100 characters'),
    body('phone').notEmpty().withMessage('Phone is required').matches(/^(\+?254|0)[\d\s\-]{9,12}$/).withMessage('Phone must be a valid Kenyan number (e.g. 0712345678 or +254712345678)'),
    body('email').optional().isEmail().withMessage('Invalid email format').normalizeEmail(),
    body('houseId').isInt().withMessage('Select a valid house'),
    body('pin').optional({ values: 'falsy' }).isLength({ min: 4, max: 10 }).withMessage('PIN must be 4-10 digits').isNumeric().withMessage('PIN must contain only numbers'),
  ],
  handleValidation,
  tenantController.register
);

router.post(
  '/:id/move-out',
  [param('id').isInt()],
  handleValidation,
  tenantController.moveOut
);

router.post(
  '/:id/cancel-preregistration',
  [param('id').isInt()],
  handleValidation,
  tenantController.cancelPreRegistration
);

router.post(
  '/:id/reset-pin',
  [
    param('id').isInt(),
    body('newPin').isLength({ min: 4, max: 10 }).isNumeric(),
  ],
  handleValidation,
  tenantController.resetPin
);

module.exports = router;

const { Router } = require('express');
const { body } = require('express-validator');
const { handleValidation } = require('../middleware/validate');
const authController = require('../controllers/authController');

const router = Router();

router.post(
  '/admin/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required').isLength({ min: 4 }).withMessage('Password must be at least 4 characters'),
  ],
  handleValidation,
  authController.adminLogin
);

router.post(
  '/tenant/login',
  [
    body('houseLabel').notEmpty().trim(),
    body('pin').notEmpty().isLength({ min: 4, max: 10 }),
  ],
  handleValidation,
  authController.tenantLogin
);

router.post(
  '/tenant/register',
  [
    body('name').notEmpty().withMessage('Name is required').trim().isLength({ max: 100 }).withMessage('Name must be under 100 characters'),
    body('phone').notEmpty().withMessage('Phone is required').matches(/^(\+?254|0)[\d\s\-]{9,12}$/).withMessage('Phone must be a valid Kenyan number (e.g. 0712345678 or +254712345678)'),
    body('email').optional().isEmail().withMessage('Invalid email format').normalizeEmail(),
    body('houseId').isInt().withMessage('Select a valid house'),
    body('pin').isLength({ min: 4, max: 10 }).withMessage('PIN must be 4-10 digits').isNumeric().withMessage('PIN must contain only numbers'),
  ],
  handleValidation,
  authController.tenantRegister
);

router.post(
  '/tenant/complete',
  [
    body('houseId').isInt().withMessage('Select a valid house'),
    body('phone').notEmpty().withMessage('Phone is required'),
    body('pin').isLength({ min: 4, max: 10 }).withMessage('PIN must be 4-10 digits').isNumeric().withMessage('PIN must contain only numbers'),
  ],
  handleValidation,
  authController.completeRegistration
);

router.post('/refresh', authController.refreshToken);
router.post('/logout', authController.logout);

module.exports = router;

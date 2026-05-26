const { Router } = require('express');
const { body, param } = require('express-validator');
const { handleValidation } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const houseController = require('../controllers/houseController');

const router = Router();

router.get('/available', houseController.getAvailable);
router.get('/assigned', houseController.getAssigned);
router.get('/all', houseController.getAll);

router.use(authenticate('admin'));

router.get('/', houseController.list);

router.post(
  '/',
  [
    body('label').notEmpty().withMessage('House label is required').trim().isLength({ max: 50 }).withMessage('Label too long (max 50 characters)'),
    body('monthlyRent').optional().isFloat({ min: 0 }),
    body('rentDueDay').optional().isInt({ min: 1, max: 31 }),
  ],
  handleValidation,
  houseController.create
);

router.put(
  '/:id',
  [param('id').isInt()],
  handleValidation,
  houseController.update
);

router.delete(
  '/:id',
  [param('id').isInt()],
  handleValidation,
  houseController.remove
);

module.exports = router;

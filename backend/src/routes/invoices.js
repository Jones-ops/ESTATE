const { Router } = require('express');
const { body, param, query } = require('express-validator');
const { handleValidation } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const invoiceController = require('../controllers/invoiceController');

const router = Router();

// Tenant can view their own invoices
router.get(
  '/',
  authenticate(null),
  invoiceController.list
);

router.get(
  '/calendar',
  authenticate('admin'),
  invoiceController.getCalendar
);

router.post(
  '/mark-overdue',
  authenticate('admin'),
  invoiceController.markOverdue
);

router.post(
  '/generate-monthly',
  authenticate('admin'),
  invoiceController.generateMonthlyInvoices
);

router.post(
  '/',
  authenticate('admin'),
  [
    body('tenantId').isInt().withMessage('Select a valid tenant'),
    body('amount').isFloat({ min: 1 }).withMessage('Amount must be greater than 0'),
    body('dueDate').isISO8601().withMessage('Select a valid due date'),
    body('description').optional().trim().isLength({ max: 500 }).withMessage('Description too long (max 500 characters)'),
  ],
  handleValidation,
  invoiceController.create
);

router.put(
  '/:id',
  authenticate('admin'),
  [param('id').isInt()],
  handleValidation,
  invoiceController.update
);

module.exports = router;

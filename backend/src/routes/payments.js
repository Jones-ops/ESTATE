const { Router } = require('express');
const { body, param } = require('express-validator');
const { handleValidation } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const paymentController = require('../controllers/paymentController');

const router = Router();

// M-Pesa callback (no auth — called by Safaricom)
router.post('/mpesa/callback', paymentController.mpesaCallback);

// Initiate payment (tenant)
router.post(
  '/initiate',
  authenticate('tenant'),
  [
    body('invoiceId').optional().isInt(),
    body('amount').optional().isFloat({ min: 1 }),
    body('description').optional().trim().isLength({ max: 200 }),
    body('paymentNo').optional().trim().isLength({ max: 100 }),
  ],
  handleValidation,
  paymentController.initiatePayment
);

// Check payment status
router.get(
  '/status/:checkoutRequestID',
  authenticate('tenant'),
  paymentController.checkStatus
);

// List payments
router.get(
  '/',
  authenticate(null),
  paymentController.listPayments
);

// Download receipt
router.get(
  '/:id/receipt',
  authenticate(null),
  [param('id').isInt()],
  handleValidation,
  paymentController.downloadReceipt
);

module.exports = router;

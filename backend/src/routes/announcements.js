const { Router } = require('express');
const { body } = require('express-validator');
const { handleValidation } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const announcementController = require('../controllers/announcementController');

const router = Router();

// Admin sends announcement
router.post(
  '/',
  authenticate('admin'),
  [
    body('tenantId').optional().isInt(),
    body('title').notEmpty().withMessage('Title is required').trim().isLength({ max: 200 }).withMessage('Title too long (max 200 characters)'),
    body('message').notEmpty().withMessage('Message is required').trim().isLength({ max: 5000 }).withMessage('Message too long (max 5000 characters)'),
  ],
  handleValidation,
  announcementController.send
);

// Admin lists all announcements
router.get(
  '/all',
  authenticate('admin'),
  announcementController.listAll
);

// Tenant views their announcements
router.get(
  '/',
  authenticate('tenant'),
  announcementController.listForTenant
);

module.exports = router;

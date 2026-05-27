const { Router } = require('express');
const { body, param } = require('express-validator');
const { handleValidation } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const ctrl = require('../controllers/leaseController');

const router = Router();

router.get('/', authenticate(null), ctrl.list);
router.get('/:id', authenticate(null), [param('id').isInt()], handleValidation, ctrl.getById);
router.post('/', authenticate('admin'), [
  body('tenantId').isInt(),
  body('startDate').notEmpty().isISO8601(),
  body('monthlyRent').optional().isFloat({ min: 0 }),
], handleValidation, ctrl.create);
router.put('/:id', authenticate('admin'), [param('id').isInt()], handleValidation, ctrl.update);
router.post('/:id/sign', authenticate(null), [param('id').isInt()], handleValidation, ctrl.sign);
router.post('/:id/terminate', authenticate('admin'), [param('id').isInt()], handleValidation, ctrl.terminate);
router.get('/:id/pdf', authenticate(null), [param('id').isInt()], handleValidation, ctrl.generatePdf);

module.exports = router;

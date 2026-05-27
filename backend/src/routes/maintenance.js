const { Router } = require('express');
const { body, param } = require('express-validator');
const { handleValidation } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const upload = require('../middleware/upload');
const ctrl = require('../controllers/maintenanceController');

const router = Router();

router.get('/', authenticate(null), ctrl.list);
router.get('/:id', authenticate(null), [param('id').isInt()], handleValidation, ctrl.getById);
router.post('/', authenticate('tenant'), [
  body('title').notEmpty().trim().isLength({ max: 200 }),
  body('description').notEmpty().trim(),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('category').optional().trim(),
], handleValidation, ctrl.create);
router.put('/:id', authenticate('admin'), [param('id').isInt()], handleValidation, ctrl.update);
router.post('/:id/assign', authenticate('admin'), [param('id').isInt(), body('adminId').optional({ values: 'null' }).isInt()], handleValidation, ctrl.assign);
router.post('/:id/status', authenticate('admin'), [param('id').isInt(), body('status').isIn(['pending', 'in_progress', 'completed', 'cancelled'])], handleValidation, ctrl.setStatus);
router.post('/:id/notes', authenticate('admin'), [param('id').isInt(), body('notes').notEmpty()], handleValidation, ctrl.addNote);
router.post('/:id/images', authenticate(null), upload.single('image'), ctrl.uploadImage);

module.exports = router;

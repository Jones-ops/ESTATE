const { Router } = require('express');
const { body, param } = require('express-validator');
const { handleValidation } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const ctrl = require('../controllers/screeningController');

const router = Router();
router.use(authenticate('admin'));

router.get('/', ctrl.list);
router.get('/:id', [param('id').isInt()], handleValidation, ctrl.getById);
router.post('/', [body('tenantId').isInt()], handleValidation, ctrl.create);
router.put('/:id', [param('id').isInt()], handleValidation, ctrl.update);
router.post('/:id/verify-id', [param('id').isInt()], handleValidation, ctrl.verifyId);
router.post('/:id/reference-feedback', [param('id').isInt(), body('refereeFeedback').notEmpty()], handleValidation, ctrl.addReferenceFeedback);
router.post('/:id/calculate-risk', [param('id').isInt()], handleValidation, ctrl.calculateRiskScore);
router.post('/:id/approve', [param('id').isInt()], handleValidation, ctrl.approve);
router.post('/:id/reject', [param('id').isInt()], handleValidation, ctrl.reject);

module.exports = router;

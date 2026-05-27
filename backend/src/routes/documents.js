const { Router } = require('express');
const { param } = require('express-validator');
const { handleValidation } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const upload = require('../middleware/upload');
const ctrl = require('../controllers/documentController');

const router = Router();

router.get('/', authenticate(null), ctrl.list);
router.post('/', authenticate('admin'), upload.single('file'), ctrl.upload);
router.get('/:id/download', authenticate(null), [param('id').isInt()], handleValidation, ctrl.download);
router.delete('/:id', authenticate('admin'), [param('id').isInt()], handleValidation, ctrl.remove);

module.exports = router;

const { Router } = require('express');
const { authenticate } = require('../middleware/auth');
const dashboardController = require('../controllers/dashboardController');

const router = Router();

router.get('/admin', authenticate('admin'), dashboardController.adminStats);
router.get('/tenant', authenticate('tenant'), dashboardController.tenantDashboard);

module.exports = router;

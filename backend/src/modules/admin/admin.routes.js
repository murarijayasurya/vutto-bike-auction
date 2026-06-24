const router = require('express').Router();
const ctrl = require('./admin.controller');
const { authenticate, requireAdmin } = require('../../middleware/auth');

router.use(authenticate, requireAdmin);

router.get('/dashboard',           ctrl.getDashboard);
router.get('/users',               ctrl.listUsers);
router.patch('/users/:id/toggle',  ctrl.toggleUser);
router.get('/audit-logs',          ctrl.getAuditLogs);
router.get('/users/:userId/bids',  ctrl.getUserBids);

module.exports = router;

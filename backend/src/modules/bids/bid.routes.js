const router = require('express').Router({ mergeParams: true });
const ctrl = require('./bid.controller');
const { authenticate } = require('../../middleware/auth');
const { bidLimiter }   = require('../../middleware/rateLimiter');

router.post('/', authenticate, bidLimiter, ctrl.place);
router.get('/',  ctrl.history);

module.exports = router;

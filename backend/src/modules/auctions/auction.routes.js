const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('./auction.controller');
const { authenticate, requireAdmin } = require('../../middleware/auth');

router.get('/',     ctrl.list);
router.get('/:id',  ctrl.getOne);

router.post('/', authenticate, requireAdmin, [
  body('auction.title').trim().notEmpty(),
  body('auction.starting_price').isFloat({ min: 1 }),
  body('auction.starts_at').isISO8601(),
  body('auction.ends_at').isISO8601(),
  body('motorcycle.make').trim().notEmpty(),
  body('motorcycle.model').trim().notEmpty(),
  body('motorcycle.year').isInt({ min: 1900, max: 2100 }),
  body('motorcycle.mileage').isInt({ min: 0 }),
  body('motorcycle.condition').trim().notEmpty(),
], ctrl.create);

router.patch('/:id/status', authenticate, requireAdmin, ctrl.updateStatus);

module.exports = router;

const router     = require('express').Router();
const { body }   = require('express-validator');
const ctrl       = require('./auth.controller');
const { authenticate } = require('../../middleware/auth');
const { authLimiter }  = require('../../middleware/rateLimiter');

router.post('/register', authLimiter, [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2–100 chars'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password')
    .isLength({ min: 8 })
    .matches(/^(?=.*[A-Za-z])(?=.*\d)/)
    .withMessage('Password must be ≥8 chars with a letter and number'),
], ctrl.register);

router.post('/login', authLimiter, [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
], ctrl.login);

router.get('/me', authenticate, ctrl.me);

module.exports = router;

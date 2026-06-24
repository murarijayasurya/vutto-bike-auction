const rateLimit = require('express-rate-limit');

const make = (windowMs, max, message) =>
  rateLimit({ windowMs, max, standardHeaders: true, legacyHeaders: false, message: { error: message } });

const generalLimiter = make(15 * 60 * 1000, 300, 'Too many requests — try again later');
const authLimiter    = make(15 * 60 * 1000, 10,  'Too many auth attempts — try again later');
const bidLimiter     = make(1000,            3,   'Bidding too fast — slow down');

module.exports = { generalLimiter, authLimiter, bidLimiter };

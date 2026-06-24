const { validationResult } = require('express-validator');
const authService = require('./auth.service');

const register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const data = await authService.register(req.body, req.ip);
    res.status(201).json(data);
  } catch (err) { next(err); }
};

const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const data = await authService.login(req.body, req.ip);
    res.json(data);
  } catch (err) { next(err); }
};

const me = (req, res) => res.json({ user: req.user });

module.exports = { register, login, me };

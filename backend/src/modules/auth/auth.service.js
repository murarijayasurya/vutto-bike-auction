const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const { query }   = require('../../config/db');
const { AppError } = require('../../middleware/errorHandler');
const { audit }    = require('../../middleware/audit');

const signToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const register = async ({ name, email, password }, ip) => {
  const exists = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (exists.rows[0]) throw new AppError('Email already registered', 409);

  const hash = await bcrypt.hash(password, 12);
  const { rows } = await query(
    `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
     RETURNING id, name, email, role, created_at`,
    [name, email, hash]
  );
  const user = rows[0];
  await audit({ userId: user.id, action: 'USER_REGISTER', entityType: 'user', entityId: user.id, ip });
  return { user, token: signToken(user.id) };
};

const login = async ({ email, password }, ip) => {
  const { rows } = await query(
    `SELECT id, name, email, role, password_hash, is_active FROM users WHERE email = $1`,
    [email]
  );
  const user = rows[0];
  if (!user || !user.is_active) throw new AppError('Invalid credentials', 401);

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) throw new AppError('Invalid credentials', 401);

  delete user.password_hash;
  await audit({ userId: user.id, action: 'USER_LOGIN', entityType: 'user', entityId: user.id, ip });
  return { user, token: signToken(user.id) };
};

module.exports = { register, login };

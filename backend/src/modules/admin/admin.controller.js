const { query } = require('../../config/db');
const bidService = require('../bids/bid.service');

const getDashboard = async (req, res, next) => {
  try {
    const [users, auctions, bids, revenue] = await Promise.all([
      query('SELECT COUNT(*)::int AS total FROM users WHERE role = $1', ['buyer']),
      query(`SELECT status, COUNT(*)::int AS count FROM auctions GROUP BY status`),
      query('SELECT COUNT(*)::int AS total FROM bids'),
      query(`SELECT COALESCE(SUM(current_price), 0)::numeric AS total
             FROM auctions WHERE status = 'ended'`),
    ]);
    res.json({
      stats: {
        totalBuyers:   users.rows[0].total,
        auctionsByStatus: Object.fromEntries(auctions.rows.map(r => [r.status, r.count])),
        totalBids:     bids.rows[0].total,
        totalRevenue:  parseFloat(revenue.rows[0].total),
      },
    });
  } catch (err) { next(err); }
};

const listUsers = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT id, name, email, role, is_active, created_at FROM users ORDER BY created_at DESC`
    );
    res.json({ users: rows });
  } catch (err) { next(err); }
};

const toggleUser = async (req, res, next) => {
  try {
    const { rows } = await query(
      `UPDATE users SET is_active = NOT is_active WHERE id = $1 RETURNING id, name, is_active`,
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'User not found' });
    res.json({ user: rows[0] });
  } catch (err) { next(err); }
};

const getAuditLogs = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT al.*, u.name AS user_name
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.user_id
       ORDER BY al.created_at DESC LIMIT 200`
    );
    res.json({ logs: rows });
  } catch (err) { next(err); }
};

const getUserBids = async (req, res, next) => {
  try {
    const bids = await bidService.getUserBids(req.params.userId);
    res.json({ bids });
  } catch (err) { next(err); }
};

module.exports = { getDashboard, listUsers, toggleUser, getAuditLogs, getUserBids };

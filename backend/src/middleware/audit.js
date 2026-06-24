const { query } = require('../config/db');
const logger = require('../config/logger');

/**
 * Write a row to audit_logs (best-effort — never throws).
 */
const audit = async ({ userId, action, entityType, entityId, metadata, ip }) => {
  try {
    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, metadata, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [userId || null, action, entityType || null, entityId || null,
       JSON.stringify(metadata || {}), ip || null]
    );
  } catch (err) {
    logger.error({ err }, 'Audit log write failed');
  }
};

module.exports = { audit };

const { Pool } = require('pg');
const logger = require('./logger');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl:
    process.env.NODE_ENV === 'production'
      ? { rejectUnauthorized: false }
      : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on('error', (err) => {
  logger.error({ err }, 'Unexpected PostgreSQL pool error');
});

pool.on('connect', () => {
  logger.debug('New PostgreSQL client connected');
});

/**
 * Run a parameterised query and log duration.
 */
const query = async (text, params) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    logger.debug(
      { query: text.slice(0, 80), duration: Date.now() - start, rows: res.rowCount },
      'DB query'
    );
    return res;
  } catch (err) {
    logger.error({ err, query: text.slice(0, 80) }, 'DB query failed');
    throw err;
  }
};

/** Acquire a raw client (for transactions). Always release in finally. */
const getClient = () => pool.connect();

module.exports = { query, getClient, pool };

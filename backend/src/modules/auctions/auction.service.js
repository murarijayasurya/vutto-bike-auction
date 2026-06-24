const { query, getClient } = require('../../config/db');
const redis               = require('../../config/redis');
const { AppError }        = require('../../middleware/errorHandler');

const CACHE_TTL = 30; // seconds

const cacheKey = (id) => `auction:${id}`;

/* ── List ── */
const listAuctions = async ({ status, page = 1, limit = 12 } = {}) => {
  page  = Math.max(1, parseInt(page, 10)  || 1);
  limit = Math.min(50, parseInt(limit, 10) || 12);
  const offset = (page - 1) * limit;

  const params = status
    ? [status, limit, offset]
    : [limit, offset];

  const where = status ? 'WHERE a.status = $1::auction_status' : '';
  const p1    = status ? '$2' : '$1';
  const p2    = status ? '$3' : '$2';

  const { rows } = await query(`
    SELECT a.*,
           m.make, m.model, m.year, m.mileage, m.condition, m.image_urls,
           u.name  AS created_by_name,
           COUNT(b.id)::int AS bid_count
    FROM auctions a
    JOIN motorcycles m ON m.id = a.motorcycle_id
    JOIN users u       ON u.id = a.created_by
    LEFT JOIN bids b   ON b.auction_id = a.id
    ${where}
    GROUP BY a.id, m.id, u.id
    ORDER BY a.ends_at ASC
    LIMIT ${p1} OFFSET ${p2}
  `, params);

  return rows;
};

/* ── Get one (with cache) ── */
const getAuctionById = async (id) => {
  const key    = cacheKey(id);
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);

  const { rows } = await query(`
    SELECT a.*,
           m.make, m.model, m.year, m.mileage, m.condition,
           m.description, m.image_urls,
           u.name AS created_by_name,
           COUNT(b.id)::int AS bid_count
    FROM auctions a
    JOIN motorcycles m ON m.id = a.motorcycle_id
    JOIN users u       ON u.id = a.created_by
    LEFT JOIN bids b   ON b.auction_id = a.id
    WHERE a.id = $1
    GROUP BY a.id, m.id, u.id
  `, [id]);

  if (!rows[0]) throw new AppError('Auction not found', 404);
  await redis.setex(key, CACHE_TTL, JSON.stringify(rows[0]));
  return rows[0];
};

/* ── Create (admin) ── */
const createAuction = async ({ motorcycle, auction, userId }) => {
  // Validate dates
  const start = new Date(auction.starts_at);
  const end   = new Date(auction.ends_at);
  if (isNaN(start) || isNaN(end)) throw new AppError('Invalid dates', 400);
  if (end <= start) throw new AppError('ends_at must be after starts_at', 400);

  const client = await getClient();
  try {
    await client.query('BEGIN');

    const { rows: [moto] } = await client.query(
      `INSERT INTO motorcycles
         (make, model, year, mileage, condition, description, image_urls, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [motorcycle.make, motorcycle.model, motorcycle.year, motorcycle.mileage,
       motorcycle.condition, motorcycle.description || null,
       motorcycle.image_urls || [], userId]
    );

    const status = start <= new Date() ? 'live' : 'scheduled';

    const { rows: [auc] } = await client.query(
      `INSERT INTO auctions
         (motorcycle_id, title, starting_price, reserve_price, current_price,
          min_bid_increment, status, starts_at, ends_at, created_by)
       VALUES ($1,$2,$3,$4,$3,$5,$6,$7,$8,$9) RETURNING *`,
      [moto.id, auction.title, auction.starting_price,
       auction.reserve_price || null, auction.min_bid_increment || 500,
       status, start, end, userId]
    );

    await client.query('COMMIT');
    return auc;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

/* ── Update status (admin) ── */
const updateAuctionStatus = async (id, status) => {
  const valid = ['draft', 'scheduled', 'live', 'ended', 'cancelled'];
  if (!valid.includes(status)) throw new AppError('Invalid status', 400);
  const { rows } = await query(
    `UPDATE auctions SET status = $1 WHERE id = $2 RETURNING *`,
    [status, id]
  );
  if (!rows[0]) throw new AppError('Auction not found', 404);
  await invalidateCache(id);
  return rows[0];
};

const invalidateCache = (id) => redis.del(cacheKey(id));

module.exports = { listAuctions, getAuctionById, createAuction, updateAuctionStatus, invalidateCache };

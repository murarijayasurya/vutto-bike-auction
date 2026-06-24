const { query, getClient } = require('../../config/db');
const redis               = require('../../config/redis');
const { AppError }        = require('../../middleware/errorHandler');
const { invalidateCache } = require('../auctions/auction.service');
const { audit }           = require('../../middleware/audit');

/**
 * Place a bid with a Redis distributed lock to prevent race conditions.
 */
const placeBid = async ({ auctionId, userId, amount }, io) => {
  const lockKey = `bid-lock:${auctionId}`;

  // Acquire lock for 3 s (NX = set only if not exists)
  const acquired = await redis.set(lockKey, userId, 'NX', 'PX', 3000);
  if (!acquired) throw new AppError('Another bid is processing — try again in a moment', 409);

  const client = await getClient();
  try {
    await client.query('BEGIN');

    // Lock the auction row for update
    const { rows: [auction] } = await client.query(
      `SELECT id, status, current_price, min_bid_increment, ends_at, created_by
       FROM auctions WHERE id = $1 FOR UPDATE`,
      [auctionId]
    );

    if (!auction)               throw new AppError('Auction not found', 404);
    if (auction.status !== 'live') throw new AppError('Auction is not live', 400);
    if (new Date(auction.ends_at) < new Date()) throw new AppError('Auction has ended', 400);
    if (auction.created_by === userId) throw new AppError('Cannot bid on your own auction', 403);

    const minBid = parseFloat(auction.current_price) + parseFloat(auction.min_bid_increment);
    if (amount < minBid) {
      throw new AppError(
        `Minimum bid is ₹${minBid.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
        400
      );
    }

    // Clear previous winning flag
    await client.query(
      `UPDATE bids SET is_winning = false WHERE auction_id = $1 AND is_winning = true`,
      [auctionId]
    );

    // Insert new bid
    const { rows: [bid] } = await client.query(
      `INSERT INTO bids (auction_id, user_id, amount, is_winning)
       VALUES ($1, $2, $3, true) RETURNING *`,
      [auctionId, userId, amount]
    );

    // Update auction price
    await client.query(
      `UPDATE auctions SET current_price = $1 WHERE id = $2`,
      [amount, auctionId]
    );

    await client.query('COMMIT');

    // Fetch bidder name for broadcast
    const { rows: [user] } = await query('SELECT name FROM users WHERE id = $1', [userId]);

    const payload = {
      auctionId,
      bidId:      bid.id,
      amount,
      bidderName: user.name,
      timestamp:  bid.created_at,
    };
    io.to(`auction:${auctionId}`).emit('bid:new', payload);

    await invalidateCache(auctionId);
    await audit({ userId, action: 'BID_PLACED', entityType: 'bid', entityId: bid.id,
                  metadata: { auctionId, amount } });
    return bid;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await redis.del(lockKey);
  }
};

/**
 * Get the last 50 bids for an auction.
 */
const getBidHistory = async (auctionId) => {
  const { rows } = await query(`
    SELECT b.id, b.amount, b.created_at, b.is_winning,
           u.name AS bidder_name
    FROM bids b
    JOIN users u ON u.id = b.user_id
    WHERE b.auction_id = $1
    ORDER BY b.created_at DESC
    LIMIT 50
  `, [auctionId]);
  return rows;
};

/**
 * Get all bids placed by a user.
 */
const getUserBids = async (userId) => {
  const { rows } = await query(`
    SELECT b.*, a.title AS auction_title, a.status AS auction_status,
           m.make, m.model, m.year
    FROM bids b
    JOIN auctions a    ON a.id = b.auction_id
    JOIN motorcycles m ON m.id = a.motorcycle_id
    WHERE b.user_id = $1
    ORDER BY b.created_at DESC
    LIMIT 100
  `, [userId]);
  return rows;
};

module.exports = { placeBid, getBidHistory, getUserBids };

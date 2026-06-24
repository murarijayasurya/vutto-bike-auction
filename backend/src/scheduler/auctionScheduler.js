const cron = require("node-cron");
const { query } = require("../config/db");
const redis = require("../config/redis");
const logger = require("../config/logger");

const startScheduler = (io) => {
  query("SELECT 1")
    .then(() => {
      // Run every minute once PostgreSQL is reachable.
      cron.schedule("*/1 * * * *", async () => {
        try {
          // --- Start scheduled auctions ---
          const { rows: started } = await query(`
            UPDATE auctions SET status = 'live'
            WHERE status = 'scheduled' AND starts_at <= NOW()
            RETURNING id, title
          `);
          for (const a of started) {
            logger.info(
              { auctionId: a.id, title: a.title },
              "Auction auto-started",
            );
            io.to(`auction:${a.id}`).emit("auction:started", {
              auctionId: a.id,
            });
            await redis.del(`auction:${a.id}`);
          }

          // --- End live auctions ---
          const { rows: ended } = await query(`
            UPDATE auctions SET status = 'ended'
            WHERE status = 'live' AND ends_at <= NOW()
            RETURNING id, title
          `);
          for (const a of ended) {
            // Assign winner = highest winning bid
            await query(
              `
              UPDATE auctions SET winner_id = (
                SELECT user_id FROM bids
                WHERE auction_id = $1 AND is_winning = true
                LIMIT 1
              ) WHERE id = $1
            `,
              [a.id],
            );
            logger.info(
              { auctionId: a.id, title: a.title },
              "Auction auto-ended",
            );
            io.to(`auction:${a.id}`).emit("auction:ended", { auctionId: a.id });
            await redis.del(`auction:${a.id}`);
          }
        } catch (err) {
          logger.error({ err }, "Scheduler run failed");
        }
      });

      logger.info("Auction scheduler started (every 1 min)");
    })
    .catch((err) => {
      logger.warn(
        { err },
        "Auction scheduler disabled until PostgreSQL is available",
      );
    });
};

module.exports = { startScheduler };

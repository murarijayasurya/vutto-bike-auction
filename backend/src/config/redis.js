const Redis = require('ioredis');
const logger = require('./logger');

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  retryStrategy: (times) => Math.min(times * 50, 2000),
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  lazyConnect: false,
});

redis.on('error',   (err) => logger.error({ err }, 'Redis error'));
redis.on('connect', ()    => logger.info('Redis connected'));
redis.on('ready',   ()    => logger.info('Redis ready'));

module.exports = redis;
